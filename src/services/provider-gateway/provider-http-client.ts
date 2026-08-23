import {
  Environment,
  NormalizedErrorCode,
  NormalizedProviderError,
  NormalizedProviderResponse,
  NormalizedProviderStatus,
  ProviderExecuteRequest,
  ProviderRequestContext,
  ProviderRequestLogEntity,
} from '../../types/provider-gateway';
import { ProviderCircuitBreaker } from './provider-circuit-breaker.service';
import { ProviderRateLimiter } from './provider-rate-limiter.service';
import { ProviderTimeoutService } from './provider-timeout.service';
import { ProviderRetryService } from './provider-retry.service';
import { ProviderHealthService } from './provider-health.service';
import { SensitiveDataRedactor } from './sensitive-data-redactor.service';
import { ProviderRegistry } from './provider-registry.service';

const REQUEST_LOGS: ProviderRequestLogEntity[] = [];

export class ProviderHttpClient {
  /**
   * Generates a standard correlation Request ID: REQ-YYYYMMDD-XXXXXXXX
   */
  public static generateRequestId(): string {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const rand = Math.random().toString(36).substring(2, 10).toUpperCase();
    return `REQ-${yyyy}${mm}${dd}-${rand}`;
  }

  /**
   * Centralized HTTP Dispatcher Pipeline
   */
  public static async send<T = unknown>(
    request: ProviderExecuteRequest,
    context: ProviderRequestContext
  ): Promise<NormalizedProviderResponse<T>> {
    const provider = ProviderRegistry.getProvider(context.providerId);
    const adapter = ProviderRegistry.getAdapter(context.providerCode);

    if (!provider || !adapter) {
      throw new Error(`Provider or Adapter not found for code: ${context.providerCode}`);
    }

    const env = context.environment || provider.environment || Environment.SANDBOX;

    // 1. Rate Limiting Check
    const rateCheck = ProviderRateLimiter.checkLimit(
      provider.id,
      env,
      provider.retry_policy ? undefined : 120
    );
    if (!rateCheck.allowed) {
      const err: NormalizedProviderError = {
        category: NormalizedErrorCode.RATE_LIMIT_ERROR,
        code: 'PROVIDER_RATE_LIMITED',
        message: `Provider rate limit exceeded (${rateCheck.currentRpm}/${rateCheck.limitRpm} RPM). Retry after ${rateCheck.retryAfterSeconds}s`,
        isRetryable: true,
      };
      this.recordLog(context, request, 'RATE_LIMITED', 429, 0, 'PROVIDER_RATE_LIMITED', undefined, err);
      throw err;
    }

    // 2. Circuit Breaker Check
    const cbCheck = ProviderCircuitBreaker.canExecute(provider.id, env, provider.circuit_breaker_policy);
    if (!cbCheck.allowed) {
      const err: NormalizedProviderError = {
        category: NormalizedErrorCode.TEMPORARY_ERROR,
        code: 'CIRCUIT_BREAKER_OPEN',
        message: cbCheck.reason || 'Circuit breaker is OPEN',
        isRetryable: false,
      };
      this.recordLog(context, request, 'CIRCUIT_OPEN', 503, 0, 'CIRCUIT_BREAKER_OPEN', undefined, err);
      throw err;
    }

    // Record start of active request
    ProviderRateLimiter.recordStart(provider.id, env);
    const startTime = Date.now();
    let totalAttempts = 1;

    try {
      // 3. Retry Engine & Timeout Controller Execution
      const { result, attempts } = await ProviderRetryService.executeWithRetry<NormalizedProviderResponse<T>>(
        async (attemptNumber) => {
          totalAttempts = attemptNumber;

          return await ProviderTimeoutService.executeWithTimeout<NormalizedProviderResponse<T>>(
            async (_signal) => {
              return await adapter.execute<T>(request, context);
            },
            {
              timeoutMs: context.timeoutMs || provider.timeout_ms || 10000,
              operationName: `${context.providerCode}:${request.endpointType}`,
              isFinancialOperation: request.isFinancialOperation,
            }
          );
        },
        provider.retry_policy,
        request.isFinancialOperation
      );

      const durationMs = Date.now() - startTime;

      // 4. Success Path
      ProviderCircuitBreaker.recordSuccess(provider.id, env);
      ProviderHealthService.updateMetric(provider.id, true, false, totalAttempts > 1, false, durationMs);

      result.retryAttempts = totalAttempts - 1;
      result.executionTimeMs = durationMs;

      this.recordLog(
        context,
        request,
        'SUCCESS',
        200,
        durationMs,
        undefined,
        result.data,
        undefined
      );

      return result;
    } catch (rawError) {
      const durationMs = Date.now() - startTime;
      const normError = await adapter.normalizeError(rawError, context);

      const isTimeout = normError.category === NormalizedErrorCode.TIMEOUT_ERROR;

      // Update circuit breaker on server/network errors
      if (
        normError.category === NormalizedErrorCode.NETWORK_ERROR ||
        normError.category === NormalizedErrorCode.PROVIDER_ERROR ||
        isTimeout
      ) {
        ProviderCircuitBreaker.recordFailure(provider.id, env, provider.circuit_breaker_policy);
      }

      ProviderHealthService.updateMetric(
        provider.id,
        false,
        isTimeout,
        totalAttempts > 1,
        false,
        durationMs
      );

      this.recordLog(
        context,
        request,
        isTimeout ? 'TIMEOUT' : 'FAILED',
        normError.httpStatus || 500,
        durationMs,
        normError.code,
        undefined,
        normError
      );

      // Return or throw standardized normalized response
      if (request.isFinancialOperation && isTimeout) {
        // Safe financial timeout response: UNKNOWN status instead of failure!
        return {
          success: false,
          status: NormalizedProviderStatus.UNKNOWN,
          providerReference: `TIMEOUT-${Date.now()}`,
          code: 'PROVIDER_TIMEOUT',
          message: 'Request timed out. Transaction status is UNKNOWN; status inquiry required.',
          executionTimeMs: durationMs,
          requestId: context.requestId,
          retryAttempts: totalAttempts - 1,
        };
      }

      throw normError;
    } finally {
      ProviderRateLimiter.recordEnd(provider.id, env);
    }
  }

