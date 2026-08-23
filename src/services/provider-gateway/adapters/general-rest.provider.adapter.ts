import {
  NormalizedErrorCode,
  NormalizedProviderError,
  NormalizedProviderResponse,
  NormalizedProviderStatus,
  HealthStatus,
  ProviderCapability,
  ProviderExecuteRequest,
  ProviderHealthCheckResult,
  ProviderRequestContext,
  ProviderType,
} from '../../../types/provider-gateway';
import { ProviderAdapter } from './provider.adapter.interface';
import { SensitiveDataRedactor } from '../sensitive-data-redactor.service';

export class GeneralRestProviderAdapter implements ProviderAdapter {
  public readonly providerCode: string;
  public readonly providerName: string;
  public readonly providerType: ProviderType;
  public readonly supportedCapabilities: ProviderCapability[];

  constructor(
    code = 'GENERAL_REST',
    name = 'Generic REST API Gateway',
    type = ProviderType.GENERAL,
    capabilities: ProviderCapability[] = [ProviderCapability.INQUIRY, ProviderCapability.PAYMENT]
  ) {
    this.providerCode = code;
    this.providerName = name;
    this.providerType = type;
    this.supportedCapabilities = capabilities;
  }

  public async initialize(_context: ProviderRequestContext): Promise<void> {}

  public async healthCheck(_context: ProviderRequestContext): Promise<ProviderHealthCheckResult> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 45));
    return {
      healthy: true,
      status: HealthStatus.HEALTHY,
      latencyMs: Date.now() - startTime,
      httpStatus: 200,
      message: `${this.providerName} Ping OK`,
      checkedAt: new Date().toISOString(),
    };
  }

  public async execute<T = unknown>(
    request: ProviderExecuteRequest,
    context: ProviderRequestContext
  ): Promise<NormalizedProviderResponse<T>> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 50));
    const executionTimeMs = Date.now() - startTime;

    const mockResponse = {
      status: 'SUCCESS',
      code: '200',
      message: 'Generic REST request processed',
      reference: `GEN-${Date.now()}`,
      payload: request.payload,
    };

    return this.normalizeResponse<T>(mockResponse, context, executionTimeMs);
  }

  public async normalizeResponse<T = unknown>(
    rawResponse: unknown,
    context: ProviderRequestContext,
    executionTimeMs: number
  ): Promise<NormalizedProviderResponse<T>> {
    const res = rawResponse as Record<string, unknown>;

    return {
      success: true,
      status: NormalizedProviderStatus.SUCCESS,
      providerReference: String(res.reference || `GEN-${Date.now()}`),
      code: String(res.code || '200'),
      message: String(res.message || 'Success'),
      data: res as unknown as T,
      rawSafeMetadata: SensitiveDataRedactor.redact(res) as Record<string, unknown>,
      executionTimeMs,
      requestId: context.requestId,
      retryAttempts: 0,
    };
  }

  public async normalizeError(
    rawError: unknown,
    _context: ProviderRequestContext
  ): Promise<NormalizedProviderError> {
    const err = rawError as Record<string, unknown>;
    return {
      category: err.isTimeout ? NormalizedErrorCode.TIMEOUT_ERROR : NormalizedErrorCode.PROVIDER_ERROR,
      code: String(err.code || 'REST_ERROR'),
      message: String(err.message || 'REST Provider Error'),
      httpStatus: Number(err.httpStatus || 500),
      isRetryable: !err.isTimeout,
      rawSafeDetails: SensitiveDataRedactor.redact(err) as Record<string, unknown>,
    };
  }
}
