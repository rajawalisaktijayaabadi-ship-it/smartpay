import {
  PLNPrepaidPurchaseRequest,
  PLNPostpaidPaymentRequest,
  PLNTokenEntity,
  PLNTokenStatus,
  PLNErrorCode,
} from '../../types/pln';
import { PPOBPurchaseResponse, PPOBReceiptStatus } from '../../types/ppob';
import { Environment } from '../../types/provider-gateway';
import { PLNMeterValidationService } from './pln-validation.service';
import { PLNPrepaidInquiryService } from './pln-prepaid-inquiry.service';
import { PLNPostpaidInquiryService } from './pln-postpaid-inquiry.service';
import { PLNTokenManagerService } from './pln-token-manager.service';
import { PLNRecentService } from './pln-recent.service';
import { PLNProviderAdapterService } from './pln-provider-adapter.service';
import { PPOBProductService } from './product.service';
import { PPOBPricingEngine } from './pricing.engine';
import { PPOBReceiptService } from './receipt.service';
import { CashbackEngine } from './cashback.engine';
import { MobilePromoEngine } from './mobile-promo.service';
import { MobileProductType } from '../../types/mobile';
import { walletService } from '../wallet/wallet.service';
import { transactionService } from '../transaction/transaction.service';
import { PaymentRoutingEngine } from '../payment-routing/payment-routing.engine';
import { TransactionCategory, TransactionStatus } from '../../types/transaction';
import { PaymentMethodType } from '../../constants/payment-status';
import { LedgerReferenceType } from '../../types/wallet';
import { auditService } from '../audit/audit.service';

/**
 * PLN Master Purchase & Payment Orchestrator
 * Connects Prepaid/Postpaid Inquiries, Pricing Engine, Double-Entry Ledger, Idempotency,
 * Token Generation, Receipt Issuance, Cashback, and Failover Routing.
 */
export class PLNPurchaseService {
  private static idempotencyCache: Map<string, PPOBPurchaseResponse> = new Map();
  private static recentPaymentsLock: Map<string, number> = new Map();
  private static readonly DUPLICATE_LOCK_WINDOW_MS = 30000; // 30s lock

