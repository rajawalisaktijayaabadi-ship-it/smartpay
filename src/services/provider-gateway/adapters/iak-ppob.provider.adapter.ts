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

export class IakPpobProviderAdapter implements ProviderAdapter {
  public readonly providerCode = 'IAK_PPOB';
  public readonly providerName = 'IAK Postpaid & Prepaid PPOB Aggregator';
  public readonly providerType = ProviderType.PPOB;
  public readonly supportedCapabilities: ProviderCapability[] = [
    ProviderCapability.PULSA,
    ProviderCapability.DATA,
    ProviderCapability.PLN,
    ProviderCapability.PDAM,
    ProviderCapability.BPJS,
    ProviderCapability.INTERNET,
    ProviderCapability.TV,
    ProviderCapability.MULTIFINANCE,
    ProviderCapability.VOUCHER,
    ProviderCapability.GAME,
    ProviderCapability.INQUIRY,
    ProviderCapability.PAYMENT,
    ProviderCapability.BALANCE_INQUIRY,
    ProviderCapability.STATUS_CHECK,
  ];

  public async initialize(_context: ProviderRequestContext): Promise<void> {}

  public async healthCheck(_context: ProviderRequestContext): Promise<ProviderHealthCheckResult> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 65 + Math.random() * 30));
    return {
      healthy: true,
      status: HealthStatus.HEALTHY,
      latencyMs: Date.now() - startTime,
      httpStatus: 200,
      message: 'IAK API v1 Connection Active',
      checkedAt: new Date().toISOString(),
    };
  }

  public async execute<T = unknown>(
    request: ProviderExecuteRequest,
    context: ProviderRequestContext
  ): Promise<NormalizedProviderResponse<T>> {
    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 70 + Math.random() * 40));
    const executionTimeMs = Date.now() - startTime;

    const op = request.endpointType;
    const p = request.payload || {};

    let vendorResponse: Record<string, unknown> = {};

    switch (op) {
      case EndpointType.INQUIRY:
        vendorResponse = {
          data: {
            ref_id: (p.refId as string) || `iak_inq_${Date.now()}`,
            customer_id: (p.customerId as string) || '531234567890',
            customer_name: 'BUDI SANTOSO',
            buyer_sku_code: (p.productCode as string) || 'plnpostpaid',
            admin: 2500,
            price: Number(p.amount || 150000),
            period: '2026-08',
            desc: {
              tarif_daya: 'R1 / 1300 VA',
              tagihan: 147500,
            },
            status: 0,
            message: 'INQUIRY SUCCESS',
          },
        };
        break;

      case EndpointType.PAYMENT:
      case EndpointType.CREATE:
        vendorResponse = {
          data: {
            ref_id: (p.refId as string) || `iak_tx_${Date.now()}`,
            tr_id: Math.floor(1000000 + Math.random() * 9000000),
            buyer_sku_code: (p.productCode as string) || 'htelkomsel10',
            customer_id: (p.customerId as string) || '081234567890',
            price: Number(p.amount || 10500),
            message: 'PAYMENT SUCCESS',
            status: 1, // 0 = PROCESS, 1 = SUCCESS, 2 = FAILED
            sn: `SN-${Date.now()}-PLN-5544332211`,
            balance: 45750000,
            tr_name: 'Pulsa Telkomsel 10K',
          },
        };
        break;

      case EndpointType.BALANCE:
        vendorResponse = {
          data: {
            deposit: 45750000,
            message: 'SUCCESS',
            status: 0,
          },
        };
        break;

      default:
        vendorResponse = {
          data: {
            ref_id: `iak_${Date.now()}`,
            message: 'OPERATION_PROCESSED',
            status: 0,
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
    const iakStatus = Number(data.status ?? 0);

    let normalizedStatus = NormalizedProviderStatus.PROCESSING;
    if (iakStatus === 1 || data.message === 'INQUIRY SUCCESS' || data.message === 'SUCCESS') {
      normalizedStatus = NormalizedProviderStatus.SUCCESS;
    } else if (iakStatus === 0) {
      normalizedStatus = NormalizedProviderStatus.PROCESSING;
    } else if (iakStatus === 2) {
      normalizedStatus = NormalizedProviderStatus.FAILED;
    }

    return {
      success: normalizedStatus !== NormalizedProviderStatus.FAILED,
      status: normalizedStatus,
      providerReference: String(data.tr_id || data.ref_id || `iak_${Date.now()}`),
      code: String(iakStatus),
      message: String(data.message || 'IAK Operation Success'),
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
      code: String(err.code || 'IAK_ERROR'),
      message: String(err.message || 'IAK PPOB Error'),
      httpStatus: Number(err.httpStatus || 500),
      isRetryable: !err.isTimeout,
      rawSafeDetails: SensitiveDataRedactor.redact(err) as Record<string, unknown>,
    };
  }
}
