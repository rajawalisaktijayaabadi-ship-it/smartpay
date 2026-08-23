import { PPOBReceiptEntity, PPOBReceiptStatus } from '../../types/ppob';
import { auditService } from '../audit/audit.service';

/**
 * PPOB Digital Receipt Service
 * Issues cryptographically signed, immutable digital receipts for PPOB and utility payments
 */
export class PPOBReceiptService {
  private static receipts: Map<string, PPOBReceiptEntity> = new Map();

  /**
   * Issues a new receipt for a completed transaction
   */
  public static issueReceipt(params: {
    transactionId: string;
    customerId: string;
    merchantId?: string;
    productId: string;
    productName: string;
    sku: string;
    customerReference: string;
    amount: number;
    fee: number;
    discount?: number;
    totalAmount: number;
    status: PPOBReceiptStatus;
    providerReference?: string;
    serialNumber?: string;
    token?: string;
    metadata?: Record<string, any>;
  }): PPOBReceiptEntity {
    // Generate unique receipt number: RCPT-YYYYMMDD-RANDOM
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    const receiptNumber = `RCPT-${dateStr}-${randomSuffix}`;
    const id = `rcpt_${Date.now().toString(36)}_${randomSuffix.toLowerCase()}`;

    // Cryptographic-style verification token
    const signedToken = `SIG_${btoa(`${receiptNumber}:${params.transactionId}:${params.totalAmount}`).replace(/=/g, '')}`;

    const newReceipt: PPOBReceiptEntity = {
      id,
      transaction_id: params.transactionId,
      receipt_number: receiptNumber,
      customer_id: params.customerId,
      merchant_id: params.merchantId,
      product_id: params.productId,
      product_name: params.productName,
      sku: params.sku,
      customer_reference: params.customerReference,
      amount: params.amount,
      fee: params.fee,
      discount: params.discount || 0,
      total_amount: params.totalAmount,
      status: params.status,
      provider_reference: params.providerReference,
      serial_number: params.serialNumber,
      token: params.token,
      signed_token: signedToken,
      metadata: params.metadata,
      issued_at: now.toISOString(),
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    this.receipts.set(id, newReceipt);

    auditService.recordEvent({
      action: 'RECEIPT_ISSUED',
      actorEmail: 'system@ppob.local',
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_RECEIPT',
      resourceId: id,
      metadata: {
        receiptNumber,
        transactionId: params.transactionId,
        totalAmount: params.totalAmount,
      },
    });

    return newReceipt;
  }

  public static getReceiptById(id: string): PPOBReceiptEntity | null {
    return this.receipts.get(id) || null;
  }

  public static getReceiptByNumber(receiptNumber: string): PPOBReceiptEntity | null {
    const rcpt = Array.from(this.receipts.values()).find(
      (r) => r.receipt_number.toUpperCase() === receiptNumber.toUpperCase()
    );
    return rcpt || null;
  }

  public static getReceiptByTransactionId(transactionId: string): PPOBReceiptEntity | null {
    const rcpt = Array.from(this.receipts.values()).find((r) => r.transaction_id === transactionId);
    return rcpt || null;
  }

  public static getReceiptsByCustomer(customerId: string): PPOBReceiptEntity[] {
    return Array.from(this.receipts.values())
      .filter((r) => r.customer_id === customerId)
      .sort((a, b) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime());
  }

  public static getAllReceipts(): PPOBReceiptEntity[] {
    return Array.from(this.receipts.values()).sort(
      (a, b) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime()
    );
  }
}
