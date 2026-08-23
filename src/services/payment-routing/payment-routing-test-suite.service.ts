import {
  CircuitBreakerState,
  Environment,
  HealthStatus,
  NormalizedErrorCode,
  NormalizedProviderStatus,
  ProviderStatus,
  ProviderType,
} from '../../types/provider-gateway';
import {
  FailureCategory,
  FinancialInquiryStatus,
  OverrideMode,
  ProductAvailabilityStatus,
  RoutingRequest,
  RoutingStrategyType,
} from '../../types/payment-routing';
import { PaymentMethodCode } from '../../types/payment-method';
import { ProviderRegistry } from '../provider-gateway/provider-registry.service';
import { ProviderCircuitBreaker } from '../provider-gateway/provider-circuit-breaker.service';
import { PaymentRoutingEngine } from './payment-routing.engine';
import { PaymentRoutingOverrideService } from './payment-routing-override.service';
import { ProductAvailabilityService } from './product-availability.service';
import { FailoverEngine } from './failover.engine';
import { RoutingRuleEngine } from './routing-rule.engine';

export interface TestResultItem {
  id: string;
  name: string;
  category: string;
  passed: boolean;
  durationMs: number;
  expected: string;
  actual: string;
  details: string[];
}

export interface TestSuiteSummary {
  total: number;
  passed: number;
  failed: number;
  durationMs: number;
  results: TestResultItem[];
  executedAt: string;
}

/**
 * Payment Routing Test Suite Service
 * Executes automated verification of all Prompt 14 functional & financial safety test scenarios.
 */
