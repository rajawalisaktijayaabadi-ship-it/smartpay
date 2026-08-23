import {
  PLNPostpaidInquiryRequest,
  PLNPostpaidInquiryResponse,
  PLNBillSnapshot,
  PLNErrorCode,
} from '../../types/pln';
import { Environment } from '../../types/provider-gateway';
import { PLNMeterValidationService } from './pln-validation.service';
import { PLNProviderAdapterService } from './pln-provider-adapter.service';
import { PaymentRoutingEngine } from '../payment-routing/payment-routing.engine';
import { PaymentMethodType } from '../../constants/payment-status';
import { auditService } from '../audit/audit.service';

/**
 * PLN Postpaid Inquiry Service
 * Handles multi-period bill checks, stand meter readings, penalty calculations, snapshot creation, and routing.
 */
export class PLNPostpaidInquiryService {
  private static inquiries: Map<string, PLNPostpaidInquiryResponse> = new Map();
  private static snapshots: Map<string, PLNBillSnapshot> = new Map();
  private static rateLimitMap: Map<string, { count: number; windowStart: number }> = new Map();
  private static readonly RATE_LIMIT_MAX = 20;
  private static readonly RATE_LIMIT_WINDOW_MS = 60000;

  /**
   * Executes PLN Postpaid Bill Inquiry
   */
  public static async executeInquiry(request: PLNPostpaidInquiryRequest): Promise<PLNPostpaidInquiryResponse> {
    const environment = request.environment || Environment.SANDBOX;
    const actor = request.userId || 'customer@smartpay.id';

    // 1. Rate Limiting Check
    this.enforceRateLimit(actor);

    // 2. ID Pelanggan Validation & Normalization
    const validation = PLNMeterValidationService.validatePostpaidCustomerNumber(request.customerNumber);
    if (!validation.isValid) {
      const err: any = new Error(validation.error || 'ID Pelanggan tidak valid.');
      err.code = validation.errorCode || PLNErrorCode.INVALID_CUSTOMER_NUMBER;
      throw err;
    }

    // 3. Provider Routing Resolution
    let providerCode = 'IAK';
    try {
      const routingDecision = PaymentRoutingEngine.selectProvider({
        transactionId: `INQ-POST-${Date.now()}`,
        amount: 150000,
        currency: 'IDR',
        paymentMethod: PaymentMethodType.WALLET_BALANCE,
        serviceType: 'PPOB' as any,
        environment,
      });

      if (routingDecision?.selectedProvider?.provider_code) {
        providerCode = routingDecision.selectedProvider.provider_code;
      }
    } catch {
      providerCode = 'IAK';
    }

    // 4. Provider Inquiry Execution
    let response: PLNPostpaidInquiryResponse;
    try {
      response = await PLNProviderAdapterService.executePostpaidInquiry(
        {
          ...request,
          customerNumber: validation.normalizedNumber,
        },
        providerCode
      );
    } catch (err: any) {
      auditService.recordEvent({
        action: 'PLN_INQUIRY_FAILED',
        actorEmail: actor,
        ipAddress: '127.0.0.1',
        resourceType: 'PLN_POSTPAID_INQUIRY',
        metadata: {
          customerNumber: validation.normalizedNumber,
          error: err.message,
          errorCode: err.code || PLNErrorCode.PLN_INQUIRY_FAILED,
        },
      });
      throw err;
    }

    // 5. Store Inquiry and Create Immutable Snapshot
    this.inquiries.set(response.inquiryId, response);

    const snapshot: PLNBillSnapshot = {
      inquiry_id: response.inquiryId,
      customer_number: response.customerNumber,
      customer_name: response.customerName,
      tariff_class: response.tariffClass,
      power: response.power,
      bill_amount: response.billAmount,
      penalty: response.penalty,
      other_fees: response.otherFees,
      admin_fee: response.adminFee,
      discount: response.discount,
      total_amount: response.totalAmount,
      billing_periods: [...response.billingPeriods],
      captured_at: new Date().toISOString(),
    };
    this.snapshots.set(response.inquiryId, snapshot);

    // 6. Audit Logging
    auditService.recordEvent({
      action: 'PLN_INQUIRY_CREATED',
      actorEmail: actor,
      ipAddress: '127.0.0.1',
      resourceType: 'PLN_POSTPAID_INQUIRY',
      resourceId: response.inquiryId,
      metadata: {
        customerNumber: validation.normalizedNumber,
        customerName: response.customerName,
        periodsCount: response.billingPeriods.length,
        totalAmount: response.totalAmount,
        providerCode,
      },
    });

    return response;
  }

  /**
   * Retrieves an inquiry by ID and verifies expiration
   */
  public static getInquiry(inquiryId: string): PLNPostpaidInquiryResponse | null {
    const inq = this.inquiries.get(inquiryId);
    if (!inq) return null;
    if (new Date(inq.expiresAt).getTime() < Date.now()) {
      return null;
    }
    return inq;
  }

  /**
   * Retrieves an immutable bill snapshot for price verification
   */
  public static getSnapshot(inquiryId: string): PLNBillSnapshot | null {
    return this.snapshots.get(inquiryId) || null;
  }

  /**
   * Sliding window rate limiter
   */
  private static enforceRateLimit(key: string): void {
    const now = Date.now();
    const current = this.rateLimitMap.get(key);

    if (!current || now - current.windowStart > this.RATE_LIMIT_WINDOW_MS) {
      this.rateLimitMap.set(key, { count: 1, windowStart: now });
      return;
    }

    if (current.count >= this.RATE_LIMIT_MAX) {
      const err: any = new Error('Terlalu banyak permintaan cek tagihan PLN. Harap tunggu beberapa saat.');
      err.code = 'RATE_LIMIT_EXCEEDED';
      throw err;
    }

    current.count += 1;
    this.rateLimitMap.set(key, current);
  }
}
