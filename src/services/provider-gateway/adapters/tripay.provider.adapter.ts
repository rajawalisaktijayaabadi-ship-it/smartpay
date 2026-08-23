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

export class TriPayProviderAdapter implements ProviderAdapter {
  public readonly providerCode = 'TRIPAY';
  public readonly providerName = 'TriPay Payment Channel';
  public readonly providerType = ProviderType.PAYMENT;
  public readonly supportedCapabilities: ProviderCapability[] = [
    ProviderCapability.PAYMENT,
    ProviderCapability.QRIS,
    ProviderCapability.INQUIRY,
    ProviderCapability.STATUS_CHECK,
    ProviderCapability.BALANCE_INQUIRY,
  ];

  public async initialize(_context: ProviderRequestContext): Promise<void> {}

  public async healthCheck(_context: ProviderRequestContext): Promise<ProviderHealthCheckResult> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 55 + Math.random() * 25));
    return {
      healthy: true,
      status: HealthStatus.HEALTHY,
      latencyMs: Date.now() - startTime,
      httpStatus: 200,
      message: 'TriPay Channel OK',
      checkedAt: new Date().toISOString(),
    };
  }

  public async execute<T = unknown>(
    request: ProviderExecuteRequest,
    context: ProviderRequestContext
  ): Promise<NormalizedProviderResponse<T>> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 65 + Math.random() * 25));
    const executionTimeMs = Date.now() - startTime;

    const op = request.endpointType;
    const p = request.payload || {};

    let vendorResponse: Record<string, unknown> = {};

    switch (op) {
      case EndpointType.PAYMENT:
      case EndpointType.CREATE:
        vendorResponse = {
          success: true,
          message: 'Transaksi berhasil dibuat',
          data: {
            reference: `TRIPAY-${Date.now()}`,
            merchant_ref: (p.orderId as string) || `ORD-${Date.now()}`,
            payment_method: (p.paymentMethod as string) || 'QRIS',
            payment_name: 'QRIS TriPay Realtime',
            amount: Number(p.amount || 50000),
            fee_merchant: 0,
            fee_customer: 750,
            total_fee: 750,
            amount_received: Number(p.amount || 50000),
            pay_code: (p.paymentMethod as string)?.includes('VA') ? '88009988112233' : undefined,
            qr_string: '00020101021226580014ID.GO.BI.QRIS01189360099900011223335204549953033605802ID5911TriPayMerch6007Jakarta6304ABCD',
            status: 'UNPAID',
            expired_time: Math.floor(Date.now() / 1000) + 1800,
          },
        };
        break;

      case EndpointType.BALANCE:
        vendorResponse = {
          success: true,
          message: 'Data saldo merchant',
          data: {
            balance: 89000000,
            pending_balance: 3200000,
          },
        };
        break;

      default:
        vendorResponse = {
          success: true,
          message: 'TriPay request processed',
          data: { reference: `TP-${Date.now()}` },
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
    const tpStatus = String(data.status || 'UNPAID');

    let normalizedStatus = NormalizedProviderStatus.PENDING;
    if (tpStatus === 'PAID' || tpStatus === 'SETTLED') {
      normalizedStatus = NormalizedProviderStatus.SUCCESS;
    } else if (tpStatus === 'EXPIRED' || tpStatus === 'FAILED' || tpStatus === 'REFUND') {
      normalizedStatus = NormalizedProviderStatus.FAILED;
    }

    return {
      success: Boolean(res.success),
      status: normalizedStatus,
      providerReference: String(data.reference || `TRIPAY-${Date.now()}`),
      code: '200',
      message: String(res.message || 'TriPay Success'),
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
      code: String(err.code || 'TRIPAY_ERROR'),
      message: String(err.message || 'TriPay Channel Error'),
      httpStatus: Number(err.httpStatus || 500),
      isRetryable: !err.isTimeout,
      rawSafeDetails: SensitiveDataRedactor.redact(err) as Record<string, unknown>,
    };
  }
}
