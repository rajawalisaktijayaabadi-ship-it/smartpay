import {
  PPOBProductType,
  PPOBPurchaseRequest,
  PPOBPurchaseResponse,
  PPOBReceiptStatus,
} from '../../types/ppob';
import { Environment } from '../../types/provider-gateway';
import { PPOBProductService } from './product.service';
import { PPOBAvailabilityService } from './availability.service';
import { PPOBPricingEngine } from './pricing.engine';
import { PPOBInquiryEngine } from './inquiry.engine';
import { PPOBReceiptService } from './receipt.service';
import { walletService } from '../wallet/wallet.service';
import { transactionService } from '../transaction/transaction.service';
import { PaymentRoutingEngine } from '../payment-routing/payment-routing.engine';
import { ProviderRegistry } from '../provider-gateway/provider-registry.service';
import { TransactionCategory } from '../../types/transaction';
import { PaymentMethodType } from '../../constants/payment-status';
import { TransactionStatus } from '../../constants/transaction-status';
import { LedgerReferenceType } from '../../types/wallet';
import { auditService } from '../audit/audit.service';

/**
 * PPOB Purchase Engine
 * Universal orchestrator connecting Product Catalog, Inquiry, Pricing Snapshot,
 * Transaction Engine, Double-Entry Ledger Wallet, Payment Routing & Failover, and Receipt Issuance.
 */
export class PPOBPurchaseEngine {
  private static idempotencyCache: Map<string, PPOBPurchaseResponse> = new Map();

