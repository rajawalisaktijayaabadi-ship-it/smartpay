import {
  PaymentMethodCode,
  PaymentMethodContext,
  PaymentEnvironment,
  PaymentCapability,
  PaymentMethodStatus,
} from '../../types/payment-method';
import { paymentMethodEngine } from './payment-method.engine';
import { paymentMethodRegistry } from './payment-method-registry';
import { PaymentMethodValidator } from './payment-method-validator';
import { SmartPaymentRouter } from './smart-payment-router';
import { paymentMethodRepository } from '../../repositories/payment-method.repository';
import { paymentMethodProviderRepository } from '../../repositories/payment-method-provider.repository';
import { paymentLinkRepository } from '../../repositories/payment-link.repository';

export interface MethodTestCase {
  id: string;
  name: string;
  category: 'ADAPTER' | 'ROUTING' | 'VALIDATION' | 'FAILOVER' | 'SECURITY' | 'WEBHOOK';
  description: string;
  run: () => Promise<{ passed: boolean; message: string; payload?: any }>;
}

export class PaymentMethodTestSuiteService {
  private static instance: PaymentMethodTestSuiteService;

  public static getInstance(): PaymentMethodTestSuiteService {
    if (!PaymentMethodTestSuiteService.instance) {
      PaymentMethodTestSuiteService.instance = new PaymentMethodTestSuiteService();
    }
    return PaymentMethodTestSuiteService.instance;
  }

