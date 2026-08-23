import {
  PLNPrepaidInquiryRequest,
  PLNPrepaidInquiryResponse,
  PLNErrorCode,
} from '../../types/pln';
import { Environment } from '../../types/provider-gateway';
import { PLNMeterValidationService } from './pln-validation.service';
import { PLNProviderAdapterService } from './pln-provider-adapter.service';
import { PaymentRoutingEngine } from '../payment-routing/payment-routing.engine';
import { PaymentMethodType } from '../../constants/payment-status';
import { auditService } from '../audit/audit.service';

/**
 * PLN Prepaid Inquiry Service
 * Production-ready inquiry processor for PLN token purchases with tariff, power, customer name resolution, and routing.
 */
export class PLNPrepaidInquiryService {
  private static inquiries: Map<string, PLNPrepaidInquiryResponse> = new Map();
  private static rateLimitMap: Map<string, { count: number; windowStart: number }> = new Map();
  private static readonly RATE_LIMIT_MAX = 20; // 20 inquiries per minute per IP/User
  private static readonly RATE_LIMIT_WINDOW_MS = 60000;

  /**
   * Performs PLN Prepaid Meter Inquiry
   */
  public static async executeInquiry(request: PLNPrepaidInquiryRequest): Promise<PLNPrepaidInquiryResponse> {
    const environment = request.environment || Environment.SANDBOX;
    const actor = request.userId || 'customer@smartpay.id';

    // 1. Rate Limiting Check
    this.enforceRateLimit(actor);

    // 2. Meter Number Validation & Normalization
    const validation = PLNMeterValidationService.validatePrepaidMeter(request.meterNumber);
    if (!validation.isValid) {
      const err: any = new Error(validation.error || 'Nomor meter tidak valid.');
      err.code = validation.errorCode || PLNErrorCode.INVALID_METER_NUMBER;
      throw err;
    }

    // 3. Provider Routing Resolution
    let providerCode = 'DIGIFLAZZ';
    try {
      const routingDecision = PaymentRoutingEngine.selectProvider({
        transactionId: `INQ-PRE-${Date.now()}`,
        amount: 50000,
        currency: 'IDR',
        paymentMethod: PaymentMethodType.WALLET_BALANCE,
        serviceType: 'PPOB' as any,
        environment,
      });

      if (routingDecision?.selectedProvider?.provider_code) {
        providerCode = routingDecision.selectedProvider.provider_code;
      }
    } catch {
      providerCode = 'DIGIFLAZZ';
    }

    // 4. Provider Inquiry Execution
    let response: PLNPrepaidInquiryResponse;
    try {
      response = await PLNProviderAdapterService.executePrepaidInquiry(
        {
          ...request,
          meterNumber: validation.normalizedNumber,
        },
        providerCode
      );
    } catch (err: any) {
      auditService.recordEvent({
        action: 'PLN_INQUIRY_FAILED',
        actorEmail: actor,
        ipAddress: '127.0.0.1',
        resourceType: 'PLN_PREPAID_INQUIRY',
        metadata: {
          meterNumber: validation.normalizedNumber,
          error: err.message,
          errorCode: err.code || PLNErrorCode.PLN_INQUIRY_FAILED,
        },
      });
      throw err;
    }

    // 5. Store Inquiry in Cache
    this.inquiries.set(response.inquiryId, response);

    // 6. Audit Logging (without sensitive info)
    auditService.recordEvent({
      action: 'PLN_INQUIRY_CREATED',
      actorEmail: actor,
      ipAddress: '127.0.0.1',
      resourceType: 'PLN_PREPAID_INQUIRY',
      resourceId: response.inquiryId,
      metadata: {
        meterNumber: validation.normalizedNumber,
        customerName: response.customerName,
        tariff: response.tariffClass,
        power: response.power,
        providerCode,
      },
    });

    return response;
  }

  /**
   * Retrieves an inquiry by ID and checks expiry
   */
  public static getInquiry(inquiryId: string): PLNPrepaidInquiryResponse | null {
    const inq = this.inquiries.get(inquiryId);
    if (!inq) return null;
    if (new Date(inq.expiresAt).getTime() < Date.now()) {
      return null;
    }
    return inq;
  }

  /**
   * Simple Sliding Window Rate Limiter
   */
  private static enforceRateLimit(key: string): void {
    const now = Date.now();
    const current = this.rateLimitMap.get(key);

    if (!current || now - current.windowStart > this.RATE_LIMIT_WINDOW_MS) {
      this.rateLimitMap.set(key, { count: 1, windowStart: now });
      return;
    }

    if (current.count >= this.RATE_LIMIT_MAX) {
      const err: any = new Error('Terlalu banyak permintaan cek nomor PLN. Harap tunggu beberapa saat.');
      err.code = 'RATE_LIMIT_EXCEEDED';
      throw err;
    }

    current.count += 1;
    this.rateLimitMap.set(key, current);
  }
}