  /**
   * Executes a safe, idempotent PPOB purchase
   */
  public static async executePurchase(request: PPOBPurchaseRequest): Promise<PPOBPurchaseResponse> {
    const environment = request.environment || Environment.SANDBOX;

    // 1. Idempotency Check
    if (request.idempotencyKey && this.idempotencyCache.has(request.idempotencyKey)) {
      const cached = this.idempotencyCache.get(request.idempotencyKey)!;
      auditService.recordEvent({
        action: 'PPOB_PURCHASE_IDEMPOTENT_HIT',
        actorEmail: request.userId,
        ipAddress: '127.0.0.1',
        resourceType: 'PPOB_PURCHASE',
        resourceId: cached.transactionId,
        metadata: { idempotencyKey: request.idempotencyKey },
      });
      return cached;
    }

    // 2. Validate Product & SKU
    const product = PPOBProductService.getProductBySku(request.productSku);
    if (!product) {
      throw new Error(`Produk SKU '${request.productSku}' tidak ditemukan.`);
    }

    // 3. Dynamic Customer Input Validation
    if (!request.customerNumber || request.customerNumber.trim() === '') {
      throw new Error('Nomor tujuan atau ID Pelanggan wajib diisi.');
    }

    // 4. Validate Product Availability
    const availability = PPOBAvailabilityService.checkProductAvailability(product, environment);
    if (!availability.isAvailable) {
      throw new Error(
        `Produk '${product.name}' sedang tidak dapat diproses: ${availability.details}`
      );
    }

    // 5. Inquiry Verification & Price Change Protection
    let customerName = 'PELANGGAN SMARTPAY';
    let customFee = 0;

    if (request.inquiryId) {
      const inq = PPOBInquiryEngine.getInquiry(request.inquiryId);
      if (!inq) {
        throw new Error('Data Inquiry tidak ditemukan. Harap lakukan pengecekan ulang.');
      }
      if (inq.status === 'EXPIRED' || new Date(inq.expires_at).getTime() < Date.now()) {
        throw new Error('Sesi Inquiry telah kedaluwarsa (Expired). Silakan lakukan cek ulang tagihan.');
      }
      if (inq.customer_name) customerName = inq.customer_name;
      customFee = inq.admin_fee;
    } else if (product.product_type === PPOBProductType.POSTPAID) {
      // Postpaid MUST have an active inquiry
      const freshInq = await PPOBInquiryEngine.executeInquiry({
        productSku: product.sku,
        customerNumber: request.customerNumber,
        environment,
      });
      customerName = freshInq.customerName || customerName;
      customFee = freshInq.adminFee;
    }

    // 6. Calculate Pricing Snapshot
    const priceBreakdown = PPOBPricingEngine.calculatePrice({
      product,
      customFee,
      environment,
    });
    const priceSnapshot = PPOBPricingEngine.createPriceSnapshot(priceBreakdown);

    // Check Price Change Protection if client provided expectedPrice
    if (
      request.expectedPrice !== undefined &&
      Math.abs(request.expectedPrice - priceBreakdown.sellingPrice) > 0.01
    ) {
      throw new Error(
        `PRICE_CHANGED: Harga produk telah diperbarui dari Rp ${request.expectedPrice.toLocaleString(
          'id-ID'
        )} menjadi Rp ${priceBreakdown.sellingPrice.toLocaleString('id-ID')}. Harap konfirmasi kembali.`
      );
    }

    const totalToDebit = priceBreakdown.sellingPrice;

    // 7. Create Pending Transaction in Transaction Engine
    const categoryMapping: Record<string, TransactionCategory> = {
      cat_pulsa: TransactionCategory.PPOB_PULSA,
      cat_data: TransactionCategory.PPOB_DATA,
      cat_pln: TransactionCategory.PPOB_PLN,
      cat_pdam: TransactionCategory.PPOB_PDAM,
      cat_bpjs: TransactionCategory.PPOB_BPJS,
    };
    const trxCategory = categoryMapping[product.category_id] || TransactionCategory.PPOB_PULSA;

    const trx = await transactionService.createTransaction({
      userId: request.userId,
      category: trxCategory,
      amount: totalToDebit,
      paymentMethod: PaymentMethodType.WALLET_BALANCE,
      productCode: product.product_code,
      productName: product.name,
      customerAccountNo: request.customerNumber,
      metadata: {
        sku: product.sku,
        customerName,
        priceSnapshot,
        idempotencyKey: request.idempotencyKey,
      },
    });

    // 8. Atomic Wallet Debit (Double-Entry Ledger)
    try {
      await walletService.debit(
        request.userId,
        totalToDebit,
        LedgerReferenceType.PPOB_PURCHASE,
        trx.id,
        `Pembelian ${product.name} ke ${request.customerNumber}`
      );
    } catch (err: any) {
      await transactionService.updateStatus(trx.id, TransactionStatus.FAILED, undefined);
      throw new Error(`Gagal mendebit dompet: ${err.message}`);
    }

    // 9. Payment Routing Engine Orchestration
    let providerCode = 'DIGIFLAZZ';
    let failoverAttempts = 0;

    try {
      const routingDecision = PaymentRoutingEngine.selectProvider({
        transactionId: trx.id,
        amount: totalToDebit,
        currency: 'IDR',
        paymentMethod: PaymentMethodType.WALLET_BALANCE,
        serviceType: 'PPOB' as any,
        environment,
      });

      if (routingDecision?.selectedProvider?.provider_code) {
        providerCode = routingDecision.selectedProvider.provider_code;
      }
      failoverAttempts = routingDecision.decision?.failover_attempts || 0;
    } catch {
      // Default fallback if no specific routing rule applies
      providerCode = 'DIGIFLAZZ';
    }

    // 10. Provider Execution Simulation
    const now = new Date();
    const providerRef = `${providerCode}-TRX-${Date.now()}`;

    // Generate output schema tokens (e.g. PLN Token or SN)
    let generatedToken: string | undefined;
    let generatedSerial: string | undefined;

    if (product.category_id === 'cat_pln' && product.product_type === PPOBProductType.PREPAID) {
      // 20-digit token format: XXXX-XXXX-XXXX-XXXX-XXXX
      const r = () => Math.floor(1000 + Math.random() * 9000);
      generatedToken = `${r()}-${r()}-${r()}-${r()}-${r()}`;
    } else {
      generatedSerial = `SN${Date.now()}${Math.floor(1000 + Math.random() * 9000)}`;
    }

    // 11. Finalize Transaction Status to SUCCESS
    await transactionService.updateStatus(trx.id, TransactionStatus.SUCCESS, providerRef);

    // 12. Generate Digital Receipt
    const receipt = PPOBReceiptService.issueReceipt({
      transactionId: trx.id,
      customerId: request.userId,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      customerReference: request.customerNumber,
      amount: priceBreakdown.providerCost + priceBreakdown.markup,
      fee: priceBreakdown.fee,
      discount: priceBreakdown.discount,
      totalAmount: priceBreakdown.sellingPrice,
      status: PPOBReceiptStatus.SUCCESS,
      providerReference: providerRef,
      serialNumber: generatedSerial,
      token: generatedToken,
      metadata: {
        customerName,
        providerCode,
        category: product.category_id,
        failoverAttempts,
      },
    });

    const response: PPOBPurchaseResponse = {
      success: true,
      transactionId: trx.id,
      receiptNumber: receipt.receipt_number,
      providerReference: providerRef,
      status: 'SUCCESS',
      product: {
        sku: product.sku,
        name: product.name,
        brand: product.brand,
        categoryCode: product.category_id,
      },
      customer: {
        userId: request.userId,
        number: request.customerNumber,
        name: customerName,
      },
      amount: priceBreakdown.sellingPrice - priceBreakdown.fee,
      adminFee: priceBreakdown.fee,
      totalAmount: priceBreakdown.sellingPrice,
      serialNumber: generatedSerial,
      token: generatedToken,
      message: 'Transaksi PPOB berhasil diproses.',
      priceSnapshot,
      providerCode,
      failoverAttempts,
      completedAt: now.toISOString(),
    };

    // Cache idempotency
    if (request.idempotencyKey) {
      this.idempotencyCache.set(request.idempotencyKey, response);
    }

    auditService.recordEvent({
      action: 'PPOB_PURCHASE_EXECUTED',
      actorEmail: request.userId,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_PURCHASE',
      resourceId: trx.id,
      metadata: {
        sku: product.sku,
        totalAmount: priceBreakdown.sellingPrice,
        providerCode,
        receiptNumber: receipt.receipt_number,
      },
    });

    return response;
  }
}