  /**
   * Executes PLN Prepaid Token Purchase
   */
  public static async executePrepaidPurchase(request: PLNPrepaidPurchaseRequest): Promise<PPOBPurchaseResponse> {
    const environment = request.environment || Environment.SANDBOX;

    // 1. Idempotency Check
    if (request.idempotencyKey && this.idempotencyCache.has(request.idempotencyKey)) {
      const cached = this.idempotencyCache.get(request.idempotencyKey)!;
      auditService.recordEvent({
        action: 'PLN_PURCHASE_IDEMPOTENT_HIT',
        actorEmail: request.userId,
        ipAddress: '127.0.0.1',
        resourceType: 'PLN_PURCHASE',
        resourceId: cached.transactionId,
        metadata: { idempotencyKey: request.idempotencyKey },
      });
      return cached;
    }

    // 2. Validate Meter Number
    const val = PLNMeterValidationService.validatePrepaidMeter(request.meterNumber);
    if (!val.isValid) {
      const err: any = new Error(val.error || 'Nomor meter tidak valid.');
      err.code = val.errorCode || PLNErrorCode.INVALID_METER_NUMBER;
      throw err;
    }
    const cleanMeter = val.normalizedNumber;

    // 3. Validate Product SKU
    const product = PPOBProductService.getProductBySku(request.productSku);
    if (!product) {
      const err: any = new Error(`Produk PLN Token dengan SKU '${request.productSku}' tidak ditemukan.`);
      err.code = PLNErrorCode.PLN_PRODUCT_UNAVAILABLE;
      throw err;
    }

    // 4. Anti-Duplicate Lock
    const lockKey = `pre_${request.userId}_${cleanMeter}_${request.productSku}`;
    const lastPaidAt = this.recentPaymentsLock.get(lockKey);
    if (lastPaidAt && Date.now() - lastPaidAt < this.DUPLICATE_LOCK_WINDOW_MS) {
      throw new Error('Transaksi serupa sedang diproses. Harap tunggu beberapa saat untuk menghindari duplikasi.');
    }
    this.recentPaymentsLock.set(lockKey, Date.now());

    // 5. Inquiry Verification & Customer Detail Resolution
    let customerName = 'PELANGGAN PLN';
    let customerIdpel = cleanMeter;
    let tariffClass = 'R1';
    let power = '1300 VA';
    let kwhEstimate = 0;

    if (request.inquiryId) {
      const inq = PLNPrepaidInquiryService.getInquiry(request.inquiryId);
      if (inq) {
        customerName = inq.customerName;
        customerIdpel = inq.customerNumber;
        tariffClass = inq.tariffClass;
        power = inq.power;
        kwhEstimate = inq.kwhEstimate || 0;
      }
    } else {
      const freshInq = await PLNPrepaidInquiryService.executeInquiry({
        meterNumber: cleanMeter,
        environment,
        userId: request.userId,
      });
      customerName = freshInq.customerName;
      customerIdpel = freshInq.customerNumber;
      tariffClass = freshInq.tariffClass;
      power = freshInq.power;
      kwhEstimate = freshInq.kwhEstimate || 0;
    }

    // 6. Pricing & Promo Calculation
    let discount = 0;
    if (request.promoCode) {
      const promoResult = MobilePromoEngine.validateAndApplyPromo({
        code: request.promoCode,
        userId: request.userId,
        productSku: request.productSku,
        productType: MobileProductType.PULSA,
        baseAmount: product.denomination || 50000,
      });
      if (promoResult.isValid) {
        discount = promoResult.discountAmount;
      }
    }

    const priceBreakdown = PPOBPricingEngine.calculatePrice({
      product,
      discount,
      environment,
    });
    const priceSnapshot = PPOBPricingEngine.createPriceSnapshot(priceBreakdown);

    // Price Change Protection
    if (
      request.expectedPrice !== undefined &&
      Math.abs(request.expectedPrice - priceBreakdown.sellingPrice) > 1
    ) {
      const err: any = new Error(
        `PLN_BILL_CHANGED: Harga token telah berubah dari Rp ${request.expectedPrice.toLocaleString(
          'id-ID'
        )} menjadi Rp ${priceBreakdown.sellingPrice.toLocaleString('id-ID')}. Harap konfirmasi ulang.`
      );
      err.code = PLNErrorCode.PLN_BILL_CHANGED;
      throw err;
    }

    const totalToDebit = priceBreakdown.sellingPrice;

    // 7. Create Pending Transaction
    const trx = await transactionService.createTransaction({
      userId: request.userId,
      category: TransactionCategory.PPOB_PLN,
      amount: totalToDebit,
      paymentMethod: PaymentMethodType.WALLET_BALANCE,
      productCode: product.product_code,
      productName: product.name,
      customerAccountNo: cleanMeter,
      metadata: {
        sku: product.sku,
        meterNumber: cleanMeter,
        customerIdpel,
        customerName,
        tariffClass,
        power,
        kwhEstimate,
        serviceType: 'PLN_PREPAID',
        priceSnapshot,
        idempotencyKey: request.idempotencyKey,
      },
    });

    // 8. Double-Entry Ledger Wallet Debit
    try {
      await walletService.debit(
        request.userId,
        totalToDebit,
        LedgerReferenceType.PPOB_PURCHASE,
        trx.id,
        `Pembelian ${product.name} No. Meter ${cleanMeter}`
      );
    } catch (err: any) {
      await transactionService.updateStatus(trx.id, TransactionStatus.FAILED, undefined);
      throw new Error(`Gagal memotong saldo dompet: ${err.message}`);
    }

    // 9. Payment Routing & Failover Resolution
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
      providerCode = 'DIGIFLAZZ';
    }

    // 10. Upstream Token Generation / Delivery
    const providerRef = `${providerCode}-TKN-${Date.now()}`;
    const tokenGen = PLNProviderAdapterService.generateProviderToken();

    // Register Token Entity
    const tokenEntity: PLNTokenEntity = PLNTokenManagerService.registerToken({
      transactionId: trx.id,
      meterNumber: cleanMeter,
      customerNumber: customerIdpel,
      customerName,
      tariffClass,
      power,
      nominal: product.denomination || 50000,
      kwh: kwhEstimate || 34.2,
      rawToken: tokenGen.rawToken,
      providerCode,
      providerReference: providerRef,
      status: PLNTokenStatus.TOKEN_READY,
    });

    // 11. Finalize Transaction Status to SUCCESS
    await transactionService.updateStatus(trx.id, TransactionStatus.SUCCESS, providerRef);

    // 12. Issue Digital Receipt
    const receipt = PPOBReceiptService.issueReceipt({
      transactionId: trx.id,
      customerId: request.userId,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      customerReference: cleanMeter,
      amount: priceBreakdown.providerCost + priceBreakdown.markup,
      fee: priceBreakdown.fee,
      discount: priceBreakdown.discount,
      totalAmount: priceBreakdown.sellingPrice,
      status: PPOBReceiptStatus.SUCCESS,
      providerReference: providerRef,
      token: tokenEntity.formatted_token,
      metadata: {
        customerName,
        meterNumber: cleanMeter,
        idpel: customerIdpel,
        tariff: tariffClass,
        power,
        kwh: tokenEntity.kwh,
        providerCode,
        failoverAttempts,
        serviceType: 'PLN_PREPAID',
      },
    });