  /**
   * Records secure redacted request log in telemetry store
   */
  private static recordLog(
    context: ProviderRequestContext,
    request: ProviderExecuteRequest,
    status: 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'CIRCUIT_OPEN' | 'RATE_LIMITED',
    httpStatus: number,
    durationMs: number,
    errorCode?: string,
    responseData?: unknown,
    errorData?: unknown
  ): void {
    const log: ProviderRequestLogEntity = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      request_id: context.requestId,
      provider_id: context.providerId,
      environment: context.environment,
      operation: String(request.endpointType),
      service_type: context.serviceType,
      transaction_id: context.transactionId,
      payment_id: context.paymentId,
      http_method: 'POST',
      endpoint_name: String(request.endpointType),
      status,
      http_status: httpStatus,
      duration_ms: durationMs,
      error_code: errorCode,
      redacted_request_payload: JSON.stringify(SensitiveDataRedactor.redact(request.payload || {})),
      redacted_response_payload: JSON.stringify(
        SensitiveDataRedactor.redact(responseData || errorData || {})
      ),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    REQUEST_LOGS.unshift(log);
    if (REQUEST_LOGS.length > 300) {
      REQUEST_LOGS.pop();
    }
  }

  /**
   * Retrieves redacted request logs for CMS
   */
  public static getRequestLogs(providerId?: string, limit = 50): ProviderRequestLogEntity[] {
    if (!providerId) return REQUEST_LOGS.slice(0, limit);
    return REQUEST_LOGS.filter((l) => l.provider_id === providerId).slice(0, limit);
  }
}
