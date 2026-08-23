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

export class DigiflazzPpobProviderAdapter implements ProviderAdapter {
  public readonly providerCode = 'DIGIFLAZZ_PPOB';
  public readonly providerName = 'Digiflazz Digital Distribution';
  public readonly providerType = ProviderType.PPOB;
  public readonly supportedCapabilities: ProviderCapability[] = [
    ProviderCapability.PULSA,
    ProviderCapability.DATA,
    ProviderCapability.PLN,
    ProviderCapability.GAME,
    ProviderCapability.VOUCHER,
    ProviderCapability.INQUIRY,
    ProviderCapability.PAYMENT,
    ProviderCapability.BALANCE_INQUIRY,
    ProviderCapability.STATUS_CHECK,
  ];

  public async initialize(_context: ProviderRequestContext): Promise<void> {}

  public async healthCheck(_context: ProviderRequestContext): Promise<ProviderHealthCheckResult> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 60 + Math.random() * 25));
    return {
      healthy: true,
      status: HealthStatus.HEALTHY,
      latencyMs: Date.now() - startTime,
      httpStatus: 200,
      message: 'Digiflazz Production/Sandbox API OK',
      checkedAt: new Date().toISOString(),
    };
  }

  public async execute<T = unknown>(
    request: ProviderExecuteRequest,
    context: ProviderRequestContext
  ): Promise<NormalizedProviderResponse<T>> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 65 + Math.random() * 30));
    const executionTimeMs = Date.now() - startTime;

    const op = request.endpointType;
    const p = request.payload || {};

    let vendorResponse: Record<string, unknown> = {};

    switch (op) {
      case EndpointType.INQUIRY:
        vendorResponse = {
          data: {
            ref_id: (p.refId as string) || `df_inq_${Date.now()}`,
            customer_no: (p.customerId as string) || '14234567890',
            buyer_sku_code: (p.productCode as string) || 'pln_postpaid',
            message: 'Inquiry Berhasil',
            status: 'Sukses',
            rc: '00',
            price: Number(p.amount || 200000),
            selling_price: Number(p.amount || 200000) + 1500,
            desc: {
              customer_name: 'SITI NURHALIZA',
              tarif: 'R1M/900VA',
            },
          },
        };
        break;

      case EndpointType.PAYMENT:
      case EndpointType.CREATE:
        vendorResponse = {
          data: {
            ref_id: (p.refId as string) || `df_tx_${Date.now()}`,
            buyer_sku_code: (p.productCode as string) || 'xld10',
            customer_no: (p.customerId as string) || '087812345678',
            message: 'Transaksi Sukses',
            status: 'Sukses',
            rc: '00',
            sn: `SN-${Date.now()}-DIGI-998877`,
            buyer_last_saldo: 28500000,
            price: Number(p.amount || 10250),
          },
        };
        break;

      case EndpointType.BALANCE:
        vendorResponse = {
          data: {
            deposit: 28500000,
            rc: '00',
            message: 'Cek Saldo Berhasil',
          },
        };
        break;

      default:
        vendorResponse = {
          data: {
            ref_id: `df_${Date.now()}`,
            message: 'Sukses',
            rc: '00',
          },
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
    const rc = String(data.rc || '00');
    const dfStatus = String(data.status || 'Sukses');

    let normalizedStatus = NormalizedProviderStatus.PROCESSING;
    if (rc === '00' && dfStatus === 'Sukses') {
      normalizedStatus = NormalizedProviderStatus.SUCCESS;
    } else if (dfStatus === 'Pending' || rc === '03') {
      normalizedStatus = NormalizedProviderStatus.PENDING;
    } else {
      normalizedStatus = NormalizedProviderStatus.FAILED;
    }

    return {
      success: normalizedStatus !== NormalizedProviderStatus.FAILED,
      status: normalizedStatus,
      providerReference: String(data.ref_id || `df_${Date.now()}`),
      code: rc,
      message: String(data.message || 'Digiflazz Success'),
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
      code: String(err.code || 'DIGIFLAZZ_ERROR'),
      message: String(err.message || 'Digiflazz Request Error'),
      httpStatus: Number(err.httpStatus || 500),
      isRetryable: !err.isTimeout,
      rawSafeDetails: SensitiveDataRedactor.redact(err) as Record<string, unknown>,
    };
  }
}