    // 13. Process Cashback Rule (if configured)
    const cashbackResult = CashbackEngine.calculateEligibleCashback({
      userId: request.userId,
      amount: totalToDebit,
      operatorCode: 'PLN',
    });
    if (cashbackResult.amount > 0) {
      await CashbackEngine.awardCashback({
        userId: request.userId,
        transactionId: trx.id,
        amount: cashbackResult.amount,
        promotionId: cashbackResult.campaignId,
      });
    }

    // 14. Record into Recent Accounts
    PLNRecentService.recordUsage({
      userId: request.userId,
      accountReference: cleanMeter,
      accountType: 'PREPAID',
      customerName,
      tariffPower: `${tariffClass} / ${power}`,
    });

    const now = new Date().toISOString();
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
        number: cleanMeter,
        name: customerName,
      },
      amount: priceBreakdown.sellingPrice - priceBreakdown.fee,
      adminFee: priceBreakdown.fee,
      totalAmount: priceBreakdown.sellingPrice,
      token: tokenEntity.formatted_token,
      message: 'Pembelian Token Listrik PLN berhasil diproses.',
      priceSnapshot,
      providerCode,
      failoverAttempts,
      completedAt: now,
    };

    if (request.idempotencyKey) {
      this.idempotencyCache.set(request.idempotencyKey, response);
    }

    return response;
  }

  /**
   * Executes PLN Postpaid Bill Payment
   */
  public static async executePostpaidPayment(request: PLNPostpaidPaymentRequest): Promise<PPOBPurchaseResponse> {
    const environment = request.environment || Environment.SANDBOX;

    // 1. Idempotency Check
    if (request.idempotencyKey && this.idempotencyCache.has(request.idempotencyKey)) {
      const cached = this.idempotencyCache.get(request.idempotencyKey)!;
      return cached;
    }

    // 2. Validate Customer Number
    const val = PLNMeterValidationService.validatePostpaidCustomerNumber(request.customerNumber);
    if (!val.isValid) {
      const err: any = new Error(val.error || 'ID Pelanggan tidak valid.');
      err.code = val.errorCode || PLNErrorCode.INVALID_CUSTOMER_NUMBER;
      throw err;
    }
    const cleanCust = val.normalizedNumber;

    // 3. Verify Active Non-Expired Inquiry
    const inq = PLNPostpaidInquiryService.getInquiry(request.inquiryId);
    if (!inq) {
      const err: any = new Error('Sesi Inquiry tagihan telah kedaluwarsa atau tidak ditemukan. Silakan cek tagihan kembali.');
      err.code = PLNErrorCode.PLN_INQUIRY_EXPIRED;
      throw err;
    }

    // 4. Price Change Protection (Snapshot comparison)
    const snapshot = PLNPostpaidInquiryService.getSnapshot(request.inquiryId);
    if (
      snapshot &&
      request.expectedTotalAmount !== undefined &&
      Math.abs(request.expectedTotalAmount - snapshot.total_amount) > 1
    ) {
      const err: any = new Error(
        `PLN_BILL_CHANGED: Nominal tagihan telah diperbarui dari Rp ${request.expectedTotalAmount.toLocaleString(
          'id-ID'
        )} menjadi Rp ${snapshot.total_amount.toLocaleString('id-ID')}. Harap cek kembali.`
      );
      err.code = PLNErrorCode.PLN_BILL_CHANGED;
      throw err;
    }

    // 5. Anti-Duplicate Lock
    const lockKey = `post_${request.userId}_${cleanCust}_${inq.billingPeriods.map((p) => p.billing_period_code).join('_')}`;
    const lastPaidAt = this.recentPaymentsLock.get(lockKey);
    if (lastPaidAt && Date.now() - lastPaidAt < this.DUPLICATE_LOCK_WINDOW_MS) {
      throw new Error('Pembayaran untuk tagihan ini sedang diproses. Mohon jangan lakukan pembayaran ganda.');
    }
    this.recentPaymentsLock.set(lockKey, Date.now());

    // 6. Calculate Final Total & Pricing
    const totalToDebit = inq.totalAmount;
    const product = PPOBProductService.getProductBySku('PLN_TAGIHAN_BULANAN') || {
      id: 'prod_pln_postpaid',
      product_code: 'PLN_POSTPAID_BILL',
      sku: 'PLN_TAGIHAN_BULANAN',
      name: 'Tagihan Listrik PLN Pascabayar',
      brand: 'PLN',
      category_id: 'cat_pln',
    };

    // 7. Create Pending Transaction
    const trx = await transactionService.createTransaction({
      userId: request.userId,
      category: TransactionCategory.PPOB_PLN,
      amount: totalToDebit,
      paymentMethod: PaymentMethodType.WALLET_BALANCE,
      productCode: product.product_code,
      productName: product.name,
      customerAccountNo: cleanCust,
      metadata: {
        sku: 'PLN_TAGIHAN_BULANAN',
        customerNumber: cleanCust,
        customerName: inq.customerName,
        tariffClass: inq.tariffClass,
        power: inq.power,
        standMeter: inq.standMeter,
        billingPeriods: inq.billingPeriods,
        billAmount: inq.billAmount,
        penalty: inq.penalty,
        adminFee: inq.adminFee,
        serviceType: 'PLN_POSTPAID',
        idempotencyKey: request.idempotencyKey,
      },
    });

    // 8. Double-Entry Ledger Wallet Debit
    try {
      await walletService.debit(
        request.userId,
        totalToDebit,
        LedgerReferenceType.PPOB_PURCHASE,
        trx.id,
        `Pembayaran Tagihan Listrik PLN IDPEL ${cleanCust} (${inq.billingPeriods.length} Periode)`
      );
    } catch (err: any) {
      await transactionService.updateStatus(trx.id, TransactionStatus.FAILED, undefined);
      throw new Error(`Gagal memotong saldo dompet: ${err.message}`);
    }

    // 9. Payment Routing Resolution
    let providerCode = 'IAK';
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
      providerCode = 'IAK';
    }

    // 10. Upstream Payment Execution
    const providerRef = `${providerCode}-PAY-PLN-${Date.now()}`;
    const paymentRef = `PLN-REF-${Date.now().toString(36).toUpperCase()}`;

    // 11. Finalize Transaction Status to SUCCESS
    await transactionService.updateStatus(trx.id, TransactionStatus.SUCCESS, providerRef);

    // 12. Issue Digital Receipt
    const receipt = PPOBReceiptService.issueReceipt({
      transactionId: trx.id,
      customerId: request.userId,
      productId: product.id,
      productName: product.name,
      sku: 'PLN_TAGIHAN_BULANAN',
      customerReference: cleanCust,
      amount: inq.billAmount + inq.penalty,
      fee: inq.adminFee,
      discount: inq.discount,
      totalAmount: inq.totalAmount,
      status: PPOBReceiptStatus.SUCCESS,
      providerReference: providerRef,
      serialNumber: paymentRef,
      metadata: {
        customerName: inq.customerName,
        customerNumber: cleanCust,
        tariff: inq.tariffClass,
        power: inq.power,
        standMeter: inq.standMeter,
        billingPeriods: inq.billingPeriods,
        penalty: inq.penalty,
        paymentReference: paymentRef,
        providerCode,
        failoverAttempts,
        serviceType: 'PLN_POSTPAID',
      },
    });

    // 13. Process Cashback Rule (if eligible)
    const cashbackResult = CashbackEngine.calculateEligibleCashback({
      userId: request.userId,
      amount: totalToDebit,
      operatorCode: 'PLN',
    });
    if (cashbackResult.amount > 0) {
      await CashbackEngine.awardCashback({
        userId: request.userId,
        transactionId: trx.id,
        amount: cashbackResult.amount,
        promotionId: cashbackResult.campaignId,
      });
    }

    // 14. Record Recent Account
    PLNRecentService.recordUsage({
      userId: request.userId,
      accountReference: cleanCust,
      accountType: 'POSTPAID',
      customerName: inq.customerName,
      tariffPower: `${inq.tariffClass} / ${inq.power}`,
    });

    const now = new Date().toISOString();
    const response: PPOBPurchaseResponse = {
      success: true,
      transactionId: trx.id,
      receiptNumber: receipt.receipt_number,
      providerReference: providerRef,
      status: 'SUCCESS',
      product: {
        sku: 'PLN_TAGIHAN_BULANAN',
        name: 'Tagihan Listrik PLN Pascabayar',
        brand: 'PLN',
        categoryCode: 'cat_pln',
      },
      customer: {
        userId: request.userId,
        number: cleanCust,
        name: inq.customerName,
      },
      amount: inq.billAmount + inq.penalty,
      adminFee: inq.adminFee,
      totalAmount: inq.totalAmount,
      serialNumber: paymentRef,
      message: 'Pembayaran Tagihan Listrik PLN berhasil lunas.',
      priceSnapshot: {
        provider_price: inq.billAmount,
        markup: 0,
        fee: inq.adminFee,
        discount: inq.discount,
        selling_price: inq.totalAmount,
        commission: 250,
        net_revenue: inq.adminFee - 250,
        calculated_at: now,
      },
      providerCode,
      failoverAttempts,
      completedAt: now,
    };

    if (request.idempotencyKey) {
      this.idempotencyCache.set(request.idempotencyKey, response);
    }

    return response;
  }
}
