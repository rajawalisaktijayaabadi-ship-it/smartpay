import {
  Environment,
  NormalizedErrorCode,
  NormalizedProviderError,
  NormalizedProviderResponse,
  PaymentProviderEntity,
  ProviderBalanceEntity,
  ProviderCapability,
  ProviderExecuteRequest,
  ProviderHealthCheckResult,
  ProviderRequestContext,
  ProviderRequestLogEntity,
  ProviderType,
  RoutingStrategy,
} from '../../types/provider-gateway';
import { ProviderRegistry } from './provider-registry.service';
import { ProviderHttpClient } from './provider-http-client';
import { ProviderRoutingEngine } from './provider-routing.engine';
import { ProviderHealthService } from './provider-health.service';
import { ProviderBalanceService } from './provider-balance.service';

export interface RouteAndExecuteOptions {
  amount?: number;
  currency?: string;
  environment?: Environment;
  strategy?: RoutingStrategy;
  transactionId?: string;
  paymentId?: string;
  merchantId?: string;
  userId?: string;
  idempotencyKey?: string;
  isFinancialOperation?: boolean;
}

export class ProviderGatewayService {
  /**
   * Directly executes an operation on a specified provider through the full pipeline
   */
  public static async execute<T = unknown>(
    context: ProviderRequestContext,
    request: ProviderExecuteRequest
  ): Promise<NormalizedProviderResponse<T>> {
    ProviderRegistry.initialize();
    return await ProviderHttpClient.send<T>(request, context);
  }

  /**
   * Automatically routes, resolves provider, executes request, and handles failovers safely
   */
  public static async routeAndExecute<T = unknown>(
    serviceType: ProviderType,
    capability: ProviderCapability,
    request: ProviderExecuteRequest,
    options: RouteAndExecuteOptions = {}
  ): Promise<{
    response: NormalizedProviderResponse<T>;
    providerUsed: PaymentProviderEntity;
    fallbacksAttempted: string[];
  }> {
    ProviderRegistry.initialize();

    const env = options.environment || Environment.SANDBOX;

    // 1. Select primary and fallback routes
    const routeDecision = ProviderRoutingEngine.selectRoute({
      serviceType,
      requiredCapability: capability,
      amount: options.amount,
      currency: options.currency,
      environment: env,
      strategy: options.strategy,
      merchantId: options.merchantId,
    });

    const primary = routeDecision.selectedProvider;
    const fallbacks = routeDecision.fallbackProviders;
    const fallbacksAttempted: string[] = [];

    const buildContext = (prov: PaymentProviderEntity): ProviderRequestContext => ({
      requestId: ProviderHttpClient.generateRequestId(),
      providerId: prov.id,
      providerCode: prov.provider_code,
      environment: env,
      serviceType,
      operation: request.endpointType,
      transactionId: options.transactionId,
      paymentId: options.paymentId,
      merchantId: options.merchantId,
      userId: options.userId,
      idempotencyKey: options.idempotencyKey,
      timeoutMs: prov.timeout_ms,
    });

    // 2. Attempt primary provider
    try {
      const context = buildContext(primary);
      const res = await ProviderHttpClient.send<T>(request, context);
      return {
        response: res,
        providerUsed: primary,
        fallbacksAttempted,
      };
    } catch (primaryError) {
      const err = primaryError as NormalizedProviderError;

      // Failover safety check: DO NOT failover blind financial payment creations if state is UNKNOWN/TIMEOUT
      if (options.isFinancialOperation && err.category === NormalizedErrorCode.TIMEOUT_ERROR) {
        throw new Error(
          `Primary provider (${primary.provider_name}) timed out during financial transaction. Failover aborted to prevent duplicate charge. Inquiry needed.`
        );
      }

      // 3. Attempt fallbacks in order
      for (const fallback of fallbacks) {
        fallbacksAttempted.push(fallback.provider_code);

        try {
          const fbContext = buildContext(fallback);
          const fbRes = await ProviderHttpClient.send<T>(request, fbContext);
          return {
            response: fbRes,
            providerUsed: fallback,
            fallbacksAttempted,
          };
        } catch {
          // Continue to next fallback
        }
      }

      throw primaryError;
    }
  }

  /**
   * Health check probe on a single provider
   */
  public static async healthCheck(
    providerIdOrCode: string,
    environment = Environment.SANDBOX
  ): Promise<ProviderHealthCheckResult> {
    ProviderRegistry.initialize();
    const prov = ProviderRegistry.getProvider(providerIdOrCode);
    if (!prov) {
      throw new Error(`Provider ${providerIdOrCode} not found`);
    }

    const adapter = ProviderRegistry.getAdapter(prov.provider_code);
    if (!adapter) {
      throw new Error(`Adapter for ${prov.provider_code} not found`);
    }

    const context: ProviderRequestContext = {
      requestId: ProviderHttpClient.generateRequestId(),
      providerId: prov.id,
      providerCode: prov.provider_code,
      environment,
      serviceType: prov.provider_type,
      operation: 'HEALTH',
    };

    const result = await adapter.healthCheck(context);
    ProviderHealthService.recordHealthCheck(prov.id, environment, result);

    return result;
  }

  /**
   * Tests provider connectivity & credentials (used in CMS)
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
    const res = await this.healthCheck(providerId, environment);
    const prov = ProviderRegistry.getProvider(providerId);

    return {
      connected: res.healthy,
      latencyMs: res.latencyMs,
      providerName: prov?.provider_name || providerId,
      environment,
      message: res.message || 'Connected successfully to vendor endpoint',
    };
  }

  /**
   * Retrieves or updates provider balance
   */
  public static getBalance(providerId: string): ProviderBalanceEntity | null {
    return ProviderBalanceService.getBalance(providerId);
  }

  /**
   * Returns all request logs
   */
  public static getRequestLogs(providerId?: string, limit = 50): ProviderRequestLogEntity[] {
    return ProviderHttpClient.getRequestLogs(providerId, limit);
  }
}
