import {
  DoubleEntryTestResult,
  JournalType,
  EntryType,
  SystemAccountCode,
  AdjustmentReasonCode,
  AccountStatus,
} from '../../types/double-entry';
import { ledgerPostingService } from './ledger-posting.service';
import { ledgerReversalService } from './ledger-reversal.service';
import { ledgerAdjustmentService } from './ledger-adjustment.service';
import { ledgerBalanceService } from './ledger-balance.service';
import { ledgerReconciliationService } from './ledger-reconciliation.service';
import { financialAccountRepository } from '../../repositories/financial-account.repository';
import { journalRepository } from '../../repositories/journal.repository';
import { ledgerEntryRepository } from '../../repositories/ledger-entry.repository';
import { accountingPeriodRepository } from '../../repositories/accounting-period.repository';

export class DoubleEntryTestSuiteService {
  async runAllTests(): Promise<{
    timestamp: string;
    totalTests: number;
    passedCount: number;
    failedCount: number;
    results: DoubleEntryTestResult[];
  }> {
    const results: DoubleEntryTestResult[] = [];

    // --- TEST 1: Exact Integer Balance Projection (100k + 50k - 20k = 130k) ---
    const t1Start = performance.now();
    try {
      const testWalletId = `test_wal_bal_${Date.now()}`;
      const acc = await financialAccountRepository.findOrCreateForWallet(testWalletId, 'Test Balance Wallet', 0);

      // Post Initial Stored Value (100k)
      await ledgerPostingService.postJournal({
        journalType: JournalType.DEPOSIT,
        referenceType: 'TEST',
        referenceId: `REF_T1_0_${Date.now()}`,
        description: 'Test Starting Balance +100.000',
        idempotencyKey: `idem_t1_0_${Date.now()}`,
        createdBy: 'TEST_RUNNER',
        entries: [
          { accountCodeOrId: SystemAccountCode.PAYMENT_CLEARING, entryType: EntryType.DEBIT, amount: 100000 },
          { accountCodeOrId: acc.accountCode, entryType: EntryType.CREDIT, amount: 100000 },
        ],
      });

      // Post Credit +50k
      await ledgerPostingService.postJournal({
        journalType: JournalType.DEPOSIT,
        referenceType: 'TEST',
        referenceId: `REF_T1_1_${Date.now()}`,
        description: 'Test Credit +50.000',
        idempotencyKey: `idem_t1_1_${Date.now()}`,
        createdBy: 'TEST_RUNNER',
        entries: [
          { accountCodeOrId: SystemAccountCode.PAYMENT_CLEARING, entryType: EntryType.DEBIT, amount: 50000 },
          { accountCodeOrId: acc.accountCode, entryType: EntryType.CREDIT, amount: 50000 },
        ],
      });

      // Post Debit -20k
      await ledgerPostingService.postJournal({
        journalType: JournalType.PAYMENT,
        referenceType: 'TEST',
        referenceId: `REF_T1_2_${Date.now()}`,
        description: 'Test Debit -20.000',
        idempotencyKey: `idem_t1_2_${Date.now()}`,
        createdBy: 'TEST_RUNNER',
        entries: [
          { accountCodeOrId: acc.accountCode, entryType: EntryType.DEBIT, amount: 20000 },
          { accountCodeOrId: SystemAccountCode.PROVIDER_PAYABLE, entryType: EntryType.CREDIT, amount: 20000 },
        ],
      });

      const updatedAcc = await financialAccountRepository.findById(acc.id);
      const calculated = await ledgerBalanceService.calculateBalance(acc.id);
      const passed = updatedAcc?.balance === 130000 && calculated.calculatedBalance === 130000;

      results.push({
        id: 'T01',
        scenario: 'Exact Integer Balance Math',
        category: 'ARITHMETIC',
        description: 'Starting 100.000 + Credit 50.000 - Debit 20.000 = 130.000',
        passed,
        expected: '130.000 IDR (Projected & Calculated)',
        actual: `${updatedAcc?.balance?.toLocaleString()} IDR`,
        durationMs: Math.round(performance.now() - t1Start),
      });
    } catch (err: any) {
      results.push({
        id: 'T01',
        scenario: 'Exact Integer Balance Math',
        category: 'ARITHMETIC',
        description: 'Starting 100.000 + Credit 50.000 - Debit 20.000 = 130.000',
        passed: false,
        expected: '130.000 IDR',
        actual: `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t1Start),
      });
    }

    // --- TEST 2: Double-Entry Balanced Journal (Debit 150.000 = Credit 150.000 -> POSTED) ---
    const t2Start = performance.now();
    try {
      const jnl = await ledgerPostingService.postJournal({
        journalType: JournalType.DEPOSIT,
        referenceType: 'TEST',
        referenceId: `REF_T2_${Date.now()}`,
        description: 'Balanced Journal Test',
        idempotencyKey: `idem_t2_${Date.now()}`,
        createdBy: 'TEST_RUNNER',
        entries: [
          { accountCodeOrId: SystemAccountCode.BANK, entryType: EntryType.DEBIT, amount: 150000 },
          { accountCodeOrId: SystemAccountCode.USER_WALLET, entryType: EntryType.CREDIT, amount: 150000 },
        ],
      });

      const passed = jnl.status === 'POSTED' && jnl.totalDebit === 150000 && jnl.totalCredit === 150000;
      results.push({
        id: 'T02',
        scenario: 'Double-Entry Strict Equality',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Debit 150.000 = Credit 150.000 must succeed and return status POSTED',
        passed,
        expected: 'POSTED (Debit 150.000 = Credit 150.000)',
        actual: `${jnl.status} (Debit ${jnl.totalDebit?.toLocaleString()} = Credit ${jnl.totalCredit?.toLocaleString()})`,
        durationMs: Math.round(performance.now() - t2Start),
      });
    } catch (err: any) {
      results.push({
        id: 'T02',
        scenario: 'Double-Entry Strict Equality',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Debit 150.000 = Credit 150.000 must succeed',
        passed: false,
        expected: 'POSTED',
        actual: `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t2Start),
      });
    }

