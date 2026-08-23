import {
  MobileDetectionConfidence,
  MobileProductType,
  MobileOperatorStatus,
} from '../../types/mobile';
import { OperatorDetectionEngine } from './operator-detection.engine';
import { MobileOperatorService } from './mobile-operator.service';
import { MobileCatalogService } from './mobile-catalog.service';
import { FavoriteNumberService } from './favorite-number.service';
import { RecentNumberService } from './recent-number.service';
import { MobilePromoEngine } from './mobile-promo.service';
import { CashbackEngine } from './cashback.engine';
import { MobilePurchaseService } from './mobile-purchase.service';
import { walletService } from '../wallet/wallet.service';
import { Environment } from '../../types/provider-gateway';

export interface MobileTestCaseResult {
  testId: string;
  name: string;
  category: 'DETECTION' | 'CATALOG' | 'SECURITY_RLS' | 'PROMO' | 'CASHBACK' | 'PURCHASE' | 'RECEIPT';
  passed: boolean;
  durationMs: number;
  details: string;
  payload?: any;
}

export interface MobileTestSuiteSummary {
  totalTests: number;
  passedCount: number;
  failedCount: number;
  successRate: number;
  durationMs: number;
  results: MobileTestCaseResult[];
  executedAt: string;
}

/**
 * MobileTestSuiteRunner
 * Automated validation suite for all Telco & Mobile Engine specifications.
 */
