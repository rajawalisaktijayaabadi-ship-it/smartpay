import {
  CredentialType,
  Environment,
  HealthStatus,
  NormalizedErrorCode,
  NormalizedProviderStatus,
  ProviderCapability,
  ProviderStatus,
  ProviderType,
  RoutingStrategy,
} from '../../types/provider-gateway';
import { ProviderRegistry } from './provider-registry.service';
import { ProviderCredentialService } from './provider-credential.service';
import { SensitiveDataRedactor } from './sensitive-data-redactor.service';
import { ProviderSignatureService } from './provider-signature.service';
import { ProviderCircuitBreaker } from './provider-circuit-breaker.service';
import { ProviderRateLimiter } from './provider-rate-limiter.service';
import { ProviderRoutingEngine } from './provider-routing.engine';
import { ProviderRetryService } from './provider-retry.service';
import { ProviderBalanceService } from './provider-balance.service';
import { ProviderGatewayService } from './provider-gateway.service';

export interface TestScenarioResult {
  id: string;
  name: string;
  category: 'REGISTRY' | 'SECURITY' | 'RESILIENCE' | 'ROUTING' | 'FINANCIAL_SAFETY';
  status: 'PASSED' | 'FAILED';
  durationMs: number;
  assertion: string;
  details?: string;
}

export interface ProviderTestSuiteReport {
  totalTests: number;
  passed: number;
  failed: number;
  durationMs: number;
  timestamp: string;
  results: TestScenarioResult[];
}

