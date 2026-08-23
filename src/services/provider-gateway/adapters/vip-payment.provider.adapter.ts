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

export class VipPaymentProviderAdapter implements ProviderAdapter {
  public readonly providerCode = 'VIP_PAYMENT';
  public readonly providerName = 'VIP Reseller Digital & Game Top-Up';
  public readonly providerType = ProviderType.GAME;
  public readonly supportedCapabilities: ProviderCapability[] = [
    ProviderCapability.GAME,
    ProviderCapability.VOUCHER,
    ProviderCapability.TICKET,
    ProviderCapability.INQUIRY,
    ProviderCapability.PAYMENT,
    ProviderCapability.BALANCE_INQUIRY,
    ProviderCapability.STATUS_CHECK,
  ];

  public async initialize(_context: ProviderRequestContext): Promise<void> {}

  public async healthCheck(_context: ProviderRequestContext): Promise<ProviderHealthCheckResult> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 50 + Math.random() * 20));
    return {
      healthy: true,
      status: HealthStatus.HEALTHY,
      latencyMs: Date.now() - startTime,
      httpStatus: 200,
      message: 'VIP Payment System Online',
      checkedAt: new Date().toISOString(),
    };
  }

  public async execute<T = unknown>(
    request: ProviderExecuteRequest,
    context: ProviderRequestContext
  ): Promise<NormalizedProviderResponse<T>> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 55 + Math.random() * 30));
    const executionTimeMs = Date.now() - startTime;

    const op = request.endpointType;
    const p = request.payload || {};

    let vendorResponse: Record<string, unknown> = {};

    switch (op) {
      case EndpointType.INQUIRY:
        vendorResponse = {
          result: true,
          data: {
            service_code: (p.productCode as string) || 'MLBB_86_DM',
            target: (p.customerId as string) || '12345678(2001)',
            username: 'ProGamerX',
            price: Number(p.amount || 19500),
          },
          message: 'Nick Validated',
        };
        break;

      case EndpointType.PAYMENT:
      case EndpointType.CREATE:
        vendorResponse = {
          result: true,
          data: {
            trxid: `VIP-TRX-${Date.now()}`,
            data: (p.customerId as string) || '12345678(2001)',
            code: (p.productCode as string) || 'MLBB_86_DM',
            service: 'Mobile Legends 86 Diamonds',
            price: Number(p.amount || 19500),
            status: 'success',
            sn: `MLBB-SN-${Date.now()}-SUCCESS`,
            sisa_saldo: 14200000,
          },
          message: 'Pesanan Berhasil Diproses',
        };
        break;

      case EndpointType.BALANCE:
        vendorResponse = {
          result: true,
          data: {
            balance: 14200000,
          },
          message: 'Informasi Saldo',
        };
        break;

      default:
        vendorResponse = {
          result: true,
          data: { trxid: `VIP-${Date.now()}` },
          message: 'OK',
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
    const data = (res.data || {}) as Record<string, unknown>;
    const statusStr = String(data.status || 'success');

    let normalizedStatus = NormalizedProviderStatus.PROCESSING;
    if (res.result === true && (statusStr === 'success' || !data.status)) {
      normalizedStatus = NormalizedProviderStatus.SUCCESS;
    } else if (statusStr === 'pending' || statusStr === 'waiting') {
      normalizedStatus = NormalizedProviderStatus.PENDING;
    } else {
      normalizedStatus = NormalizedProviderStatus.FAILED;
    }

    return {
      success: Boolean(res.result),
      status: normalizedStatus,
      providerReference: String(data.trxid || `VIP-${Date.now()}`),
      code: '200',
      message: String(res.message || 'VIP Payment Success'),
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
      code: String(err.code || 'VIP_ERROR'),
      message: String(err.message || 'VIP Payment Error'),
      httpStatus: Number(err.httpStatus || 500),
      isRetryable: !err.isTimeout,
      rawSafeDetails: SensitiveDataRedactor.redact(err) as Record<string, unknown>,
    };
  }
}