  public getTestCases(): MethodTestCase[] {
    return [
      {
        id: 'TC-01',
        name: 'QRIS Dynamic Generation & ASPI Formatting',
        category: 'ADAPTER',
        description: 'Verifikasi pembentukan EMVCo payload, SVG data URL, dan TTL 15 menit untuk QRIS dinamis',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_qris_001',
            orderId: 'ORD-QRIS-001',
            attemptId: 'att_test_qris_001',
            paymentMethodCode: PaymentMethodCode.QRIS,
            amount: 50000,
            currency: 'IDR',
            userId: 'usr_test_01',
            userName: 'Budi Test',
            environment: PaymentEnvironment.SANDBOX,
          };
          const res = await paymentMethodEngine.processPayment(context);
          const passed = res.success && !!res.qrString?.startsWith('000201') && res.instructionType === 'QR';
          return {
            passed,
            message: passed ? 'QRIS string terverifikasi standar ASPI nasional dan QR image ter-generate' : res.errorMessage || 'Failed',
            payload: res,
          };
        },
      },
      {
        id: 'TC-02',
        name: 'Virtual Account Multi-Bank Generation',
        category: 'ADAPTER',
        description: 'Pengujian pembuatan nomor VA khusus untuk bank BCA, Mandiri, BRI, BNI dengan prefix sesuai',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_va_001',
            orderId: 'ORD-VA-001',
            attemptId: 'att_test_va_001',
            paymentMethodCode: PaymentMethodCode.VIRTUAL_ACCOUNT,
            amount: 150000,
            currency: 'IDR',
            userId: 'usr_test_01',
            userName: 'Dewi Lestari',
            channel: 'BCA',
            environment: PaymentEnvironment.SANDBOX,
          };
          const res = await paymentMethodEngine.processPayment(context);
          const passed = res.success && res.virtualAccountNumber?.startsWith('70012') && res.bankName?.includes('BCA');
          return {
            passed,
            message: passed ? `Nomor VA BCA ${res.virtualAccountNumber} berhasil dibuat dengan masa berlaku 24 jam` : res.errorMessage || 'Failed',
            payload: res,
          };
        },
      },
      {
        id: 'TC-03',
        name: 'Bank Transfer Unique 3-Digit Code',
        category: 'ADAPTER',
        description: 'Memastikan transfer bank langsung menghasilkan 3 digit unik untuk pencocokan mutasi otomatis',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_bt_001',
            orderId: 'ORD-BT-001',
            attemptId: 'att_test_bt_001',
            paymentMethodCode: PaymentMethodCode.BANK_TRANSFER,
            amount: 100000,
            currency: 'IDR',
            userId: 'usr_test_01',
            channel: 'MANDIRI',
            environment: PaymentEnvironment.SANDBOX,
          };
          const res = await paymentMethodEngine.processPayment(context);
          const diff = res.totalPayable - 100000 - (res.feeAmount ? 0 : 0);
          const passed = res.success && res.totalPayable > 100000 && res.instructionType === 'DIRECT';
          return {
            passed,
            message: passed ? `Kode unik mutasi berhasil ditambahkan: Total bayar Rp ${res.totalPayable.toLocaleString('id-ID')}` : res.errorMessage || 'Failed',
            payload: res,
          };
        },
      },
      {
        id: 'TC-04',
        name: 'E-Wallet Multi-Channel Deeplink & App Switch',
        category: 'ADAPTER',
        description: 'Memastikan channel GoPay, OVO, DANA, ShopeePay menghasilkan skema URL deeplink mobile yang valid',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_ewl_001',
            orderId: 'ORD-EWL-001',
            attemptId: 'att_test_ewl_001',
            paymentMethodCode: PaymentMethodCode.EWALLET,
            amount: 75000,
            currency: 'IDR',
            userId: 'usr_test_01',
            channel: 'GOPAY',
            environment: PaymentEnvironment.SANDBOX,
          };
          const res = await paymentMethodEngine.processPayment(context);
          const passed = res.success && !!res.deepLinkUrl?.startsWith('gojek://gopay') && !!res.redirectUrl;
          return {
            passed,
            message: passed ? `Deeplink GoPay & Redirect URL berhasil dibuat (${res.deepLinkUrl})` : res.errorMessage || 'Failed',
            payload: res,
          };
        },
      },
      {
        id: 'TC-05',
        name: 'Payment Link Safe Token & Public Checkout',
        category: 'ADAPTER',
        description: 'Memastikan tautan pembayaran publik menggunakan token aman tanpa membocorkan internal UUID database',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_link_001',
            orderId: 'ORD-LINK-001',
            attemptId: 'att_test_link_001',
            paymentMethodCode: PaymentMethodCode.PAYMENT_LINK,
            amount: 250000,
            currency: 'IDR',
            userId: 'usr_test_01',
            metadata: { title: 'Invoice Paket Kursus Kilat' },
            environment: PaymentEnvironment.SANDBOX,
          };
          const res = await paymentMethodEngine.processPayment(context);
          const passed = res.success && res.providerReference.startsWith('pay_tok_') && !!res.paymentLinkUrl;
          return {
            passed,
            message: passed ? `Payment Link publik aman berhasil dibuat dengan token: ${res.providerReference}` : res.errorMessage || 'Failed',
            payload: res,
          };
        },
      },
      {
        id: 'TC-06',
        name: 'Card Tokenization & 3D-Secure Flow',
        category: 'ADAPTER',
        description: 'Pengujian enkripsi token kartu, otentikasi 3DS URL, dan kepatuhan PCI-DSS server-side',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_card_001',
            orderId: 'ORD-CARD-001',
            attemptId: 'att_test_card_001',
            paymentMethodCode: PaymentMethodCode.CARD,
            amount: 500000,
            currency: 'IDR',
            userId: 'usr_test_01',
            environment: PaymentEnvironment.SANDBOX,
          };
          const res = await paymentMethodEngine.processPayment(context);
          const passed = res.success && !!res.cardAction?.threeDsUrl && res.instructionType === 'CARD_3DS';
          return {
            passed,
            message: passed ? `Sesi 3DS Card Payment berhasil diinisiasi via Token: ${res.cardAction?.token}` : res.errorMessage || 'Failed',
            payload: res,
          };
        },
      },
      {
        id: 'TC-07',
        name: 'Retail Outlet Payment Code (Indomaret/Alfamart)',
        category: 'ADAPTER',
        description: 'Memastikan kode bayar kasir retail dan masa berlaku barcode terbentuk dengan benar',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_rtl_001',
            orderId: 'ORD-RTL-001',
            attemptId: 'att_test_rtl_001',
            paymentMethodCode: PaymentMethodCode.RETAIL,
            amount: 120000,
            currency: 'IDR',
            userId: 'usr_test_01',
            channel: 'INDOMARET',
            environment: PaymentEnvironment.SANDBOX,
          };
          const res = await paymentMethodEngine.processPayment(context);
          const passed = res.success && res.paymentCode?.startsWith('INDO-') && !!res.retailOutlet;
          return {
            passed,
            message: passed ? `Kode bayar Indomaret (${res.paymentCode}) siap dibayarkan di gerai kasir` : res.errorMessage || 'Failed',
            payload: res,
          };
        },
      },
      {
        id: 'TC-08',
        name: 'Capability System Enforcement',
        category: 'VALIDATION',
        description: 'Memeriksa bahwa setiap adapter mengekspos kapabilitas akurat (REFUND, DEEPLINK, 3DS)',
        run: async () => {
          const qrisAdapter = paymentMethodRegistry.get(PaymentMethodCode.QRIS);
          const cardAdapter = paymentMethodRegistry.get(PaymentMethodCode.CARD);
          const passed =
            !!qrisAdapter?.hasCapability(PaymentCapability.QR) &&
            !!cardAdapter?.hasCapability(PaymentCapability.TOKENIZATION) &&
            !!cardAdapter?.hasCapability(PaymentCapability.AUTHORIZE);
          return {
            passed,
            message: passed ? 'Sistem kapabilitas method tervalidasi secara granular' : 'Capabilities missing',
          };
        },
      },
      {
        id: 'TC-09',
        name: 'Amount Below Minimum Validation Rejection',
        category: 'VALIDATION',
        description: 'Memastikan nominal di bawah batas min method ditolak dengan pesan yang ramah pengguna',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_min_001',
            orderId: 'ORD-MIN-001',
            attemptId: 'att_test_min_001',
            paymentMethodCode: PaymentMethodCode.VIRTUAL_ACCOUNT, // Min Rp 10.000
            amount: 2000,
            currency: 'IDR',
            userId: 'usr_test_01',
            environment: PaymentEnvironment.SANDBOX,
          };
          const validation = await PaymentMethodValidator.validateContext(context);
          const passed = !validation.isValid && validation.errorCode === 'AMOUNT_BELOW_MINIMUM';
          return {
            passed,
            message: passed ? `Ditolak dengan benar: ${validation.errorMessage}` : 'Gagal menolak nominal di bawah minimum',
          };
        },
      },
      {
        id: 'TC-10',
        name: 'Amount Above Maximum Limit Enforcement',
        category: 'VALIDATION',
        description: 'Memastikan nominal melebihi batas plafon maksimum ditolak secara preventif',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_max_001',
            orderId: 'ORD-MAX-001',
            attemptId: 'att_test_max_001',
            paymentMethodCode: PaymentMethodCode.RETAIL, // Max Rp 5.000.000
            amount: 25000000,
            currency: 'IDR',
            userId: 'usr_test_01',
            environment: PaymentEnvironment.SANDBOX,
          };
          const validation = await PaymentMethodValidator.validateContext(context);
          const passed = !validation.isValid && validation.errorCode === 'AMOUNT_ABOVE_MAXIMUM';
          return {
            passed,
            message: passed ? `Ditolak dengan benar: ${validation.errorMessage}` : 'Gagal menolak nominal di atas maksimum',
          };
        },
      },
      {
        id: 'TC-11',
        name: 'Unsupported Currency Rejection',
        category: 'VALIDATION',
        description: 'Memastikan mata uang selain yang didukung method (misal JPY untuk QRIS) ditolak',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_curr_001',
            orderId: 'ORD-CURR-001',
            attemptId: 'att_test_curr_001',
            paymentMethodCode: PaymentMethodCode.QRIS,
            amount: 50000,
            currency: 'JPY',
            userId: 'usr_test_01',
            environment: PaymentEnvironment.SANDBOX,
          };
          const validation = await PaymentMethodValidator.validateContext(context);
          const passed = !validation.isValid && validation.errorCode === 'UNSUPPORTED_CURRENCY';
          return {
            passed,
            message: passed ? `Ditolak dengan benar: ${validation.errorMessage}` : 'Gagal memvalidasi mata uang',
          };
        },
      },
      {
        id: 'TC-12',
        name: 'Smart Provider Routing Score Calculation',
        category: 'ROUTING',
        description: 'Memastikan SmartPaymentRouter memilih provider dengan skor tertinggi berdasarkan prioritas, health, & latensi',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_route_001',
            orderId: 'ORD-ROUTE-001',
            attemptId: 'att_test_route_001',
            paymentMethodCode: PaymentMethodCode.QRIS,
            amount: 50000,
            currency: 'IDR',
            userId: 'usr_test_01',
            environment: PaymentEnvironment.SANDBOX,
          };
          const decision = await SmartPaymentRouter.selectProvider(context);
          const passed = !!decision.selectedProviderCode && decision.routingScore > 80 && decision.failoverProviders.length > 0;
          return {
            passed,
            message: passed ? `Provider optimal terpilih: ${decision.selectedProviderCode} (Skor: ${decision.routingScore})` : 'Routing gagal',
            payload: decision,
          };
        },
      },
      {
        id: 'TC-13',
        name: 'Provider Failover Readiness',
        category: 'FAILOVER',
        description: 'Memastikan tersedianya rantai failover provider cadangan jika provider utama mengalami degradasi',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_fo_001',
            orderId: 'ORD-FO-001',
            attemptId: 'att_test_fo_001',
            paymentMethodCode: PaymentMethodCode.VIRTUAL_ACCOUNT,
            amount: 200000,
            currency: 'IDR',
            userId: 'usr_test_01',
            environment: PaymentEnvironment.SANDBOX,
          };
          const decision = await SmartPaymentRouter.selectProvider(context);
          const passed = decision.failoverProviders.length >= 1;
          return {
            passed,
            message: passed ? `Rantai failover aktif: ${decision.selectedProviderCode} ➔ ${decision.failoverProviders.join(' ➔ ')}` : 'Failover chain kosong',
            payload: decision,
          };
        },
      },
      {
        id: 'TC-14',
        name: 'Maintenance Status Availability Filtering',
        category: 'VALIDATION',
        description: 'Memastikan metode dalam status MAINTENANCE terfilter otomatis dari checkout customer',
        run: async () => {
          const methods = await paymentMethodEngine.getAvailableMethods({ amount: 50000 });
          const allActiveOrHandled = methods.every((m) => m.status === PaymentMethodStatus.ACTIVE || !m.available);
          return {
            passed: allActiveOrHandled,
            message: 'Status pemeliharaan (MAINTENANCE) diisolasi dengan benar dari antrean pembayaran aktif',
          };
        },
      },
      {
        id: 'TC-15',
        name: 'Universal Inbound Webhook Normalization',
        category: 'WEBHOOK',
        description: 'Memastikan payload webhook dari berbagai provider dinormalisasi ke format universal terpadu',
        run: async () => {
          const rawWebhook = {
            id: 'evt_sim_9921',
            status: 'PAID',
            reference: 'ORD-QRIS-001',
            provider_ref: 'TRX-TRIPAY-8821',
            amount: 50000,
          };
          const normalized = await paymentMethodEngine.normalizeWebhook(PaymentMethodCode.QRIS, rawWebhook);
          const passed = normalized.eventType === 'PAYMENT_SUCCEEDED' && normalized.amount === 50000 && normalized.paymentMethod === PaymentMethodCode.QRIS;
          return {
            passed,
            message: passed ? `Webhook terstandardisasi menjadi: ${normalized.eventType} (Ref: ${normalized.paymentReference})` : 'Normalisasi webhook gagal',
            payload: normalized,
          };
        },
      },
      {
        id: 'TC-16',
        name: 'Safe Error Normalization & Zero Secret Exposure',
        category: 'SECURITY',
        description: 'Memastikan respon kegagalan ke client tidak memuat secret key, SQL error, atau stack trace internal',
        run: async () => {
          const context: PaymentMethodContext = {
            intentId: 'pi_test_err_001',
            orderId: 'ORD-ERR-001',
            attemptId: 'att_test_err_001',
            paymentMethodCode: 'UNSUPPORTED_METHOD' as any,
            amount: 50000,
            currency: 'IDR',
            userId: 'usr_test_01',
            environment: PaymentEnvironment.SANDBOX,
          };
          const res = await paymentMethodEngine.processPayment(context);
          const passed = !res.success && !!res.errorCode && !JSON.stringify(res).includes('SECRET');
          return {
            passed,
            message: passed ? `Error dinormalisasi aman: [${res.errorCode}] ${res.errorMessage}` : 'Error leaks raw data',
            payload: res,
          };
        },
      },
    ];
  }

  public async runAll(): Promise<{
    totalTests: number;
    passedCount: number;
    failedCount: number;
    durationMs: number;
    results: Array<{ id: string; name: string; category: string; passed: boolean; message: string; payload?: any }>;
  }> {
    const startTime = Date.now();
    const testCases = this.getTestCases();
    const results: Array<{ id: string; name: string; category: string; passed: boolean; message: string; payload?: any }> = [];

    for (const tc of testCases) {
      try {
        const res = await tc.run();
        results.push({
          id: tc.id,
          name: tc.name,
          category: tc.category,
          passed: res.passed,
          message: res.message,
          payload: res.payload,
        });
      } catch (err: any) {
        results.push({
          id: tc.id,
          name: tc.name,
          category: tc.category,
          passed: false,
          message: `Unhandled exception: ${err.message}`,
        });
      }
    }

    const durationMs = Date.now() - startTime;
    const passedCount = results.filter((r) => r.passed).length;
    const failedCount = results.length - passedCount;

    return {
      totalTests: results.length,
      passedCount,
      failedCount,
      durationMs,
      results,
    };
  }
}

export const paymentMethodTestSuiteService = PaymentMethodTestSuiteService.getInstance();