export class PaymentRoutingTestSuiteService {
  /**
   * Runs all 8 core test scenarios
   */
  public static async runAllTests(): Promise<TestSuiteSummary> {
    const startTime = Date.now();
    const results: TestResultItem[] = [];

    // Ensure services are initialized
    ProviderRegistry.initialize();
    PaymentRoutingEngine.initialize();
    RoutingRuleEngine.initialize();
    PaymentRoutingOverrideService.initialize();
    ProductAvailabilityService.initialize();

    // -------------------------------------------------------------
    // Test 1: All Healthy -> Selects Highest Score Provider
    // -------------------------------------------------------------
    {
      const tStart = Date.now();
      const req: RoutingRequest = {
        transactionId: `test_tx_1_${Date.now()}`,
        serviceType: ProviderType.PAYMENT,
        paymentMethod: PaymentMethodCode.QRIS,
        amount: 250000,
        currency: 'IDR',
        environment: Environment.SANDBOX,
        strategy: RoutingStrategyType.SMART_SCORE,
      };

      const ranking = PaymentRoutingEngine.rankProviders(req);
      const selected = ranking.selected;
      const passed = selected !== undefined && selected.providerCode === 'MIDTRANS' && selected.totalScore > 85;

      results.push({
        id: 'TEST_01_ALL_HEALTHY',
        name: 'Scenario 1: All Providers Healthy -> Selects Top Composite Smart Score',
        category: 'Smart Routing Selection',
        passed,
        durationMs: Date.now() - tStart,
        expected: 'MIDTRANS selected with top Smart Score (>85 pts)',
        actual: selected ? `${selected.providerCode} selected (Score: ${selected.totalScore})` : 'None',
        details: [
          `Rank 1: ${ranking.ranked[0]?.providerCode} (${ranking.ranked[0]?.totalScore} pts)`,
          `Rank 2: ${ranking.ranked[1]?.providerCode} (${ranking.ranked[1]?.totalScore} pts)`,
          `Rank 3: ${ranking.ranked[2]?.providerCode} (${ranking.ranked[2]?.totalScore} pts)`,
        ],
      });
    }

    // -------------------------------------------------------------
    // Test 2: Primary Provider A is DOWN -> Automatically Selects Fallback B/C
    // -------------------------------------------------------------
    {
      const tStart = Date.now();
      const midtrans = ProviderRegistry.getProviderById('prov_midtrans');
      const originalHealth = midtrans?.health_status || HealthStatus.HEALTHY;

      // Simulate Midtrans DOWN
      if (midtrans) midtrans.health_status = HealthStatus.DOWN;

      const req: RoutingRequest = {
        transactionId: `test_tx_2_${Date.now()}`,
        serviceType: ProviderType.PAYMENT,
        paymentMethod: PaymentMethodCode.QRIS,
        amount: 250000,
        currency: 'IDR',
        environment: Environment.SANDBOX,
      };

      const ranking = PaymentRoutingEngine.rankProviders(req);
      const selected = ranking.selected;
      const midtransExcluded = ranking.ineligible.some(
        (p) => p.providerId === 'prov_midtrans' && p.rejectionReasons.includes('PROVIDER_HEALTH_DOWN')
      );

      // Restore health
      if (midtrans) midtrans.health_status = originalHealth;

      const passed = selected !== undefined && selected.providerCode === 'XENDIT' && midtransExcluded;

      results.push({
        id: 'TEST_02_PROVIDER_DOWN',
        name: 'Scenario 2: Primary Provider Down -> Excludes Down Provider & Reroutes to Fallback',
        category: 'Resilience & Health Filtering',
        passed,
        durationMs: Date.now() - tStart,
        expected: 'MIDTRANS excluded (DOWN), XENDIT selected as fallback',
        actual: selected ? `${selected.providerCode} selected, Midtrans excluded: ${midtransExcluded}` : 'None',
        details: [
          `Excluded: ${ranking.ineligible.map((i) => `${i.providerCode} (${i.rejectionReasons.join(', ')})`).join(' | ')}`,
          `Selected: ${selected?.providerCode}`,
        ],
      });
    }

    // -------------------------------------------------------------
    // Test 3: Provider A Timeout on Financial Tx -> Inquiry NOT_FOUND -> Safe Failover to B
    // -------------------------------------------------------------
    {
      const tStart = Date.now();
      const req: RoutingRequest = {
        transactionId: `test_tx_3_${Date.now()}`,
        serviceType: ProviderType.PAYMENT,
        paymentMethod: PaymentMethodCode.QRIS,
        amount: 150000,
        currency: 'IDR',
        isFinancialOperation: true,
      };

      let attemptCounter = 0;
      const executionResult = await PaymentRoutingEngine.executeWithFailover(req, async (prov) => {
        attemptCounter++;
        if (prov.provider_code === 'MIDTRANS') {
          const timeoutErr: any = new Error('Gateway Connection Timeout (10000ms)');
          timeoutErr.code = NormalizedErrorCode.TIMEOUT_ERROR;
          timeoutErr.name = 'TimeoutError';
          throw timeoutErr;
        }
        return {
          referenceId: `XEN_REF_${Date.now()}`,
          status: 'SUCCESS',
        };
      });

      const passed =
        executionResult.success &&
        executionResult.totalAttempts === 2 &&
        executionResult.finalProviderCode === 'XENDIT' &&
        executionResult.attempts[0].status === 'TIMEOUT' &&
        executionResult.attempts[0].status_inquiry_performed === true;

      results.push({
        id: 'TEST_03_SAFE_FINANCIAL_FAILOVER',
        name: 'Scenario 3: Financial Timeout -> Upstream Inquiry (NOT_FOUND) -> Safe Failover to Provider B',
        category: 'Safe Financial Failover',
        passed,
        durationMs: Date.now() - tStart,
        expected: 'Inquiry executed, Midtrans timed out, safely failed over to Xendit',
        actual: `Attempts: ${executionResult.totalAttempts}, Final: ${executionResult.finalProviderCode}, Success: ${executionResult.success}`,
        details: [
          `Attempt 1: ${executionResult.attempts[0]?.provider_code} (${executionResult.attempts[0]?.status}, Inquiry: ${executionResult.attempts[0]?.status_inquiry_result || 'NOT_FOUND'})`,
          `Attempt 2: ${executionResult.attempts[1]?.provider_code} (${executionResult.attempts[1]?.status})`,
        ],
      });
    }

    // -------------------------------------------------------------
    // Test 4: Financial Timeout -> Status Inquiry Returns PROCESSING -> NO BLIND FAILOVER!
    // -------------------------------------------------------------
    {
      const tStart = Date.now();
      const req: RoutingRequest = {
        transactionId: `test_tx_4_${Date.now()}`,
        serviceType: ProviderType.PAYMENT,
        paymentMethod: PaymentMethodCode.QRIS,
        amount: 300000,
        isFinancialOperation: true,
      };

      // Mock failover evaluation directly for explicit PROCESSING state assertion
      const mockDecision = PaymentRoutingEngine.selectProvider(req).decision;
      const mockAttempt = {
        id: `att_mock_${Date.now()}`,
        decision_id: mockDecision.id,
        transaction_id: req.transactionId,
        provider_id: 'prov_midtrans',
        provider_code: 'MIDTRANS',
        attempt_number: 1,
        status: 'TIMEOUT' as const,
        failure_code: NormalizedErrorCode.TIMEOUT_ERROR,
        is_financial: true,
        status_inquiry_performed: true,
        status_inquiry_result: FinancialInquiryStatus.PROCESSING,
        started_at: new Date().toISOString(),
        duration_ms: 5000,
        idempotency_key: `idemp_${req.transactionId}_1`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Spy / Evaluate failover on PROCESSING
      const failoverCheck = await FailoverEngine.evaluateFailover(
        mockDecision,
        mockAttempt,
        1,
        true
      );

      const passed =
        failoverCheck.canFailover === false &&
        failoverCheck.reason.includes('PROCESSING') &&
        failoverCheck.failureCategory === FailureCategory.PROCESSING_UNKNOWN;

      results.push({
        id: 'TEST_04_NO_BLIND_FAILOVER_PROCESSING',
        name: 'Scenario 4: Financial Timeout with Upstream PROCESSING -> Blind Failover Strictly Blocked',
        category: 'Financial Double-Charge Prevention',
        passed,
        durationMs: Date.now() - tStart,
        expected: 'canFailover = false (Blocked due to upstream PROCESSING state)',
        actual: `canFailover = ${failoverCheck.canFailover}, Reason: ${failoverCheck.reason}`,
        details: [
          `Inquiry Status: ${mockAttempt.status_inquiry_result}`,
          `Failover Block Reason: ${failoverCheck.reason}`,
        ],
      });
    }

    // -------------------------------------------------------------
    // Test 5: PPOB Product Unavailable on Provider A -> Routes to Provider B
    // -------------------------------------------------------------
    {
      const tStart = Date.now();
      // Set PLN Prepaid on IAK to TEMPORARILY_UNAVAILABLE
      ProductAvailabilityService.setProductStatus(
        'prod_pln_prepaid',
        'prov_iak',
        ProductAvailabilityStatus.TEMPORARILY_UNAVAILABLE
      );

      const req: RoutingRequest = {
        transactionId: `test_tx_5_${Date.now()}`,
        serviceType: ProviderType.PLN,
        productId: 'prod_pln_prepaid',
        amount: 50000,
        currency: 'IDR',
      };

      const ranking = PaymentRoutingEngine.rankProviders(req);
      const selected = ranking.selected;
      const iakIneligible = ranking.ineligible.some(
        (i) => i.providerId === 'prov_iak' && i.rejectionReasons.some((r) => r.includes('TEMPORARILY_UNAVAILABLE'))
      );

      // Restore IAK product status
      ProductAvailabilityService.setProductStatus(
        'prod_pln_prepaid',
        'prov_iak',
        ProductAvailabilityStatus.AVAILABLE
      );

      const passed = selected !== undefined && selected.providerCode === 'DIGIFLAZZ' && iakIneligible;

      results.push({
        id: 'TEST_05_PRODUCT_AVAILABILITY_REROUTING',
        name: 'Scenario 5: Upstream Product Out-of-Stock/Unavailable -> Auto-Reroutes to Available Provider',
        category: 'PPOB & SKU Routing',
        passed,
        durationMs: Date.now() - tStart,
        expected: 'IAK rejected (Product Unavailable), DIGIFLAZZ selected',
        actual: selected ? `${selected.providerCode} selected, IAK Rejected: ${iakIneligible}` : 'None',
        details: [
          `Eligible: ${ranking.ranked.map((r) => r.providerCode).join(', ')}`,
          `Ineligible: ${ranking.ineligible.map((i) => `${i.providerCode} (${i.rejectionReasons.join('; ')})`).join(', ')}`,
        ],
      });
    }

    // -------------------------------------------------------------
    // Test 6: Circuit Breaker OPEN -> Excludes Provider
    // -------------------------------------------------------------
    {
      const tStart = Date.now();
      // Trip Midtrans Circuit Breaker to OPEN
      ProviderCircuitBreaker.forceTrip('prov_midtrans');

      const req: RoutingRequest = {
        transactionId: `test_tx_6_${Date.now()}`,
        serviceType: ProviderType.PAYMENT,
        paymentMethod: PaymentMethodCode.QRIS,
        amount: 100000,
      };

      const ranking = PaymentRoutingEngine.rankProviders(req);
      const selected = ranking.selected;
      const midtransCircuitBlocked = ranking.ineligible.some(
        (i) => i.providerId === 'prov_midtrans' && i.rejectionReasons.some((r) => r.includes('CIRCUIT_BREAKER_OPEN'))
      );

      // Reset Circuit Breaker
      ProviderCircuitBreaker.reset('prov_midtrans');

      const passed = selected !== undefined && selected.providerCode !== 'MIDTRANS' && midtransCircuitBlocked;

      results.push({
        id: 'TEST_06_CIRCUIT_BREAKER_OPEN_EXCLUSION',
        name: 'Scenario 6: Circuit Breaker OPEN -> Automatic Outage Shield & Provider Exclusion',
        category: 'Circuit Breaker Integration',
        passed,
        durationMs: Date.now() - tStart,
        expected: 'Midtrans excluded due to OPEN circuit breaker, fallback selected',
        actual: selected ? `Selected: ${selected.providerCode}, Midtrans blocked: ${midtransCircuitBlocked}` : 'None',
        details: [
          `Ineligible: ${ranking.ineligible.map((i) => `${i.providerCode} (${i.rejectionReasons.join('; ')})`).join(', ')}`,
          `Selected Fallback: ${selected?.providerCode}`,
        ],
      });
    }

    // -------------------------------------------------------------
    // Test 7: Admin Manual Override FORCE_PROVIDER C
    // -------------------------------------------------------------
    {
      const tStart = Date.now();
      const override = PaymentRoutingOverrideService.createOverride({
        provider_id: 'prov_tripay',
        provider_code: 'TRIPAY',
        environment: 'ALL',
        mode: OverrideMode.FORCE_PROVIDER,
        start_at: new Date(Date.now() - 10000).toISOString(),
        end_at: new Date(Date.now() + 3600000).toISOString(),
        reason: 'Commercial priority test for TriPay MDR campaign',
        created_by: 'admin@gateway.local',
      });

      const req: RoutingRequest = {
        transactionId: `test_tx_7_${Date.now()}`,
        serviceType: ProviderType.PAYMENT,
        paymentMethod: PaymentMethodCode.QRIS,
        amount: 200000,
      };

      const ranking = PaymentRoutingEngine.rankProviders(req);
      const selected = ranking.selected;

      // Clean up override
      PaymentRoutingOverrideService.revokeOverride(override.id);

      const passed = selected !== undefined && selected.providerCode === 'TRIPAY' && selected.totalScore >= 900;

      results.push({
        id: 'TEST_07_ADMIN_MANUAL_OVERRIDE_FORCE',
        name: 'Scenario 7: Admin Manual Override (FORCE_PROVIDER) -> Enforces Target Provider',
        category: 'Admin Control & Override',
        passed,
        durationMs: Date.now() - tStart,
        expected: 'TRIPAY forcefully selected (Score 999)',
        actual: selected ? `${selected.providerCode} selected (Score: ${selected.totalScore})` : 'None',
        details: [
          `Decision Reason: ${ranking.decisionReason}`,
          `Override ID: ${override.id}`,
        ],
      });
    }

    // -------------------------------------------------------------
    // Test 8: Specific VIP / Customer Segment Rule Precedence
    // -------------------------------------------------------------
    {
      const tStart = Date.now();
      const req: RoutingRequest = {
        transactionId: `test_tx_8_${Date.now()}`,
        serviceType: ProviderType.PAYMENT,
        paymentMethod: PaymentMethodCode.VIRTUAL_ACCOUNT,
        customerSegment: 'ENTERPRISE',
        amount: 5000000,
      };

      const ranking = PaymentRoutingEngine.rankProviders(req);
      const selected = ranking.selected;
      const passed = selected !== undefined && selected.providerCode === 'XENDIT' && ranking.matchedRuleName?.includes('Enterprise VA');

      results.push({
        id: 'TEST_08_RULE_PRIORITY_PRECEDENCE',
        name: 'Scenario 8: Rule Precedence -> Specific Enterprise VA Rule overrides Global Default',
        category: 'Rule Engine Precedence',
        passed,
        durationMs: Date.now() - tStart,
        expected: 'XENDIT selected matching Priority #2 Enterprise VA Rule',
        actual: selected ? `${selected.providerCode} selected, Rule: ${ranking.matchedRuleName}` : 'None',
        details: [
          `Matched Rule: ${ranking.matchedRuleName}`,
          `Total Score: ${selected?.totalScore}`,
        ],
      });
    }

    const passedCount = results.filter((r) => r.passed).length;

    return {
      total: results.length,
      passed: passedCount,
      failed: results.length - passedCount,
      durationMs: Date.now() - startTime,
      results,
      executedAt: new Date().toISOString(),
    };
  }
}
