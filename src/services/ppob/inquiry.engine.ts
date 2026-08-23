import {
  InquiryStatus,
  InquiryType,
  PPOBInquiryEntity,
  PPOBInquiryRequest,
  PPOBInquiryResult,
  PPOBProductType,
} from '../../types/ppob';
import { Environment } from '../../types/provider-gateway';
import { PPOBProductService } from './product.service';
import { PPOBAvailabilityService } from './availability.service';
import { PPOBPricingEngine } from './pricing.engine';
import { auditService } from '../audit/audit.service';

/**
 * PPOB Inquiry Engine
 * Universal inquiry processor for Prepaid products (nominal & validity) and Postpaid products (bill breakdown, customer identity, admin fee)
 */
export class PPOBInquiryEngine {
  private static inquiries: Map<string, PPOBInquiryEntity> = new Map();
  private static DEFAULT_TTL_MINUTES = 10;

  /**
   * Performs an inquiry against a product SKU and customer identifier
   */
  public static async executeInquiry(request: PPOBInquiryRequest): Promise<PPOBInquiryResult> {
    const environment = request.environment || Environment.SANDBOX;

    // 1. Product Validation
    const product = PPOBProductService.getProductBySku(request.productSku);
    if (!product) {
      throw new Error(`Produk dengan SKU '${request.productSku}' tidak ditemukan.`);
    }

    // 2. Dynamic Input Validation based on product.input_schema
    if (!request.customerNumber || request.customerNumber.trim() === '') {
      throw new Error(`Nomor tujuan / ID Pelanggan wajib diisi.`);
    }

    // Check regex if configured
    const primaryField = product.input_schema.fields[0];
    if (primaryField?.regex) {
      const reg = new RegExp(primaryField.regex);
      if (!reg.test(request.customerNumber.trim())) {
        throw new Error(
          primaryField.helperText ||
            `Format ${primaryField.label} tidak valid. Harap periksa kembali input Anda.`
        );
      }
    }

    // 3. Availability Check
    const availability = PPOBAvailabilityService.checkProductAvailability(product, environment);
    if (!availability.isAvailable) {
      throw new Error(
        `Produk '${product.name}' saat ini tidak dapat diproses: ${availability.details}`
      );
    }

    // 4. Determine Inquiry Type & Generate Normalized Bill
    const inqType =
      request.inquiryType ||
      (product.product_type === PPOBProductType.POSTPAID
        ? InquiryType.BILL_INQUIRY
        : InquiryType.PRODUCT_INQUIRY);

    const inquiryId = `INQ-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.DEFAULT_TTL_MINUTES * 60000).toISOString();

    let customerName = 'PELANGGAN SETIA SMARTPAY';
    let billAmount = product.denomination || 0;
    let dueDate: string | undefined;
    let period: string | undefined;
    let customFee = 0;

    // Simulated Postpaid Provider Normalization (e.g. PLN Pasca, PDAM, BPJS)
    if (product.product_type === PPOBProductType.POSTPAID) {
      // Deterministic mock bill simulation based on customer number
      const lastDigits = parseInt(request.customerNumber.slice(-4), 10) || 1234;
      const baseBill = (lastDigits % 450) * 1000 + 45000;
      billAmount = Math.max(35000, baseBill);
      customFee = 2500; // Standard Admin Fee for Postpaid
      customerName = this.generateSimulatedCustomerName(request.customerNumber, product.brand);
      
      const currentMonth = now.toLocaleString('id-ID', { month: 'long', year: 'numeric' });
      period = currentMonth.toUpperCase();
      dueDate = new Date(now.getFullYear(), now.getMonth(), 20).toISOString().split('T')[0];
    } else {
      // Prepaid standard
      customerName = `NO. HP / TUJUAN: ${request.customerNumber}`;
    }

    // 5. Calculate Pricing Breakdown & Snapshot
    const priceBreakdown = PPOBPricingEngine.calculatePrice({
      product,
      customFee,
      environment,
    });

    const priceSnapshot = PPOBPricingEngine.createPriceSnapshot(priceBreakdown);

    // 6. Record Inquiry Snapshot
    const inquiryRecord: PPOBInquiryEntity = {
      id: `inq_rec_${inquiryId}`,
      inquiry_id: inquiryId,
      product_id: product.id,
      customer_number: request.customerNumber,
      customer_name: customerName,
      bill_amount: billAmount,
      admin_fee: priceBreakdown.fee,
      total_amount: priceBreakdown.sellingPrice,
      due_date: dueDate,
      period,
      status: InquiryStatus.SUCCESS,
      request_hash: `hash_${request.productSku}_${request.customerNumber}`,
      request_data: { ...request },
      response_data_safe: {
        customerName,
        billAmount,
        adminFee: priceBreakdown.fee,
        totalAmount: priceBreakdown.sellingPrice,
      },
      expires_at: expiresAt,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    this.inquiries.set(inquiryId, inquiryRecord);

    auditService.recordEvent({
      action: 'PPOB_INQUIRY_CREATED',
      actorEmail: 'system@ppob.local',
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_INQUIRY',
      resourceId: inquiryId,
      metadata: {
        productSku: request.productSku,
        customerNumber: request.customerNumber,
        inquiryType: inqType,
        totalAmount: priceBreakdown.sellingPrice,
      },
    });

    return {
      success: true,
      inquiryId,
      productSku: product.sku,
      productName: product.name,
      customerName,
      customerNumber: request.customerNumber,
      billAmount,
      adminFee: priceBreakdown.fee,
      discount: priceBreakdown.discount,
      totalAmount: priceBreakdown.sellingPrice,
      dueDate,
      period,
      status: InquiryStatus.SUCCESS,
      expiresAt,
      isExpired: false,
      priceSnapshot,
      metadata: {
        productType: product.product_type,
        brand: product.brand,
        operator: product.operator,
      },
    };
  }

  /**
   * Retrieves and validates an existing inquiry
   */
  public static getInquiry(inquiryId: string): PPOBInquiryEntity | null {
    const record = this.inquiries.get(inquiryId);
    if (!record) return null;

    // Check expiration
    if (new Date(record.expires_at).getTime() < Date.now()) {
      record.status = InquiryStatus.EXPIRED;
    }
    return record;
  }

  public static getInquiries(): PPOBInquiryEntity[] {
    return Array.from(this.inquiries.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  private static generateSimulatedCustomerName(custNo: string, brand: string): string {
    const names = [
      'BAPAK HENDRA SETIAWAN',
      'IBU SITI NURHALIZA',
      'BAPAK AHMAD FAUZI',
      'IBU RATNA SARI DEWI',
      'BAPAK BUDI PRASETYO',
      'IBU DEWI ANGGRAENI',
    ];
    const index = (parseInt(custNo.slice(-2), 10) || 0) % names.length;
    return `${names[index]} (${brand})`;
  }
}