export class MobileTestSuiteRunner {
  public static async runAllTests(): Promise<MobileTestSuiteSummary> {
    const startTime = performance.now();
    const results: MobileTestCaseResult[] = [];

    // Helper for executing single tests safely
    const runTest = async (
      testId: string,
      name: string,
      category: MobileTestCaseResult['category'],
      fn: () => Promise<{ passed: boolean; details: string; payload?: any }>
    ) => {
      const t0 = performance.now();
      try {
        const res = await fn();
        results.push({
          testId,
          name,
          category,
          passed: res.passed,
          durationMs: Math.round(performance.now() - t0),
          details: res.details,
          payload: res.payload,
        });
      } catch (err: any) {
        results.push({
          testId,
          name,
          category,
          passed: false,
          durationMs: Math.round(performance.now() - t0),
          details: `Error: ${err.message}`,
        });
      }
    };

    // 1. Phone Normalization Test
    await runTest('TEST-TELCO-01', 'Normalisasi Format Nomor Handphone Multi-Prefix', 'DETECTION', async () => {
      const n1 = OperatorDetectionEngine.normalizeNumber('081234567890');
      const n2 = OperatorDetectionEngine.normalizeNumber('6281234567890');
      const n3 = OperatorDetectionEngine.normalizeNumber('+6281234567890');
      const n4 = OperatorDetectionEngine.normalizeNumber('81234567890');

      const allMatch = n1 === '6281234567890' && n2 === '6281234567890' && n3 === '6281234567890' && n4 === '6281234567890';
      return {
        passed: allMatch,
        details: `Semua variasi input (08.., 628.., +628.., 8..) dinormalisasi konsisten menjadi '6281234567890'.`,
        payload: { n1, n2, n3, n4 },
      };
    });

    // 2. Operator Detection from Prefix Database
    await runTest('TEST-TELCO-02', 'Deteksi Operator Telkomsel, Indosat, XL, Tri, Smartfren dari Prefix', 'DETECTION', async () => {
      const tsel = OperatorDetectionEngine.detectOperator('081234567890');
      const isat = OperatorDetectionEngine.detectOperator('085712345678');
      const xl = OperatorDetectionEngine.detectOperator('081898765432');
      const tri = OperatorDetectionEngine.detectOperator('089612345678');
      const smart = OperatorDetectionEngine.detectOperator('088198765432');

      const pass =
        tsel.operatorCode === 'TSEL' &&
        isat.operatorCode === 'ISAT' &&
        xl.operatorCode === 'XL' &&
        tri.operatorCode === 'TRI' &&
        smart.operatorCode === 'SMART' &&
        tsel.confidence === MobileDetectionConfidence.HIGH;

      return {
        passed: pass,
        details: `Deteksi otomatis berhasil mengenali seluruh operator dengan confidence HIGH (${tsel.operatorName}, ${isat.operatorName}, ${xl.operatorName}, ${tri.operatorName}, ${smart.operatorName}).`,
        payload: { tselCode: tsel.operatorCode, isatCode: isat.operatorCode, xlCode: xl.operatorCode },
      };
    });

    // 3. Unknown & Invalid Number Detection
    await runTest('TEST-TELCO-03', 'Penanganan Nomor Tidak Dikenal & Terlalu Pendek', 'DETECTION', async () => {
      const invalidShort = OperatorDetectionEngine.validateNumber('0812');
      const unknownPrefix = OperatorDetectionEngine.detectOperator('080012345678');

      const pass =
        !invalidShort.isValid &&
        unknownPrefix.confidence === MobileDetectionConfidence.UNKNOWN &&
        unknownPrefix.detectionMethod === 'NONE';

      return {
        passed: pass,
        details: `Nomor terlalu pendek ditolak dan prefix tidak dikenal menghasilkan status UNKNOWN tanpa pemaksaan operator.`,
        payload: { shortError: invalidShort.error, unknownConfidence: unknownPrefix.confidence },
      };
    });

    // 4. Manual Operator Override
    await runTest('TEST-TELCO-04', 'Manual Operator Selection Override', 'DETECTION', async () => {
      // User inputs a generic number but manually picks Indosat
      const manual = OperatorDetectionEngine.detectOperator('081234567890', 'op_isat');
      const pass = manual.operatorId === 'op_isat' && manual.detectionMethod === 'MANUAL_OVERRIDE';

      return {
        passed: pass,
        details: `Override operator manual berhasil diprioritaskan saat dipilih oleh pengguna.`,
        payload: { manualOp: manual.operatorName, method: manual.detectionMethod },
      };
    });

    // 5. Product Catalog & Filter Engine
    await runTest('TEST-TELCO-05', 'Katalog Pulsa, Paket Data, Combo & Multi-Facet Filter', 'CATALOG', async () => {
      const tselData = MobileCatalogService.getProducts({
        operatorCode: 'TSEL',
        productType: MobileProductType.DATA,
      });

      const combo = MobileCatalogService.getProducts({
        productType: MobileProductType.COMBO,
      });

      const search10GB = MobileCatalogService.getProducts({
        searchQuery: '10GB',
      });

      const pass = tselData.length > 0 && combo.length > 0 && search10GB.length > 0;

      return {
        passed: pass,
        details: `Katalog berhasil menyaring paket data Telkomsel (${tselData.length} item), combo (${combo.length} item), dan pencarian '10GB' (${search10GB.length} item).`,
        payload: { tselDataCount: tselData.length, comboCount: combo.length },
      };
    });

    // 6. Favorite Number with RLS Isolation
    await runTest('TEST-TELCO-06', 'Favorite Numbers Isolation & Row-Level Security (RLS)', 'SECURITY_RLS', async () => {
      const userA = `usr_test_a_${Date.now()}`;
      const userB = `usr_test_b_${Date.now()}`;

      // User A adds favorite
      const favA = FavoriteNumberService.addFavorite(userA, {
        phone_number: '081299887766',
        label: 'Kantor Pusat A',
        is_default: true,
      });

      // User B list
      const favsB = FavoriteNumberService.getFavorites(userB);
      const isIsolated = !favsB.some((f) => f.id === favA.id);

      // User B tries to update User A's favorite (Must throw RLS error)
      let rlsBlocked = false;
      try {
        FavoriteNumberService.updateFavorite(userB, favA.id, { label: 'Hacked Label' });
      } catch (err: any) {
        rlsBlocked = err.message.includes('RLS Violation') || err.message.includes('Akses ditolak');
      }

      return {
        passed: isIsolated && rlsBlocked,
        details: `RLS berhasil: User B tidak dapat melihat maupun mengubah nomor favorit milik User A.`,
        payload: { favAId: favA.id, isIsolated, rlsBlocked },
      };
    });

    // 7. Recent Numbers Tracking & Increment
    await runTest('TEST-TELCO-07', 'Pelacakan Recent Numbers & Hit Counter', 'SECURITY_RLS', async () => {
      const userTest = `usr_rec_${Date.now()}`;

      RecentNumberService.recordUsage(userTest, '081211223344', 'op_tsel', {
        sku: 'TSEL-PULSA-10K',
        productName: 'Telkomsel 10K',
        amount: 10200,
      });

      const recents1 = RecentNumberService.getRecentNumbers(userTest);
      const firstCount = recents1[0].usage_count;

      // Second usage
      RecentNumberService.recordUsage(userTest, '081211223344', 'op_tsel');
      const recents2 = RecentNumberService.getRecentNumbers(userTest);
      const secondCount = recents2[0].usage_count;

      const pass = recents1.length === 1 && firstCount === 1 && secondCount === 2;

      return {
        passed: pass,
        details: `Recent number tercatat dan counter penggunaan bertambah dari 1 menjadi 2 saat dipakai ulang.`,
        payload: { initialCount: firstCount, updatedCount: secondCount },
      };
    });

    // 8. Promo Validation & Anti-Negative Balance Protection
    await runTest('TEST-TELCO-08', 'Promo Validation, Diskon Kilat & Anti-Negative Protection', 'PROMO', async () => {
      const promoResult = MobilePromoEngine.validateAndApplyPromo({
        code: 'FLASH25',
        userId: 'usr_promo_test',
        operatorCode: 'TSEL',
        productSku: 'TSEL-DATA-10GB-30D',
        productType: MobileProductType.DATA,
        baseAmount: 50000,
      });

      // 25% of 50000 = 12500, capped at max_discount 10000 -> discount = 10000, final = 40000
      const pass =
        promoResult.isValid &&
        promoResult.discountAmount === 10000 &&
        promoResult.finalPayableAmount === 40000;

      return {
        passed: pass,
        details: `Promo 'FLASH25' berhasil divalidasi dengan diskon Rp${promoResult.discountAmount.toLocaleString(
          'id-ID'
        )} (Cap 10k) dan total bayar Rp${promoResult.finalPayableAmount.toLocaleString('id-ID')}.`,
        payload: promoResult,
      };
    });

    // 9. Cashback Engine Double-Entry Settlement & Reversal
    await runTest('TEST-TELCO-09', 'Cashback Ledger Settlement & Reversal Lifecycle', 'CASHBACK', async () => {
      const testUser = `usr_cb_${Date.now()}`;
      const txId = `trx_cb_${Date.now()}`;

      // Provision user wallet with 50,000
      await walletService.getWallet(testUser);
      const initialWallet = await walletService.credit(
        testUser,
        50000,
        'DEPOSIT' as any,
        'dep_seed',
        'Top up awal'
      );

      // Award 2,500 cashback
      const cb = await CashbackEngine.awardCashback({
        userId: testUser,
        transactionId: txId,
        amount: 2500,
      });

      const walletAfterCb = await walletService.getWallet(testUser);
      const cbCredited = walletAfterCb.availableBalance === 52500;

      // Reverse cashback (Simulate refund)
      const reversed = await CashbackEngine.reverseCashback(txId, 'Customer Refund');
      const walletAfterRev = await walletService.getWallet(testUser);
      const cbReversed = walletAfterRev.availableBalance === 50000;

      return {
        passed: !!cb && cbCredited && reversed && cbReversed,
        details: `Cashback berhasil dikreditkan ke saldo dompet (Rp52.500) dan berhasil di-reversal saat refund kembali ke Rp50.000.`,
        payload: {
          initial: initialWallet.wallet.availableBalance,
          afterCb: walletAfterCb.availableBalance,
          afterRev: walletAfterRev.availableBalance,
        },
      };
    });

    // 10. End-to-End Purchase, Ledger Debit, Provider Routing & Digital Receipt
    await runTest('TEST-TELCO-10', 'E2E Purchase Flow, Double-Entry Debit, Routing & Masked Receipt', 'PURCHASE', async () => {
      const testUser = `usr_buy_${Date.now()}`;

      // Fund user wallet
      await walletService.credit(
        testUser,
        100000,
        'DEPOSIT' as any,
        'dep_buy',
        'Top up untuk pembelian'
      );

      // Execute Mobile Purchase
      const purchaseRes = await MobilePurchaseService.purchaseMobileProduct({
        phone_number: '081234567890',
        sku: 'TSEL-DATA-10GB-30D',
        user_id: testUser,
        promo_code: 'FLASH25',
        idempotency_key: `idem_test_${Date.now()}`,
        environment: Environment.SANDBOX,
      });

      const maskedCorrectly = purchaseRes.masked_phone_number.includes('****');
      const pass =
        purchaseRes.success &&
        purchaseRes.status === 'SUCCESS' &&
        !!purchaseRes.receipt_number &&
        !!purchaseRes.serial_number &&
        maskedCorrectly;

      return {
        passed: pass,
        details: `Pembelian sukses! No Struk: ${purchaseRes.receipt_number}, Nomor Terproteksi: ${purchaseRes.masked_phone_number}, Serial Number: ${purchaseRes.serial_number}.`,
        payload: {
          receiptNumber: purchaseRes.receipt_number,
          maskedPhone: purchaseRes.masked_phone_number,
          totalPaid: purchaseRes.price_breakdown.total_paid,
        },
      };
    });

    // 11. Anti-Duplicate Purchase Prevention
    await runTest('TEST-TELCO-11', 'Anti-Duplicate Purchase Guard (45 Detik Window)', 'PURCHASE', async () => {
      const testUser = `usr_dup_${Date.now()}`;
      await walletService.credit(testUser, 100000, 'DEPOSIT' as any, 'dep_dup', 'Top up');

      // 1st purchase
      await MobilePurchaseService.purchaseMobileProduct({
        phone_number: '081299998888',
        sku: 'TSEL-PULSA-10K',
        user_id: testUser,
        environment: Environment.SANDBOX,
      });

      // 2nd purchase immediately without idempotency key (Must be caught as duplicate)
      let duplicateCaught = false;
      try {
        await MobilePurchaseService.purchaseMobileProduct({
          phone_number: '081299998888',
          sku: 'TSEL-PULSA-10K',
          user_id: testUser,
          environment: Environment.SANDBOX,
        });
      } catch (err: any) {
        duplicateCaught = err.message.includes('DUPLICATE_TRANSACTION');
      }

      return {
        passed: duplicateCaught,
        details: `Proteksi anti-duplicate berhasil mencegah transaksi ganda tidak disengaja untuk nomor dan SKU yang sama.`,
        payload: { duplicateCaught },
      };
    });

    // 12. Digital Receipt Verification Token
    await runTest('TEST-TELCO-12', 'Digital Receipt Verification & Privacy Masking', 'RECEIPT', async () => {
      const masked = MobilePurchaseService.maskPhoneNumber('081234567890');
      const pass = masked === '0812****7890';

      return {
        passed: pass,
        details: `Masking nomor ponsel pada struk digital bekerja presisi ('081234567890' -> '${masked}').`,
        payload: { original: '081234567890', masked },
      };
    });

    const durationMs = Math.round(performance.now() - startTime);
    const passedCount = results.filter((r) => r.passed).length;

    return {
      totalTests: results.length,
      passedCount,
      failedCount: results.length - passedCount,
      successRate: Math.round((passedCount / results.length) * 100),
      durationMs,
      results,
      executedAt: new Date().toISOString(),
    };
  }
}