    // --- TEST 3: Unbalanced Journal Rejection (Debit 150.000 != Credit 149.999 -> REJECTED) ---
    const t3Start = performance.now();
    try {
      await ledgerPostingService.postJournal({
        journalType: JournalType.PAYMENT,
        referenceType: 'TEST',
        referenceId: `REF_T3_${Date.now()}`,
        description: 'Unbalanced Journal Test',
        idempotencyKey: `idem_t3_${Date.now()}`,
        createdBy: 'TEST_RUNNER',
        entries: [
          { accountCodeOrId: SystemAccountCode.USER_WALLET, entryType: EntryType.DEBIT, amount: 150000 },
          { accountCodeOrId: SystemAccountCode.PROVIDER_PAYABLE, entryType: EntryType.CREDIT, amount: 149999 },
        ],
      });

      results.push({
        id: 'T03',
        scenario: 'Unbalanced Journal Rejection',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Debit 150.000 != Credit 149.999 must be rejected with JOURNAL_NOT_BALANCED',
        passed: false,
        expected: 'REJECTED with JOURNAL_NOT_BALANCED',
        actual: 'Unexpected SUCCESS',
        durationMs: Math.round(performance.now() - t3Start),
      });
    } catch (err: any) {
      const passed = err.message.includes('JOURNAL_NOT_BALANCED');
      results.push({
        id: 'T03',
        scenario: 'Unbalanced Journal Rejection',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Debit 150.000 != Credit 149.999 must be rejected with JOURNAL_NOT_BALANCED',
        passed,
        expected: 'REJECTED with JOURNAL_NOT_BALANCED',
        actual: passed ? 'Correctly Rejected (JOURNAL_NOT_BALANCED)' : `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t3Start),
      });
    }

    // --- TEST 4: Minimum 2 Entries Enforcement ---
    const t4Start = performance.now();
    try {
      await ledgerPostingService.postJournal({
        journalType: JournalType.DEPOSIT,
        referenceType: 'TEST',
        referenceId: `REF_T4_${Date.now()}`,
        description: 'Single Entry Test',
        idempotencyKey: `idem_t4_${Date.now()}`,
        createdBy: 'TEST_RUNNER',
        entries: [
          { accountCodeOrId: SystemAccountCode.CASH, entryType: EntryType.DEBIT, amount: 50000 },
        ],
      });

      results.push({
        id: 'T04',
        scenario: 'Minimum 2 Entries Enforcement',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Single-sided financial entry must be strictly blocked',
        passed: false,
        expected: 'REJECTED with MINIMUM_TWO_ENTRIES',
        actual: 'Unexpected SUCCESS',
        durationMs: Math.round(performance.now() - t4Start),
      });
    } catch (err: any) {
      const passed = err.message.includes('MINIMUM_TWO_ENTRIES');
      results.push({
        id: 'T04',
        scenario: 'Minimum 2 Entries Enforcement',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Single-sided financial entry must be strictly blocked',
        passed,
        expected: 'REJECTED with MINIMUM_TWO_ENTRIES',
        actual: passed ? 'Correctly Blocked (MINIMUM_TWO_ENTRIES)' : `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t4Start),
      });
    }

    // --- TEST 5: Ledger Immutability (Reject UPDATE / DELETE on posted entries) ---
    const t5Start = performance.now();
    try {
      const { data: entries } = await ledgerEntryRepository.findAll({ limit: 1 });
      const target = entries[0];
      let updateBlocked = false;
      let deleteBlocked = false;

      try {
        await ledgerEntryRepository.update(target.id, { amount: 99999999 });
      } catch (e: any) {
        updateBlocked = e.message.includes('IMMUTABLE_LEDGER_VIOLATION');
      }

      try {
        await ledgerEntryRepository.delete(target.id);
      } catch (e: any) {
        deleteBlocked = e.message.includes('IMMUTABLE_LEDGER_VIOLATION');
      }

      const passed = updateBlocked && deleteBlocked;
      results.push({
        id: 'T05',
        scenario: 'Posted Ledger Immutability',
        category: 'IMMUTABILITY',
        description: 'Attempt to update or delete posted ledger entries must trigger IMMUTABLE_LEDGER_VIOLATION',
        passed,
        expected: 'Both UPDATE and DELETE blocked with IMMUTABLE_LEDGER_VIOLATION',
        actual: passed ? 'Verified: Permanent Append-Only Immutability' : 'Immutability Violation',
        durationMs: Math.round(performance.now() - t5Start),
      });
    } catch (err: any) {
      results.push({
        id: 'T05',
        scenario: 'Posted Ledger Immutability',
        category: 'IMMUTABILITY',
        description: 'Attempt to update or delete posted ledger entries must be blocked',
        passed: false,
        expected: 'IMMUTABLE_LEDGER_VIOLATION',
        actual: `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t5Start),
      });
    }

    // --- TEST 6: Full Journal Reversal (Debit/Credit Inverted) ---
    const t6Start = performance.now();
    try {
      // 1. Create original
      const orig = await ledgerPostingService.postJournal({
        journalType: JournalType.DEPOSIT,
        referenceType: 'TEST_REVERSAL',
        referenceId: `REF_T6_${Date.now()}`,
        description: 'Original Journal for Full Reversal Test',
        idempotencyKey: `idem_t6_orig_${Date.now()}`,
        createdBy: 'TEST_RUNNER',
        entries: [
          { accountCodeOrId: SystemAccountCode.BANK, entryType: EntryType.DEBIT, amount: 100000 },
          { accountCodeOrId: SystemAccountCode.USER_WALLET, entryType: EntryType.CREDIT, amount: 100000 },
        ],
      });

      // 2. Reverse it
      const { originalJournal, reversalJournal } = await ledgerReversalService.reverseJournal({
        originalJournalId: orig.id,
        reason: 'Pengujian Pembalikan Penuh Transaksi',
        reversedBy: 'TEST_AUDITOR',
        idempotencyKey: `idem_t6_rev_${Date.now()}`,
      });

      const passed =
        originalJournal.status === 'REVERSED' &&
        reversalJournal.status === 'POSTED' &&
        reversalJournal.journalType === 'REVERSAL' &&
        reversalJournal.totalDebit === 100000 &&
        reversalJournal.totalCredit === 100000;

      results.push({
        id: 'T06',
        scenario: 'Full Journal Reversal Engine',
        category: 'REVERSAL',
        description: 'Original journal marked REVERSED, reversal posted with inverted debit/credit lines',
        passed,
        expected: 'Original = REVERSED, Reversal = POSTED (Inverted Entries)',
        actual: `${originalJournal.status} -> Reversal #${reversalJournal.journalNumber} (${reversalJournal.status})`,
        durationMs: Math.round(performance.now() - t6Start),
      });
    } catch (err: any) {
      results.push({
        id: 'T06',
        scenario: 'Full Journal Reversal Engine',
        category: 'REVERSAL',
        description: 'Full reversal workflow test',
        passed: false,
        expected: 'Original = REVERSED, Reversal = POSTED',
        actual: `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t6Start),
      });
    }

    // --- TEST 7: Re-reversal Prevention ---
    const t7Start = performance.now();
    try {
      const orig = await ledgerPostingService.postJournal({
        journalType: JournalType.PAYMENT,
        referenceType: 'TEST',
        referenceId: `REF_T7_${Date.now()}`,
        description: 'Original for Re-reversal test',
        idempotencyKey: `idem_t7_orig_${Date.now()}`,
        createdBy: 'TEST_RUNNER',
        entries: [
          { accountCodeOrId: SystemAccountCode.USER_WALLET, entryType: EntryType.DEBIT, amount: 75000 },
          { accountCodeOrId: SystemAccountCode.PROVIDER_PAYABLE, entryType: EntryType.CREDIT, amount: 75000 },
        ],
      });

      // 1st reversal
      await ledgerReversalService.reverseJournal({
        originalJournalId: orig.id,
        reason: 'First reversal',
        reversedBy: 'TEST_AUDITOR',
        idempotencyKey: `idem_t7_rev1_${Date.now()}`,
      });

      // 2nd reversal attempt -> MUST FAIL
      await ledgerReversalService.reverseJournal({
        originalJournalId: orig.id,
        reason: 'Duplicate second reversal',
        reversedBy: 'TEST_AUDITOR',
        idempotencyKey: `idem_t7_rev2_${Date.now()}`,
      });

      results.push({
        id: 'T07',
        scenario: 'Duplicate Reversal Prevention',
        category: 'REVERSAL',
        description: 'Attempting to reverse an already reversed journal must be rejected',
        passed: false,
        expected: 'JOURNAL_ALREADY_REVERSED',
        actual: 'Unexpected Success',
        durationMs: Math.round(performance.now() - t7Start),
      });
    } catch (err: any) {
      const passed = err.message.includes('JOURNAL_ALREADY_REVERSED');
      results.push({
        id: 'T07',
        scenario: 'Duplicate Reversal Prevention',
        category: 'REVERSAL',
        description: 'Attempting to reverse an already reversed journal must be rejected',
        passed,
        expected: 'JOURNAL_ALREADY_REVERSED',
        actual: passed ? 'Correctly Rejected (JOURNAL_ALREADY_REVERSED)' : `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t7Start),
      });
    }

    // --- TEST 8: 10x Idempotency Replay Protection ---
    const t8Start = performance.now();
    try {
      const sharedKey = `idem_10x_replay_${Date.now()}`;
      const journalsCreated: string[] = [];

      for (let i = 0; i < 10; i++) {
        const j = await ledgerPostingService.postJournal({
          journalType: JournalType.DEPOSIT,
          referenceType: 'TEST_10X',
          referenceId: `REF_10X_${sharedKey}`,
          description: '10x Idempotency Stress Test',
          idempotencyKey: sharedKey,
          createdBy: 'TEST_RUNNER',
          entries: [
            { accountCodeOrId: SystemAccountCode.BANK, entryType: EntryType.DEBIT, amount: 250000 },
            { accountCodeOrId: SystemAccountCode.USER_WALLET, entryType: EntryType.CREDIT, amount: 250000 },
          ],
        });
        journalsCreated.push(j.id);
      }

      const allIdentical = journalsCreated.every(id => id === journalsCreated[0]);
      results.push({
        id: 'T08',
        scenario: '10x Idempotency Replay Protection',
        category: 'IDEMPOTENCY',
        description: '10 concurrent/sequential identical requests produce exactly 1 journal and 1 balance effect',
        passed: allIdentical,
        expected: '1 unique Journal ID returned across all 10 calls',
        actual: allIdentical ? `Passed: Exactly 1 Journal (${journalsCreated[0]})` : `Failed: Created ${new Set(journalsCreated).size} journals`,
        durationMs: Math.round(performance.now() - t8Start),
      });
    } catch (err: any) {
      results.push({
        id: 'T08',
        scenario: '10x Idempotency Replay Protection',
        category: 'IDEMPOTENCY',
        description: '10x idempotency test',
        passed: false,
        expected: '1 unique Journal',
        actual: `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t8Start),
      });
    }

    // --- TEST 9: Locked Account Access Denial ---
    const t9Start = performance.now();
    try {
      const lockedAcc = await financialAccountRepository.create({
        accountCode: `LOCKED_ACC_${Date.now()}`,
        accountName: 'Temporary Suspended Account',
        accountType: 'ASSET' as any,
        ownerType: 'SYSTEM' as any,
        currency: 'IDR',
        status: AccountStatus.LOCKED,
        balance: 0,
      });

      await ledgerPostingService.postJournal({
        journalType: JournalType.DEPOSIT,
        referenceType: 'TEST',
        referenceId: `REF_T9_${Date.now()}`,
        description: 'Posting to Locked Account',
        idempotencyKey: `idem_t9_${Date.now()}`,
        createdBy: 'TEST_RUNNER',
        entries: [
          { accountCodeOrId: lockedAcc.accountCode, entryType: EntryType.DEBIT, amount: 50000 },
          { accountCodeOrId: SystemAccountCode.CASH, entryType: EntryType.CREDIT, amount: 50000 },
        ],
      });

      results.push({
        id: 'T09',
        scenario: 'Locked Account Posting Rejection',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Transactions targeting locked accounts must be refused',
        passed: false,
        expected: 'ACCOUNT_LOCKED',
        actual: 'Unexpected Success',
        durationMs: Math.round(performance.now() - t9Start),
      });
    } catch (err: any) {
      const passed = err.message.includes('ACCOUNT_LOCKED');
      results.push({
        id: 'T09',
        scenario: 'Locked Account Posting Rejection',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Transactions targeting locked accounts must be refused',
        passed,
        expected: 'ACCOUNT_LOCKED',
        actual: passed ? 'Correctly Rejected (ACCOUNT_LOCKED)' : `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t9Start),
      });
    }

    // --- TEST 10: Maker-Checker Self-Approval Block ---
    const t10Start = performance.now();
    try {
      const adj = await ledgerAdjustmentService.requestAdjustment({
        sourceAccountCode: SystemAccountCode.SUSPENSE,
        targetAccountCode: SystemAccountCode.USER_WALLET,
        amount: 50000,
        reasonCode: AdjustmentReasonCode.RECONCILIATION_CORRECTION,
        reason: 'Testing maker-checker separation of duties',
        referenceId: `REF_T10_${Date.now()}`,
        makerUserId: 'USR_FINANCE_MAKER_01',
        makerName: 'Budi (Maker)',
      });

      // Maker attempts to approve their own request -> MUST BE REJECTED
      await ledgerAdjustmentService.approveAdjustment({
        adjustmentId: adj.id,
        checkerUserId: 'USR_FINANCE_MAKER_01', // Same user!
        checkerName: 'Budi (Self-Checker)',
      });

      results.push({
        id: 'T10',
        scenario: 'Maker-Checker Self-Approval Block',
        category: 'MAKER_CHECKER',
        description: 'Maker attempting to approve their own financial adjustment must be rejected',
        passed: false,
        expected: 'MAKER_CHECKER_VIOLATION',
        actual: 'Unexpected Self-Approval Success',
        durationMs: Math.round(performance.now() - t10Start),
      });
    } catch (err: any) {
      const passed = err.message.includes('MAKER_CHECKER_VIOLATION');
      results.push({
        id: 'T10',
        scenario: 'Maker-Checker Self-Approval Block',
        category: 'MAKER_CHECKER',
        description: 'Maker attempting to approve their own financial adjustment must be rejected',
        passed,
        expected: 'MAKER_CHECKER_VIOLATION',
        actual: passed ? 'Correctly Blocked: 4-Eyes Principle Enforced' : `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t10Start),
      });
    }

    // --- TEST 11: Valid Checker Approval Workflow ---
    const t11Start = performance.now();
    try {
      const adj = await ledgerAdjustmentService.requestAdjustment({
        sourceAccountCode: SystemAccountCode.SUSPENSE,
        targetAccountCode: SystemAccountCode.USER_WALLET,
        amount: 35000,
        reasonCode: AdjustmentReasonCode.OPERATIONAL_MISTAKE,
        reason: 'Valid Maker-Checker Workflow Test',
        referenceId: `REF_T11_${Date.now()}`,
        makerUserId: 'USR_MAKER_A',
        makerName: 'Alice (Maker)',
      });

      const { adjustment, journalId } = await ledgerAdjustmentService.approveAdjustment({
        adjustmentId: adj.id,
        checkerUserId: 'USR_CHECKER_B', // Different user!
        checkerName: 'Bob (Checker Lead)',
      });

      const passed = adjustment.status === 'APPROVED' && Boolean(journalId);
      results.push({
        id: 'T11',
        scenario: 'Maker-Checker Approval & Journal Posting',
        category: 'MAKER_CHECKER',
        description: 'Independent checker approval posts double-entry adjustment journal atomically',
        passed,
        expected: 'APPROVED with Journal ID linked',
        actual: `${adjustment.status} (Journal: ${journalId})`,
        durationMs: Math.round(performance.now() - t11Start),
      });
    } catch (err: any) {
      results.push({
        id: 'T11',
        scenario: 'Maker-Checker Approval & Journal Posting',
        category: 'MAKER_CHECKER',
        description: 'Valid checker approval flow',
        passed: false,
        expected: 'APPROVED',
        actual: `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t11Start),
      });
    }

    // --- TEST 12: Trial Balance Zero-Discrepancy (Total System Debits = Total System Credits) ---
    const t12Start = performance.now();
    try {
      const report = await ledgerReconciliationService.runReconciliation();
      const passed = report.isTrialBalanceBalanced && report.totalTrialBalanceDifference === 0;

      results.push({
        id: 'T12',
        scenario: 'System Trial Balance Zero Discrepancy',
        category: 'RECONCILIATION',
        description: 'Total Debits across all ledger entries must exactly match Total Credits',
        passed,
        expected: 'Debits == Credits (Difference = 0)',
        actual: `Debits: ${report.totalSystemDebits.toLocaleString()} | Credits: ${report.totalSystemCredits.toLocaleString()} (Diff: ${report.totalTrialBalanceDifference})`,
        durationMs: Math.round(performance.now() - t12Start),
      });
    } catch (err: any) {
      results.push({
        id: 'T12',
        scenario: 'System Trial Balance Zero Discrepancy',
        category: 'RECONCILIATION',
        description: 'Trial balance integrity check',
        passed: false,
        expected: 'Balanced (0 Diff)',
        actual: `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t12Start),
      });
    }

    // --- TEST 13: Currency Consistency Guard ---
    const t13Start = performance.now();
    try {
      await ledgerPostingService.postJournal({
        journalType: JournalType.DEPOSIT,
        referenceType: 'TEST',
        referenceId: `REF_T13_${Date.now()}`,
        description: 'Foreign Currency Mismatch Test',
        currency: 'USD', // Mismatch against standard IDR accounts
        idempotencyKey: `idem_t13_${Date.now()}`,
        createdBy: 'TEST_RUNNER',
        entries: [
          { accountCodeOrId: SystemAccountCode.BANK, entryType: EntryType.DEBIT, amount: 100 },
          { accountCodeOrId: SystemAccountCode.USER_WALLET, entryType: EntryType.CREDIT, amount: 100 },
        ],
      });

      results.push({
        id: 'T13',
        scenario: 'Currency Consistency Validation',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Mismatch between journal currency and account currency must be rejected',
        passed: false,
        expected: 'INVALID_CURRENCY',
        actual: 'Unexpected Success',
        durationMs: Math.round(performance.now() - t13Start),
      });
    } catch (err: any) {
      const passed = err.message.includes('INVALID_CURRENCY');
      results.push({
        id: 'T13',
        scenario: 'Currency Consistency Validation',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Mismatch between journal currency and account currency must be rejected',
        passed,
        expected: 'INVALID_CURRENCY',
        actual: passed ? 'Correctly Rejected (INVALID_CURRENCY)' : `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t13Start),
      });
    }

    // --- TEST 14: Closed Accounting Period Guard ---
    const t14Start = performance.now();
    try {
      const activePeriod = await accountingPeriodRepository.getActivePeriod();
      if (activePeriod) {
        // Temporarily close period
        await accountingPeriodRepository.update(activePeriod.id, { status: 'CLOSED' as any });

        let blocked = false;
        try {
          await ledgerPostingService.postJournal({
            journalType: JournalType.DEPOSIT,
            referenceType: 'TEST',
            referenceId: `REF_T14_${Date.now()}`,
            description: 'Closed Period Test',
            idempotencyKey: `idem_t14_${Date.now()}`,
            createdBy: 'TEST_RUNNER',
            entries: [
              { accountCodeOrId: SystemAccountCode.BANK, entryType: EntryType.DEBIT, amount: 10000 },
              { accountCodeOrId: SystemAccountCode.USER_WALLET, entryType: EntryType.CREDIT, amount: 10000 },
            ],
          });
        } catch (e: any) {
          blocked = e.message.includes('ACCOUNTING_PERIOD_CLOSED');
        }

        // Restore active period
        await accountingPeriodRepository.update(activePeriod.id, { status: 'OPEN' as any });

        results.push({
          id: 'T14',
          scenario: 'Closed Accounting Period Protection',
          category: 'DOUBLE_ENTRY_BALANCE',
          description: 'Posting transactions into a closed financial period must be denied',
          passed: blocked,
          expected: 'ACCOUNTING_PERIOD_CLOSED',
          actual: blocked ? 'Correctly Denied (ACCOUNTING_PERIOD_CLOSED)' : 'Allowed to post in closed period',
          durationMs: Math.round(performance.now() - t14Start),
        });
      }
    } catch (err: any) {
      results.push({
        id: 'T14',
        scenario: 'Closed Accounting Period Protection',
        category: 'DOUBLE_ENTRY_BALANCE',
        description: 'Closed period verification',
        passed: false,
        expected: 'ACCOUNTING_PERIOD_CLOSED',
        actual: `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t14Start),
      });
    }

    // --- TEST 15: Concurrency Mutex & Non-Negative Integrity ---
    const t15Start = performance.now();
    try {
      const parallelPromises: Promise<any>[] = [];
      const testWallet = `test_conc_${Date.now()}`;
      await financialAccountRepository.findOrCreateForWallet(testWallet, 'Concurrency Wallet', 500000);

      // Launch 5 parallel debit journals of 100k each
      for (let i = 0; i < 5; i++) {
        parallelPromises.push(
          ledgerPostingService.postJournal({
            journalType: JournalType.PAYMENT,
            referenceType: 'TEST_CONCURRENCY',
            referenceId: `REF_T15_${i}_${Date.now()}`,
            description: `Parallel Debit #${i + 1}`,
            idempotencyKey: `idem_t15_${i}_${Date.now()}`,
            createdBy: 'TEST_RUNNER',
            entries: [
              { accountCodeOrId: `USER_WALLET:${testWallet}`, entryType: EntryType.DEBIT, amount: 100000 },
              { accountCodeOrId: SystemAccountCode.PROVIDER_PAYABLE, entryType: EntryType.CREDIT, amount: 100000 },
            ],
          })
        );
      }

      await Promise.all(parallelPromises);
      const finalAcc = await financialAccountRepository.findByWalletId(testWallet);
      const passed = finalAcc?.balance === 0; // 500k - (5 * 100k) = 0

      results.push({
        id: 'T15',
        scenario: 'Concurrency Mutex Protection',
        category: 'CONCURRENCY',
        description: '5 parallel atomic postings on same wallet executed without race conditions',
        passed,
        expected: '0 IDR Final Balance',
        actual: `${finalAcc?.balance?.toLocaleString()} IDR`,
        durationMs: Math.round(performance.now() - t15Start),
      });
    } catch (err: any) {
      results.push({
        id: 'T15',
        scenario: 'Concurrency Mutex Protection',
        category: 'CONCURRENCY',
        description: 'Parallel posting stress test',
        passed: false,
        expected: '0 IDR',
        actual: `Error: ${err.message}`,
        durationMs: Math.round(performance.now() - t15Start),
      });
    }

    const passedCount = results.filter(r => r.passed).length;
    const failedCount = results.length - passedCount;

    return {
      timestamp: new Date().toISOString(),
      totalTests: results.length,
      passedCount,
      failedCount,
      results,
    };
  }
}

export const doubleEntryTestSuiteService = new DoubleEntryTestSuiteService();
