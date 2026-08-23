import {
  EndpointType,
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

export class XenditProviderAdapter implements ProviderAdapter {
  public readonly providerCode = 'XENDIT';
  public readonly providerName = 'Xendit Financial Services';
  public readonly providerType = ProviderType.PAYMENT;
  public readonly supportedCapabilities: ProviderCapability[] = [
    ProviderCapability.PAYMENT,
    ProviderCapability.QRIS,
    ProviderCapability.REFUND,
    ProviderCapability.INQUIRY,
    ProviderCapability.STATUS_CHECK,
    ProviderCapability.BALANCE_INQUIRY,
    ProviderCapability.CANCEL,
  ];

  public async initialize(_context: ProviderRequestContext): Promise<void> {}

  public async healthCheck(_context: ProviderRequestContext): Promise<ProviderHealthCheckResult> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 20));
    return {
      healthy: true,
      status: HealthStatus.HEALTHY,
      latencyMs: Date.now() - startTime,
      httpStatus: 200,
      message: 'Xendit Gateway v1.0 Healthy',
      checkedAt: new Date().toISOString(),
    };
  }

  public async execute<T = unknown>(
    request: ProviderExecuteRequest,
    context: ProviderRequestContext
  ): Promise<NormalizedProviderResponse<T>> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 50 + Math.random() * 30));
    const executionTimeMs = Date.now() - startTime;

    const op = request.endpointType;
    const p = request.payload || {};

    let vendorResponse: Record<string, unknown> = {};

    switch (op) {
      case EndpointType.PAYMENT:
      case EndpointType.CREATE:
        vendorResponse = {
          id: `xnd_inv_${Date.now()}`,
          external_id: (p.orderId as string) || `ORD-${Date.now()}`,
          status: 'PENDING',
          amount: Number(p.amount || 25000),
          invoice_url: `https://checkout.xendit.co/web/${Date.now()}`,
          expiry_date: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
          created: new Date().toISOString(),
        };
        break;

      case EndpointType.BALANCE:
        vendorResponse = {
          balance: 145000000,
          currency: 'IDR',
          account_type: 'CASH',
        };
        break;

      default:
        vendorResponse = {
          id: `xnd_res_${Date.now()}`,
          status: 'COMPLETED',
          message: 'Operation executed successfully',
        };
    }

    return this.normalizeResponse<T>(vendorResponse, context, executionTimeMs);
  }

  public async normalizeResponse<T = unknown>(
    rawResponse: unknown,
    context: ProviderRequestContext,
    executionTimeMs: number
  ): Promise<NormalizedProviderResponse<T>> {
    const res = rawResponse as Record<string, unknown>;
    const status = String(res.status || 'COMPLETED');

    let normalizedStatus = NormalizedProviderStatus.PROCESSING;
    if (status === 'COMPLETED' || status === 'PAID' || status === 'SETTLED') {
      normalizedStatus = NormalizedProviderStatus.SUCCESS;
    } else if (status === 'PENDING') {
      normalizedStatus = NormalizedProviderStatus.PENDING;
    } else if (status === 'EXPIRED' || status === 'FAILED') {
      normalizedStatus = NormalizedProviderStatus.FAILED;
    }

    return {
      success: normalizedStatus !== NormalizedProviderStatus.FAILED,
      status: normalizedStatus,
      providerReference: String(res.id || `xnd_${Date.now()}`),
      code: '200',
      message: 'Xendit Operation Success',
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
      code: String(err.code || 'XENDIT_ERROR'),
      message: String(err.message || 'Xendit Request Error'),
      httpStatus: Number(err.httpStatus || 500),
      isRetryable: !err.isTimeout,
      rawSafeDetails: SensitiveDataRedactor.redact(err) as Record<string, unknown>,
    };
  }
}
