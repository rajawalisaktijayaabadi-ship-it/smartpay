import { walletService } from './wallet.service';
import { depositService } from './deposit.service';
import { withdrawalService } from './withdrawal.service';
import { adjustmentService } from './adjustment.service';
import { cashbackService } from './cashback.service';
import { commissionService } from './commission.service';
import { walletReconciliationService } from './reconciliation.service';
import { ledgerRepository } from '../../repositories/ledger.repository';
import { walletRepository } from '../../repositories/wallet.repository';
import { LedgerReferenceType, FinancialTestStepResult } from '../../types/wallet';

export class FinancialTestSuite {
  async runAllTests(): Promise<FinancialTestStepResult[]> {
    const results: FinancialTestStepResult[] = [];
    const testUserId = `test_user_${Date.now()}`;

    // Test 1: Auto-Provisioning & Initial State
    const t1Start = performance.now();
    try {
      const initialWallet = await walletService.getWallet(testUserId);
      const passed = initialWallet.availableBalance === 0 && initialWallet.holdBalance === 0;
      results.push({
        id: 'TEST_01_PROVISIONING',
        name: 'Auto-Provisioning Dompet Bersih',
        description: 'Verifikasi inisialisasi dompet baru dengan saldo minor integer 0',
        passed,
        expected: 'availableBalance: 0, holdBalance: 0',
        actual: `availableBalance: ${initialWallet.availableBalance}, holdBalance: ${initialWallet.holdBalance}`,
        durationMs: Math.round(performance.now() - t1Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_01_PROVISIONING',
        name: 'Auto-Provisioning Dompet Bersih',
        description: 'Verifikasi inisialisasi dompet baru',
        passed: false,
        expected: 'Success',
        actual: e.message,
        durationMs: Math.round(performance.now() - t1Start),
      });
    }

    // Test 2: Double-Entry Immutable Credit Arithmetic
    const t2Start = performance.now();
    try {
      const creditAmount = 500000;
      const res = await walletService.credit(
        testUserId,
        creditAmount,
        LedgerReferenceType.DEPOSIT,
        'TEST-DEP-01',
        'Test Deposit Topup'
      );
      const passed = res.wallet.availableBalance === creditAmount;
      results.push({
        id: 'TEST_02_CREDIT_MATH',
        name: 'Aritmatika Kredit Presisi Mutlak',
        description: 'Penambahan saldo kredit integer minor unit ke ledger & saldo terproyeksi',
        passed,
        expected: `Rp${creditAmount.toLocaleString('id-ID')}`,
        actual: `Rp${res.wallet.availableBalance.toLocaleString('id-ID')}`,
        durationMs: Math.round(performance.now() - t2Start),
        auditRecord: { ledgerId: res.ledgerId, txId: res.transactionId },
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_02_CREDIT_MATH',
        name: 'Aritmatika Kredit Presisi Mutlak',
        description: 'Penambahan saldo kredit',
        passed: false,
        expected: 'Success',
        actual: e.message,
        durationMs: Math.round(performance.now() - t2Start),
      });
    }

    // Test 3: Double-Entry Immutable Debit Arithmetic
    const t3Start = performance.now();
    try {
      const debitAmount = 150000;
      const res = await walletService.debit(
        testUserId,
        debitAmount,
        LedgerReferenceType.PPOB_PURCHASE,
        'TEST-PPOB-01',
        'Test Pembayaran Tagihan Listrik'
      );
      const passed = res.wallet.availableBalance === 350000;
      results.push({
        id: 'TEST_03_DEBIT_MATH',
        name: 'Aritmatika Debit & Validasi Saldo Akhir',
        description: 'Pengurangan saldo Rp500.000 - Rp150.000 = Rp350.000 dengan pencatatan mutasi',
        passed,
        expected: 'Rp350.000',
        actual: `Rp${res.wallet.availableBalance.toLocaleString('id-ID')}`,
        durationMs: Math.round(performance.now() - t3Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_03_DEBIT_MATH',
        name: 'Aritmatika Debit & Validasi Saldo Akhir',
        description: 'Pengurangan saldo',
        passed: false,
        expected: 'Rp350.000',
        actual: e.message,
        durationMs: Math.round(performance.now() - t3Start),
      });
    }

    // Test 4: Insufficient Balance Rejection (Negative Balance Guard)
    const t4Start = performance.now();
    try {
      let rejected = false;
      try {
        await walletService.debit(
          testUserId,
          999000000,
          LedgerReferenceType.PAYMENT_GATEWAY_RECEIPT,
          'OVERDRAFT-TRY',
          'Test Overdraft Attempt'
        );
      } catch {
        rejected = true;
      }
      results.push({
        id: 'TEST_04_INSUFFICIENT_GUARD',
        name: 'Invarian Proteksi Saldo Negatif (Zero Overdraft)',
        description: 'Menolak transaksi debit yang melebihi saldo tersedia secara deterministik',
        passed: rejected,
        expected: 'Rejected with ApiError(400)',
        actual: rejected ? 'Ditolak secara aman tanpa perubahan saldo' : 'Terdebit (CACAT)',
        durationMs: Math.round(performance.now() - t4Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_04_INSUFFICIENT_GUARD',
        name: 'Invarian Proteksi Saldo Negatif',
        description: 'Guard check overdraft',
        passed: false,
        expected: 'Rejected',
        actual: e.message,
        durationMs: Math.round(performance.now() - t4Start),
      });
    }

    // Test 5: Hold Lifecycle (Available -> Hold)
    const t5Start = performance.now();
    let holdIdCreated = '';
    try {
      const holdRes = await walletService.hold(
        testUserId,
        100000,
        'WITHDRAWAL',
        'WD-TEST-01',
        'Hold Test Penarikan Bank'
      );
      holdIdCreated = holdRes.hold.id;
      const passed = holdRes.wallet.availableBalance === 250000 && holdRes.wallet.holdBalance === 100000;
      results.push({
        id: 'TEST_05_HOLD_FUNDS',
        name: 'Siklus Hold Saldo (Escrow Isolation)',
        description: 'Pemindahan dana dari availableBalance (Rp250.000) ke holdBalance (Rp100.000)',
        passed,
        expected: 'Available: Rp250.000, Hold: Rp100.000',
        actual: `Available: Rp${holdRes.wallet.availableBalance.toLocaleString('id-ID')}, Hold: Rp${holdRes.wallet.holdBalance.toLocaleString('id-ID')}`,
        durationMs: Math.round(performance.now() - t5Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_05_HOLD_FUNDS',
        name: 'Siklus Hold Saldo',
        description: 'Pemindahan dana ke hold',
        passed: false,
        expected: 'Success',
        actual: e.message,
        durationMs: Math.round(performance.now() - t5Start),
      });
    }

    // Test 6: Hold Release Lifecycle (Hold -> Available)
    const t6Start = performance.now();
    try {
      const releaseRes = await walletService.releaseHold(holdIdCreated, 'Pembatalan transaksi uji');
      const passed = releaseRes.wallet.availableBalance === 350000 && releaseRes.wallet.holdBalance === 0;
      results.push({
        id: 'TEST_06_HOLD_RELEASE',
        name: 'Pelepasan Hold Saldo (Rollback Dana)',
        description: 'Pengembalian dana hold kembali utuh ke saldo aktif tanpa mutasi debit',
        passed,
        expected: 'Available: Rp350.000, Hold: Rp0',
        actual: `Available: Rp${releaseRes.wallet.availableBalance.toLocaleString('id-ID')}, Hold: Rp${releaseRes.wallet.holdBalance.toLocaleString('id-ID')}`,
        durationMs: Math.round(performance.now() - t6Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_06_HOLD_RELEASE',
        name: 'Pelepasan Hold Saldo',
        description: 'Pengembalian dana hold',
        passed: false,
        expected: 'Success',
        actual: e.message,
        durationMs: Math.round(performance.now() - t6Start),
      });
    }

    // Test 7: Hold Capture Lifecycle (Hold -> Final Debit)
    const t7Start = performance.now();
    try {
      const newHold = await walletService.hold(
        testUserId,
        50000,
        'WITHDRAWAL',
        'WD-CAPTURE-01',
        'Hold Final Capture Test'
      );
      const captureRes = await walletService.captureHold(
        newHold.hold.id,
        'Eksekusi Penarikan Final Berhasil'
      );
      const passed = captureRes.wallet.availableBalance === 300000 && captureRes.wallet.holdBalance === 0;
      results.push({
        id: 'TEST_07_HOLD_CAPTURE',
        name: 'Penyelesaian Final Hold (Capture Debit)',
        description: 'Debit final dari rekening penampungan hold ke mutasi ledger resmi',
        passed,
        expected: 'Available: Rp300.000, Hold: Rp0',
        actual: `Available: Rp${captureRes.wallet.availableBalance.toLocaleString('id-ID')}, Hold: Rp${captureRes.wallet.holdBalance.toLocaleString('id-ID')}`,
        durationMs: Math.round(performance.now() - t7Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_07_HOLD_CAPTURE',
        name: 'Penyelesaian Final Hold',
        description: 'Capture hold ke ledger',
        passed: false,
        expected: 'Success',
        actual: e.message,
        durationMs: Math.round(performance.now() - t7Start),
      });
    }

    // Test 8: Idempotency Key 5x Replay Protection
    const t8Start = performance.now();
    try {
      const fixedIdemKey = `idem_replay_test_${Date.now()}`;
      const firstRes = await walletService.credit(
        testUserId,
        20000,
        LedgerReferenceType.DEPOSIT,
        'FIXED-IDEM-01',
        'Idempotency Replay Test',
        { idempotencyKey: fixedIdemKey }
      );

      // Replay 4 more times with identical key
      for (let i = 0; i < 4; i++) {
        await walletService.credit(
          testUserId,
          20000,
          LedgerReferenceType.DEPOSIT,
          'FIXED-IDEM-01',
          'Idempotency Replay Test',
          { idempotencyKey: fixedIdemKey }
        );
      }

      const freshW = await walletService.getWallet(testUserId);
      // Balance should have increased by only 20.000 once (300.000 + 20.000 = 320.000)
      const passed = freshW.availableBalance === 320000;
      results.push({
        id: 'TEST_08_IDEMPOTENCY_REPLAY',
        name: 'Proteksi Idempotensi (Anti-Replay 5x)',
        description: 'Pengiriman 5 request kredit identik hanya dieksekusi tepat 1x di ledger',
        passed,
        expected: 'Saldo akhir Rp320.000 (Dieksekusi 1x)',
        actual: `Saldo akhir Rp${freshW.availableBalance.toLocaleString('id-ID')} (${passed ? 'Idempotent' : 'Duplikasi Terjadi'})`,
        durationMs: Math.round(performance.now() - t8Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_08_IDEMPOTENCY_REPLAY',
        name: 'Proteksi Idempotensi',
        description: 'Uji replay idempotensi',
        passed: false,
        expected: 'Success',
        actual: e.message,
        durationMs: Math.round(performance.now() - t8Start),
      });
    }

    // Test 9: Multi-Tier Reseller Commission Engine
    const t9Start = performance.now();
    try {
      const comTx = await commissionService.calculateAndCreditCommission({
        userId: testUserId,
        userRole: 'RESELLER',
        transactionId: 'TX-VOL-15M',
        baseAmount: 20000000,
        monthlyCumulativeVolume: 25000000, // Matches Tier 2 (2.0%)
      });
      // Tier 2 of 20.000.000 @ 2.0% = 400.000
      const passed = comTx !== null && comTx.commissionAmount === 400000 && comTx.tierApplied === 2;
      results.push({
        id: 'TEST_09_TIERED_COMMISSION',
        name: 'Kalkulasi Komisi Reseller Berjenjang (Tier 2)',
        description: 'Volume kumulatif 25 Juta memenuhi Tier 2 (2.0%) menghasilkan komisi Rp400.000',
        passed,
        expected: 'Tier 2 (2.0%) -> Rp400.000',
        actual: comTx ? `Tier ${comTx.tierApplied} -> Rp${comTx.commissionAmount.toLocaleString('id-ID')}` : 'Gagal Dihitung',
        durationMs: Math.round(performance.now() - t9Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_09_TIERED_COMMISSION',
        name: 'Kalkulasi Komisi Reseller Berjenjang',
        description: 'Kalkulasi komisi tier',
        passed: false,
        expected: 'Success',
        actual: e.message,
        durationMs: Math.round(performance.now() - t9Start),
      });
    }

    // Test 10: Automatic Loyalty Cashback Rule Trigger
    const t10Start = performance.now();
    try {
      const cbTx = await cashbackService.evaluateAndCreditCashback({
        userId: testUserId,
        transactionId: 'TX-PLN-300K',
        grossAmount: 300000,
        productCode: 'PLN',
        userRole: 'CUSTOMER',
      });
      // 5% of 300.000 capped at 25.000 max cashback = 15.000
      const passed = cbTx !== null && cbTx.cashbackAmount === 15000;
      results.push({
        id: 'TEST_10_CASHBACK_ENGINE',
        name: 'Auto-Reward Loyalty Cashback Promo',
        description: 'Evaluasi promo 5% PPOB PLN atas transaksi Rp300.000 menghasilkan reward Rp15.000',
        passed,
        expected: 'Rp15.000 cashback terkredit',
        actual: cbTx ? `Rp${cbTx.cashbackAmount.toLocaleString('id-ID')} (${cbTx.ruleCode})` : 'Tidak memenuhi rule',
        durationMs: Math.round(performance.now() - t10Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_10_CASHBACK_ENGINE',
        name: 'Auto-Reward Loyalty Cashback Promo',
        description: 'Evaluasi cashback promo',
        passed: false,
        expected: 'Success',
        actual: e.message,
        durationMs: Math.round(performance.now() - t10Start),
      });
    }

    // Test 11: Maker-Checker Separation of Duties Constraint
    const t11Start = performance.now();
    try {
      const testWallet = await walletService.getWallet(testUserId);
      const adj = await adjustmentService.requestAdjustment({
        walletId: testWallet.id,
        userId: testUserId,
        amount: 25000,
        direction: 'CREDIT',
        reasonCode: 'GOODWILL_CREDIT',
        reason: 'Uji pemisahan tugas maker checker',
        referenceId: 'REF-MAKER-CHECKER-01',
        makerUserId: 'user_maker_99',
        makerName: 'Maker User',
      });

      // Attempt to self-approve with identical userId (MUST FAIL)
      let selfApprovalBlocked = false;
      try {
        await adjustmentService.approveAndPost(adj.id, 'user_maker_99', 'Maker User', 'Self approve attempt');
      } catch {
        selfApprovalBlocked = true;
      }

      // Then approve with legitimate distinct checker
      let approvedDistinct = false;
      if (selfApprovalBlocked) {
        const approved = await adjustmentService.approveAndPost(adj.id, 'user_checker_88', 'Checker Manager', 'Approved by finance');
        approvedDistinct = approved.status === 'POSTED';
      }

      results.push({
        id: 'TEST_11_MAKER_CHECKER_SOD',
        name: 'Pemisahan Tugas Maker-Checker (SoD)',
        description: 'Memblokir self-approval dan mewajibkan otorisasi supervisor independen',
        passed: selfApprovalBlocked && approvedDistinct,
        expected: 'Self-approval blocked (403), Independent approval passed (200)',
        actual: selfApprovalBlocked ? 'Self-approval terblokir aman, otorisasi supervisor sukses' : 'Self-approval diizinkan (CACAT SoD)',
        durationMs: Math.round(performance.now() - t11Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_11_MAKER_CHECKER_SOD',
        name: 'Pemisahan Tugas Maker-Checker',
        description: 'Uji constraint maker-checker',
        passed: false,
        expected: 'Success',
        actual: e.message,
        durationMs: Math.round(performance.now() - t11Start),
      });
    }

    // Test 12: Zero-Discrepancy Ledger Reconciliation
    const t12Start = performance.now();
    try {
      const testWallet = await walletService.getWallet(testUserId);
      const recLog = await walletReconciliationService.reconcileWallet(testWallet.id);
      const passed = recLog.status === 'MATCH' && recLog.difference === 0;
      results.push({
        id: 'TEST_12_RECONCILIATION_MATCH',
        name: 'Audit Rekonsiliasi Saldo Ledger (Zero Discrepancy)',
        description: 'Verifikasi matematis: Jumlah seluruh mutasi debit-kredit ledger = Saldo aktif terproyeksi',
        passed,
        expected: 'Difference = 0 (MATCH)',
        actual: `Difference: Rp${recLog.difference} (Ledger: Rp${recLog.ledgerBalance.toLocaleString('id-ID')} == Saldo: Rp${recLog.materializedBalance.toLocaleString('id-ID')})`,
        durationMs: Math.round(performance.now() - t12Start),
      });
    } catch (e: any) {
      results.push({
        id: 'TEST_12_RECONCILIATION_MATCH',
        name: 'Audit Rekonsiliasi Saldo Ledger',
        description: 'Verifikasi konsistensi saldo',
        passed: false,
        expected: 'MATCH',
        actual: e.message,
        durationMs: Math.round(performance.now() - t12Start),
      });
    }

    return results;
  }
}

export const financialTestSuite = new FinancialTestSuite();
