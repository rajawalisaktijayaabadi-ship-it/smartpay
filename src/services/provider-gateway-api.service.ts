import {
  ActivationStage,
  CredentialType,
  Environment,
  HealthStatus,
  PaymentProviderEntity,
  ProviderBalanceEntity,
  ProviderCapability,
  ProviderCredentialEntity,
  ProviderExecuteRequest,
  ProviderHealthCheckEntity,
  ProviderMetricEntity,
  ProviderRequestLogEntity,
  ProviderStatus,
  ProviderType,
} from '../types/provider-gateway';
import { ProviderRegistry } from './provider-gateway/provider-registry.service';
import { ProviderCredentialService } from './provider-gateway/provider-credential.service';
import { ProviderGatewayService, RouteAndExecuteOptions } from './provider-gateway/provider-gateway.service';
import { ProviderHealthService } from './provider-gateway/provider-health.service';
import { ProviderBalanceService } from './provider-gateway/provider-balance.service';
import { CircuitBreakerStatus, ProviderCircuitBreaker } from './provider-gateway/provider-circuit-breaker.service';
import { ProviderGatewayTestSuiteService, ProviderTestSuiteReport } from './provider-gateway/provider-gateway-test-suite.service';

export class ProviderGatewayApiService {
  /**
   * Fetches all registered providers
   */
  public static async getProviders(filter?: {
    type?: ProviderType;
    environment?: Environment;
    status?: ProviderStatus;
    health?: HealthStatus;
  }): Promise<PaymentProviderEntity[]> {
    ProviderRegistry.initialize();
    return ProviderRegistry.getProviders(filter);
  }

  /**
   * Fetches a single provider
   */
  public static async getProvider(idOrCode: string): Promise<PaymentProviderEntity | null> {
    ProviderRegistry.initialize();
    return ProviderRegistry.getProvider(idOrCode);
  }

  /**
   * Updates provider configuration
   */
  public static async updateProvider(
    id: string,
    updates: Partial<PaymentProviderEntity>
  ): Promise<PaymentProviderEntity> {
    return ProviderRegistry.updateProvider(id, updates);
  }

  /**
   * Reorders priority
   */
  public static async updatePriority(id: string, newPriority: number): Promise<PaymentProviderEntity> {
    return ProviderRegistry.updateProviderPriority(id, newPriority);
  }

  /**
   * Toggles scheduled maintenance mode
   */
  public static async toggleMaintenance(
    id: string,
    isInMaintenance: boolean,
    reason?: string
  ): Promise<PaymentProviderEntity> {
    return ProviderRegistry.toggleMaintenance(id, isInMaintenance, reason);
  }

  /**
   * Updates activation workflow stage (Draft -> Testing -> Ready -> Approval -> Active)
   */
  public static async updateActivationStage(
    id: string,
    stage: ActivationStage
  ): Promise<PaymentProviderEntity> {
    return ProviderRegistry.updateActivationStage(id, stage);
  }

  /**
   * Gets masked credentials for a provider
   */
  public static async getCredentials(
    providerId?: string,
    environment?: Environment
  ): Promise<ProviderCredentialEntity[]> {
    return ProviderCredentialService.getMaskedCredentials(providerId, environment);
  }

  /**
   * Adds new credential
   */
  public static async addCredential(
    providerId: string,
    environment: Environment,
    type: CredentialType,
    keyName: string,
    secret: string,
    expiresAt?: string
  ): Promise<ProviderCredentialEntity> {
    const cred = ProviderCredentialService.setCredential(
      providerId,
      environment,
      type,
      keyName,
      secret,
      expiresAt
    );
    return {
      ...cred,
      encrypted_value: '[SECURE_VAULT_ENCRYPTED]',
    };
  }

  /**
   * Rotates credential
   */
  public static async rotateCredential(
    credentialId: string,
    newSecret: string,
    newExpiresAt?: string
  ): Promise<{ oldCredential: ProviderCredentialEntity; newCredential: ProviderCredentialEntity }> {
    const res = ProviderCredentialService.rotateCredential(credentialId, newSecret, newExpiresAt);
    return {
      oldCredential: { ...res.oldCredential, encrypted_value: '[SECURE_VAULT_ENCRYPTED]' },
      newCredential: { ...res.newCredential, encrypted_value: '[SECURE_VAULT_ENCRYPTED]' },
    };
  }

  /**
   * Revokes credential
   */
  public static async revokeCredential(credentialId: string): Promise<ProviderCredentialEntity> {
    return ProviderCredentialService.revokeCredential(credentialId);
  }

  /**
   * Tests provider connectivity & credentials
   */
  public static async testConnection(
    providerId: string,
    environment = Environment.SANDBOX
  ): Promise<{
    connected: boolean;
    latencyMs: number;
    providerName: string;
    environment: Environment;
    message: string;
  }> {
    return await ProviderGatewayService.testConnection(providerId, environment);
  }

  /**
   * Gets health check history
   */
  public static async getHealthHistory(providerId?: string): Promise<ProviderHealthCheckEntity[]> {
    return ProviderHealthService.getHealthHistory(providerId);
  }

  /**
   * Gets all provider metrics
   */
  public static async getMetrics(): Promise<ProviderMetricEntity[]> {
    const map = ProviderHealthService.getAllMetrics();
    return Array.from(map.values());
  }

  /**
   * Gets deposit balances
   */
  public static async getBalances(): Promise<ProviderBalanceEntity[]> {
    return ProviderBalanceService.getAllBalances();
  }

  /**
   * Updates balance manually or via deposit webhook
   */
  public static async updateBalance(providerId: string, newBalance: number): Promise<ProviderBalanceEntity> {
    return ProviderBalanceService.updateBalance(providerId, newBalance);
  }

  /**
   * Gets redacted request logs
   */
  public static async getRequestLogs(providerId?: string, limit = 50): Promise<ProviderRequestLogEntity[]> {
    return ProviderGatewayService.getRequestLogs(providerId, limit);
  }

  /**
   * Gets circuit breaker statuses
   */
  public static async getCircuitBreakers(): Promise<CircuitBreakerStatus[]> {
    return ProviderCircuitBreaker.getAllStatuses();
  }

  /**
   * Trips circuit breaker manually
   */
  public static async tripCircuitBreaker(providerId: string, environment: Environment): Promise<void> {
    ProviderCircuitBreaker.trip(providerId, environment);
  }

  /**
   * Resets circuit breaker manually
   */
  public static async resetCircuitBreaker(providerId: string, environment: Environment): Promise<void> {
    ProviderCircuitBreaker.reset(providerId, environment);
  }

  /**
   * Runs the 18-Scenario Automated Test Suite
   */
  public static async runTestSuite(): Promise<ProviderTestSuiteReport> {
    return await ProviderGatewayTestSuiteService.runAllTests();
  }

  /**
   * Executes route and dispatch
   */
  public static async routeAndExecute<T = unknown>(
    serviceType: ProviderType,
    capability: ProviderCapability,
    request: ProviderExecuteRequest,
    options?: RouteAndExecuteOptions
  ) {
    return await ProviderGatewayService.routeAndExecute<T>(serviceType, capability, request, options);
  }
}
