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

export class MidtransProviderAdapter implements ProviderAdapter {
  public readonly providerCode = 'MIDTRANS';
  public readonly providerName = 'Midtrans Payment Gateway (GoTo Financial)';
  public readonly providerType = ProviderType.PAYMENT;
  public readonly supportedCapabilities: ProviderCapability[] = [
    ProviderCapability.PAYMENT,
    ProviderCapability.QRIS,
    ProviderCapability.REFUND,
    ProviderCapability.INQUIRY,
    ProviderCapability.STATUS_CHECK,
    ProviderCapability.CANCEL,
    ProviderCapability.TOKENIZATION,
    ProviderCapability.THREE_DS,
    ProviderCapability.DIRECT_DEBIT,
  ];

  public async initialize(_context: ProviderRequestContext): Promise<void> {
    // Adapter initialization / handshake
  }

  public async healthCheck(_context: ProviderRequestContext): Promise<ProviderHealthCheckResult> {
    const startTime = Date.now();
    // Simulate real probe latency
    await new Promise((r) => setTimeout(r, 45 + Math.random() * 25));
    const latency = Date.now() - startTime;

    return {
      healthy: true,
      status: HealthStatus.HEALTHY,
      latencyMs: latency,
      httpStatus: 200,
      message: 'Midtrans Core API Ping OK (v2.0)',
      checkedAt: new Date().toISOString(),
    };
  }

  public async execute<T = unknown>(
    request: ProviderExecuteRequest,
    context: ProviderRequestContext
  ): Promise<NormalizedProviderResponse<T>> {
    const startTime = Date.now();

    // Simulated vendor API latency
    await new Promise((r) => setTimeout(r, 60 + Math.random() * 40));
    const executionTimeMs = Date.now() - startTime;

    const op = request.endpointType;
    const p = request.payload || {};

    let vendorResponse: Record<string, unknown> = {};

    switch (op) {
      case EndpointType.PAYMENT:
      case EndpointType.CREATE:
        vendorResponse = {
          status_code: '201',
          status_message: 'Success, transaction is created',
          transaction_id: `mid_tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          order_id: (p.orderId as string) || `ORD-${Date.now()}`,
          gross_amount: String(p.amount || 10000),
          currency: 'IDR',
          payment_type: (p.paymentMethod as string) || 'qris',
          transaction_time: new Date().toISOString(),
          transaction_status: 'pending',
          fraud_status: 'accept',
          actions: [
            {
              name: 'generate-qr-code',
              method: 'GET',
              url: `https://api.midtrans.com/v2/qris/qr/${Date.now()}`,
            },
          ],
        };
        break;

      case EndpointType.INQUIRY:
      case EndpointType.STATUS:
        vendorResponse = {
          status_code: '200',
          status_message: 'Transaction status retrieved',
          transaction_id: (p.providerReference as string) || `mid_tx_${Date.now()}`,
          order_id: (p.orderId as string) || `ORD-${Date.now()}`,
          gross_amount: String(p.amount || 50000),
          transaction_status: 'settlement',
          fraud_status: 'accept',
          settlement_time: new Date().toISOString(),
        };
        break;

      case EndpointType.REFUND:
        vendorResponse = {
          status_code: '200',
          status_message: 'Refund has been accepted',
          transaction_id: (p.providerReference as string) || `mid_tx_${Date.now()}`,
          refund_id: `ref_mid_${Date.now()}`,
          refund_amount: String(p.refundAmount || 10000),
          reason: (p.reason as string) || 'Customer request',
        };
        break;

      default:
        vendorResponse = {
          status_code: '200',
          status_message: 'Operation executed successfully',
          operation: op,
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
    const statusCode = String(res.status_code || '200');
    const midStatus = String(res.transaction_status || '');

    let normalizedStatus = NormalizedProviderStatus.PROCESSING;
    if (midStatus === 'settlement' || midStatus === 'capture' || statusCode === '200') {
      normalizedStatus = NormalizedProviderStatus.SUCCESS;
    } else if (midStatus === 'pending' || statusCode === '201') {
      normalizedStatus = NormalizedProviderStatus.PENDING;
    } else if (midStatus === 'deny' || midStatus === 'cancel' || midStatus === 'expire') {
      normalizedStatus = NormalizedProviderStatus.FAILED;
    }

    const isSuccess = statusCode.startsWith('2') && midStatus !== 'deny' && midStatus !== 'cancel' && midStatus !== 'expire';

    return {
      success: isSuccess,
      status: normalizedStatus,
      providerReference: String(res.transaction_id || res.refund_id || `mid_${Date.now()}`),
      code: statusCode,
      message: String(res.status_message || 'Success from Midtrans Core API'),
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
    const msg = String(err.message || 'Midtrans Error');

    let category = NormalizedErrorCode.PROVIDER_ERROR;
    let isRetryable = false;

    if (err.isTimeout) {
      category = NormalizedErrorCode.TIMEOUT_ERROR;
      isRetryable = false; // Financial timeout safety
    } else if (msg.includes('401') || msg.includes('Access denied')) {
      category = NormalizedErrorCode.AUTHENTICATION_ERROR;
    } else if (msg.includes('400') || msg.includes('Validation')) {
      category = NormalizedErrorCode.VALIDATION_ERROR;
    } else if (msg.includes('502') || msg.includes('503') || msg.includes('504')) {
      category = NormalizedErrorCode.NETWORK_ERROR;
      isRetryable = true;
    }

    return {
      category,
      code: String(err.code || 'MIDTRANS_ERROR'),
      message: msg,
      httpStatus: Number(err.httpStatus || 500),
      isRetryable,
      rawSafeDetails: SensitiveDataRedactor.redact(err) as Record<string, unknown>,
    };
  }
}