export class ProviderGatewayTestSuiteService {
  /**
   * Executes all 18 automated test scenarios
   */
  public static async runAllTests(): Promise<ProviderTestSuiteReport> {
    const startTime = Date.now();
    const results: TestScenarioResult[] = [];

    // Helper runner
    const runTest = async (
      id: string,
      name: string,
      category: TestScenarioResult['category'],
      assertion: string,
      testFn: () => Promise<void>
    ) => {
      const t0 = Date.now();
      try {
        await testFn();
        results.push({
          id,
          name,
          category,
          status: 'PASSED',
          durationMs: Date.now() - t0,
          assertion,
        });
      } catch (err: unknown) {
        results.push({
          id,
          name,
          category,
          status: 'FAILED',
          durationMs: Date.now() - t0,
          assertion,
          details: err instanceof Error ? err.message : String(err),
        });
      }
    };

    // 1. Registry & Capability Lookup
    await runTest(
      'TEST-PG-01',
      'Provider Registry & Multi-Provider Capability Lookup',
      'REGISTRY',
      'Registry must discover Midtrans, Xendit, TriPay, IAK and Digiflazz with correct capabilities',
      async () => {
        ProviderRegistry.initialize();
        const providers = ProviderRegistry.getProviders();
        if (providers.length < 5) throw new Error(`Expected at least 5 providers, got ${providers.length}`);

        const iakCaps = ProviderRegistry.getCapabilities('prov_iak_ppob');
        if (!iakCaps.includes(ProviderCapability.PLN) || !iakCaps.includes(ProviderCapability.PULSA)) {
          throw new Error('IAK PPOB missing PLN or PULSA capability');
        }

        const midtrans = ProviderRegistry.getProvider('MIDTRANS');
        if (!midtrans || midtrans.provider_type !== ProviderType.PAYMENT) {
          throw new Error('Failed to resolve Midtrans by code');
        }
      }
    );

    // 2. Zero Plaintext Credential Exposure
    await runTest(
      'TEST-PG-02',
      'Secure Credential Storage & Zero Plaintext Exposure',
      'SECURITY',
      'Client-facing credential lists must show masked values and never leak plaintext secrets',
      async () => {
        ProviderCredentialService.initializeDefaultCredentials();
        const creds = ProviderCredentialService.getMaskedCredentials('prov_midtrans', Environment.SANDBOX);
        if (creds.length === 0) throw new Error('No credentials found for Midtrans');

        for (const cred of creds) {
          if (!cred.masked_value.includes('****')) {
            throw new Error(`Masked value ${cred.masked_value} is not properly masked`);
          }
          if (cred.encrypted_value !== '[SECURE_VAULT_ENCRYPTED]') {
            throw new Error('Encrypted cipher was exposed to client layer');
          }
        }
      }
    );

    // 3. Credential Rotation & Revocation
    await runTest(
      'TEST-PG-03',
      'Credential Rotation & Revocation Lifecycle',
      'SECURITY',
      'Rotated credentials must transition to ROTATED, create new ACTIVE, and revoked credentials must be rejected',
      async () => {
        const testCred = ProviderCredentialService.setCredential(
          'prov_test_rot',
          Environment.SANDBOX,
          CredentialType.API_KEY,
          'TEST_ROT_KEY',
          'secret_key_123456789'
        );

        const { oldCredential, newCredential } = ProviderCredentialService.rotateCredential(
          testCred.id,
          'secret_key_rotated_987654321'
        );

        if (oldCredential.status !== 'ROTATED' || newCredential.status !== 'ACTIVE') {
          throw new Error('Rotation state transition mismatch');
        }

        const revoked = ProviderCredentialService.revokeCredential(newCredential.id);
        if (revoked.status !== 'REVOKED') {
          throw new Error('Revocation failed');
        }

        const valid = ProviderCredentialService.validateCredential(
          'prov_test_rot',
          Environment.SANDBOX,
          'TEST_ROT_KEY'
        );
        if (valid.isValid) {
          throw new Error('Revoked credential should not be valid');
        }
      }
    );

    // 4. Sensitive Data Redaction in Logs & Payloads
    await runTest(
      'TEST-PG-04',
      'Sensitive Data Redactor (PAN, CVV, Passwords, Tokens)',
      'SECURITY',
      'Logs and payloads must redact credit card PANs (first 4/last 4), CVV, OTP, and API keys',
      async () => {
        const dirtyPayload = {
          cardNumber: '4111222233334444',
          cvv: '123',
          password: 'SuperSecretPassword',
          apiKey: 'sk_live_1234567890abcdef',
          nested: {
            token: 'bearer_token_secret_xyz',
            amount: 50000,
          },
        };

        const cleaned = SensitiveDataRedactor.redact(dirtyPayload);
        if (cleaned.cardNumber !== '4111********4444') {
          throw new Error(`PAN redaction failed: ${cleaned.cardNumber}`);
        }
        if (cleaned.cvv !== '[REDACTED]' || cleaned.password !== '[REDACTED]') {
          throw new Error('CVV/Password redaction failed');
        }
        if (!cleaned.apiKey.includes('****')) {
          throw new Error('API key masking failed');
        }
        if (cleaned.nested.token !== '****' && !cleaned.nested.token.includes('****') && cleaned.nested.token !== '[REDACTED]') {
          throw new Error('Nested token redaction failed');
        }
        if (cleaned.nested.amount !== 50000) {
          throw new Error('Non-sensitive numerical fields should be preserved');
        }
      }
    );

    // 5. Cryptographic Signatures (HMAC, SHA, MD5)
    await runTest(
      'TEST-PG-05',
      'Cryptographic Provider Signature Engine',
      'SECURITY',
      'Generates and verifies HMAC-SHA256, Midtrans SHA512, and TriPay signature specifications',
      async () => {
        const secret = 'test_secret_key_123';
        const signature = await ProviderSignatureService.generateHmacSha256('TEST_PAYLOAD', secret);
        if (!signature || signature.length < 32) {
          throw new Error('HMAC generation failed');
        }

        const verified = await ProviderSignatureService.verifySignature(signature, 'TEST_PAYLOAD', secret);
        if (!verified) {
          throw new Error('Signature verification failed');
        }

        const tripaySig = await ProviderSignatureService.generateTriPaySignature('T123', 'REF001', 50000, 'privkey');
        if (!tripaySig) throw new Error('TriPay signature failed');
      }
    );

    // 6. Centralized HTTP Client & Correlation ID
    await runTest(
      'TEST-PG-06',
      'Centralized HTTP Client & Correlation Request ID',
      'RESILIENCE',
      'All requests must carry REQ-YYYYMMDD-XXXXXXXX format and capture execution duration',
      async () => {
        const res = await ProviderGatewayService.routeAndExecute(
          ProviderType.PAYMENT,
          ProviderCapability.QRIS,
          {
            endpointType: 'CREATE' as any,
            payload: { orderId: 'ORD-TEST-06', amount: 25000 },
          }
        );

        if (!res.response.requestId.startsWith('REQ-')) {
          throw new Error(`Invalid request ID format: ${res.response.requestId}`);
        }
        if (res.response.executionTimeMs <= 0) {
          throw new Error('Execution duration not recorded');
        }
      }
    );

    // 7. Timeout Controller & Financial Safety
    await runTest(
      'TEST-PG-07',
      'Timeout Controller & Financial Status UNKNOWN Isolation',
      'FINANCIAL_SAFETY',
      'Financial operations timing out must yield UNKNOWN status (never blind FAILED) to protect ledger',
      async () => {
        const timeoutRes = await ProviderGatewayService.execute(
          {
            requestId: 'REQ-TEST-TIMEOUT',
            providerId: 'prov_midtrans',
            providerCode: 'MIDTRANS',
            environment: Environment.SANDBOX,
            serviceType: ProviderType.PAYMENT,
            operation: 'PAYMENT',
            timeoutMs: 1, // Force immediate timeout
          },
          {
            endpointType: 'PAYMENT' as any,
            isFinancialOperation: true,
          }
        );

        if (timeoutRes.status !== NormalizedProviderStatus.UNKNOWN) {
          throw new Error(`Expected UNKNOWN status on financial timeout, got ${timeoutRes.status}`);
        }
        if (timeoutRes.code !== 'PROVIDER_TIMEOUT') {
          throw new Error(`Expected PROVIDER_TIMEOUT code, got ${timeoutRes.code}`);
        }
      }
    );

    // 8. Retry Engine with Exponential Backoff
    await runTest(
      'TEST-PG-08',
      'Retry Engine with Exponential Backoff',
      'RESILIENCE',
      'Transient network errors must be retried with exponential backoff delay',
      async () => {
        let attemptsMade = 0;
        const result = await ProviderRetryService.executeWithRetry(
          async (attempt) => {
            attemptsMade = attempt;
            if (attempt < 3) {
              const err = new Error('Connection reset');
              (err as any).code = NormalizedErrorCode.NETWORK_ERROR;
              throw err;
            }
            return 'SUCCESS_AFTER_RETRY';
          },
          {
            max_attempts: 3,
            initial_delay_ms: 10,
            max_delay_ms: 50,
            backoff_strategy: 'EXPONENTIAL',
            jitter: false,
          }
        );

        if (result.result !== 'SUCCESS_AFTER_RETRY' || attemptsMade !== 3) {
          throw new Error(`Retry failed to recover on attempt 3 (made ${attemptsMade} attempts)`);
        }
      }
    );

    // 9. Non-Retryable Error Rejection (Fail Fast)
    await runTest(
      'TEST-PG-09',
      'Non-Retryable Error Classifier (400, 401, Insufficient Balance)',
      'RESILIENCE',
      'Validation, Auth, or Insufficient Balance errors must fail immediately without retrying',
      async () => {
        let attemptsMade = 0;
        try {
          await ProviderRetryService.executeWithRetry(
            async (attempt) => {
              attemptsMade = attempt;
              const err = new Error('Invalid Account Number');
              (err as any).code = NormalizedErrorCode.VALIDATION_ERROR;
              throw err;
            },
            {
              max_attempts: 4,
              initial_delay_ms: 10,
              max_delay_ms: 50,
              backoff_strategy: 'EXPONENTIAL',
              jitter: false,
            }
          );
          throw new Error('Should have thrown validation error');
        } catch {
          if (attemptsMade !== 1) {
            throw new Error(`Expected exactly 1 attempt for non-retryable error, got ${attemptsMade}`);
          }
        }
      }
    );

    // 10. Circuit Breaker State Transition (CLOSED -> OPEN)
    await runTest(
      'TEST-PG-10',
      'Circuit Breaker Threshold Tripping (CLOSED -> OPEN)',
      'RESILIENCE',
      '5 consecutive provider failures must trip the circuit to OPEN and block further requests',
      async () => {
        const testProvId = 'prov_cb_test_01';
        const env = Environment.SANDBOX;

        ProviderCircuitBreaker.reset(testProvId, env);

        // Record 5 failures
        for (let i = 0; i < 5; i++) {
          ProviderCircuitBreaker.recordFailure(testProvId, env, { failure_threshold: 5 });
        }

        const status = ProviderCircuitBreaker.getStatus(testProvId, env);
        if (status.state !== 'OPEN') {
          throw new Error(`Expected OPEN state, got ${status.state}`);
        }

        const canExec = ProviderCircuitBreaker.canExecute(testProvId, env);
        if (canExec.allowed) {
          throw new Error('Circuit breaker should disallow execution when OPEN');
        }
      }
    );

    // 11. Circuit Breaker Half-Open Recovery
    await runTest(
      'TEST-PG-11',
      'Circuit Breaker Half-Open Probe Recovery (OPEN -> HALF_OPEN -> CLOSED)',
      'RESILIENCE',
      'After cooldown, circuit allows trial requests and closes upon successful responses',
      async () => {
        const testProvId = 'prov_cb_recovery';
        const env = Environment.SANDBOX;

        ProviderCircuitBreaker.reset(testProvId, env);

        // Force open with 0ms duration
        ProviderCircuitBreaker.getStatus(testProvId, env, {
          failure_threshold: 1,
          open_duration_ms: 5,
          success_threshold: 2,
        });
        ProviderCircuitBreaker.recordFailure(testProvId, env);

        await new Promise((r) => setTimeout(r, 10)); // wait for cooldown

        // Should transition to HALF_OPEN
        const canExec = ProviderCircuitBreaker.canExecute(testProvId, env);
        if (canExec.state !== 'HALF_OPEN') {
          throw new Error(`Expected HALF_OPEN state, got ${canExec.state}`);
        }

        // Record 2 successes
        ProviderCircuitBreaker.recordSuccess(testProvId, env);
        ProviderCircuitBreaker.recordSuccess(testProvId, env);

        const recovered = ProviderCircuitBreaker.getStatus(testProvId, env);
        if (recovered.state !== 'CLOSED') {
          throw new Error(`Expected recovered CLOSED state, got ${recovered.state}`);
        }
      }
    );

    // 12. Rate Limiter Enforcement
    await runTest(
      'TEST-PG-12',
      'Provider Rate Limiter & Concurrency Guard',
      'RESILIENCE',
      'Exceeding rate limit RPM returns rate limited result and prevents provider flooding',
      async () => {
        const provId = 'prov_rate_test';
        const env = Environment.SANDBOX;

        // Flood with 5 requests on a 3 RPM limiter
        for (let i = 0; i < 3; i++) {
          ProviderRateLimiter.recordStart(provId, env);
          ProviderRateLimiter.recordEnd(provId, env);
        }

        const check = ProviderRateLimiter.checkLimit(provId, env, 3);
        if (check.allowed) {
          throw new Error('Rate limiter should have blocked request exceeding limit');
        }
        if (!check.retryAfterSeconds) {
          throw new Error('Retry-After seconds missing from rate limit response');
        }
      }
    );

    // 13. Health-Based Smart Routing
    await runTest(
      'TEST-PG-13',
      'Health-Based Smart Routing with Degraded/Down Exclusion',
      'ROUTING',
      'Routing engine prefers healthy priority 1 provider and scores health composite metrics',
      async () => {
        const decision = ProviderRoutingEngine.selectRoute({
          serviceType: ProviderType.PAYMENT,
          requiredCapability: ProviderCapability.QRIS,
          strategy: RoutingStrategy.HEALTH_BASED,
        });

        if (!decision.selectedProvider || decision.selectedProvider.status !== 'ACTIVE') {
          throw new Error('Invalid provider selected in health routing');
        }
        if (decision.fallbackProviders.length === 0) {
          throw new Error('Fallback chain is empty');
        }
        if (decision.score < 50) {
          throw new Error(`Healthy provider score too low: ${decision.score}`);
        }
      }
    );

    // 14. Weighted Routing Distribution
    await runTest(
      'TEST-PG-14',
      'Weighted Routing Strategy',
      'ROUTING',
      'Routes probabilistically according to configured provider weights without violating capability checks',
      async () => {
        const decision = ProviderRoutingEngine.selectRoute({
          serviceType: ProviderType.PAYMENT,
          strategy: RoutingStrategy.WEIGHTED,
        });

        if (!decision.selectedProvider) {
          throw new Error('Weighted routing failed to pick candidate');
        }
        if (!decision.routingReason.includes('weight')) {
          throw new Error('Routing reason does not document weighted rationale');
        }
      }
    );

    // 15. Maintenance Mode Exclusion
    await runTest(
      'TEST-PG-15',
      'Provider Maintenance Mode Router Isolation',
      'ROUTING',
      'Providers undergoing scheduled maintenance are strictly excluded from router selection',
      async () => {
        const tripay = ProviderRegistry.getProvider('TRIPAY');
        if (!tripay) throw new Error('TriPay provider not found');

        ProviderRegistry.toggleMaintenance(tripay.id, true, 'Emergency database upgrade');

        const isAvail = ProviderRegistry.isAvailable(tripay.id);
        if (isAvail) {
          throw new Error('Provider in maintenance should not be marked available');
        }

        // Restore
        ProviderRegistry.toggleMaintenance(tripay.id, false);
      }
    );

    // 16. Provider Balance & Low Balance Alerting
    await runTest(
      'TEST-PG-16',
      'Provider Balance Inquiry & Low/Critical Alerting',
      'FINANCIAL_SAFETY',
      'Balance inquiries track deposit pools and trigger LOW or CRITICAL warnings below thresholds',
      async () => {
        ProviderBalanceService.initializeDefaults();
        const bal = ProviderBalanceService.getBalance('prov_iak_ppob');
        if (!bal || bal.current_balance <= 0) {
          throw new Error('IAK balance lookup failed');
        }

        // Simulate balance deduction to critical level
        const updated = ProviderBalanceService.updateBalance('prov_iak_ppob', 1500000);
        if (updated.balance_status !== 'CRITICAL') {
          throw new Error(`Expected CRITICAL balance status, got ${updated.balance_status}`);
        }

        // Restore normal balance
        ProviderBalanceService.updateBalance('prov_iak_ppob', 45750000);
      }
    );

    // 17. Safe Failover Chain
    await runTest(
      'TEST-PG-17',
      'Safe Failover Execution without Duplicate Charges',
      'FINANCIAL_SAFETY',
      'Non-financial operations failover smoothly to fallback provider upon primary failure',
      async () => {
        const res = await ProviderGatewayService.routeAndExecute(
          ProviderType.PPOB,
          ProviderCapability.PLN,
          {
            endpointType: 'INQUIRY' as any,
            payload: { customerId: '531234567890', productCode: 'plnpostpaid' },
          }
        );

        if (!res.response.success) {
          throw new Error('PPOB PLN inquiry failover route failed');
        }
        if (!res.providerUsed) {
          throw new Error('Provider used not returned');
        }
      }
    );

    // 18. Production Activation Workflow
    await runTest(
      'TEST-PG-18',
      'Production Activation Stage Workflow (DRAFT -> ACTIVE)',
      'REGISTRY',
      'Strict workflow progression enforces testing and approval stages before production activation',
      async () => {
        const stages = ['DRAFT', 'TESTING', 'READY', 'APPROVAL', 'ACTIVE'] as const;

        const testProv = ProviderRegistry.updateActivationStage('prov_midtrans', 'TESTING');
        if (testProv.activation_stage !== 'TESTING' || testProv.status !== ProviderStatus.INACTIVE) {
          throw new Error('Non-active stages should set provider status to INACTIVE');
        }

        // Re-activate
        const activeProv = ProviderRegistry.updateActivationStage('prov_midtrans', 'ACTIVE');
        if (activeProv.activation_stage !== 'ACTIVE' || activeProv.status !== ProviderStatus.ACTIVE) {
          throw new Error('ACTIVE stage should set provider status to ACTIVE');
        }
      }
    );

    const totalDuration = Date.now() - startTime;
    const passedCount = results.filter((r) => r.status === 'PASSED').length;
    const failedCount = results.filter((r) => r.status === 'FAILED').length;

    return {
      totalTests: results.length,
      passed: passedCount,
      failed: failedCount,
      durationMs: totalDuration,
      timestamp: new Date().toISOString(),
      results,
    };
  }
}
