import {
  DoubleEntryReconciliationReport,
  AccountReconciliationCheck,
  FinancialAccountType,
} from '../../types/double-entry';
import { financialAccountRepository } from '../../repositories/financial-account.repository';
import { ledgerEntryRepository } from '../../repositories/ledger-entry.repository';
import { ledgerBalanceService } from './ledger-balance.service';
import { auditLogRepository } from '../../repositories/audit-log.repository';

export class LedgerReconciliationService {
  async runReconciliation(): Promise<DoubleEntryReconciliationReport> {
    const { data: accounts } = await financialAccountRepository.findAll({ limit: 500 });
    const { data: entries } = await ledgerEntryRepository.findAll({ limit: 10000 });

    let totalSystemDebits = 0;
    let totalSystemCredits = 0;

    entries.forEach(e => {
      if (e.entryType === 'DEBIT') totalSystemDebits += e.amount;
      if (e.entryType === 'CREDIT') totalSystemCredits += e.amount;
    });

    const accountChecks: AccountReconciliationCheck[] = [];
    let matchedCount = 0;
    let mismatchCount = 0;

    for (const acc of accounts) {
      const { totalDebits, totalCredits, calculatedBalance } = await ledgerBalanceService.calculateBalance(acc.id);
      const projectedBalance = acc.balance;
      const difference = calculatedBalance - projectedBalance;

      const isMatch = Math.abs(difference) === 0;
      if (isMatch) {
        matchedCount++;
      } else {
        mismatchCount++;
      }

      accountChecks.push({
        accountId: acc.id,
        accountCode: acc.accountCode,
        accountName: acc.accountName,
        accountType: acc.accountType,
        totalDebits,
        totalCredits,
        calculatedBalance,
        projectedBalance,
        difference,
        status: isMatch ? 'MATCHED' : 'MISMATCHED',
        lastEntryDate: acc.updatedAt,
      });
    }

    const trialBalanceDiff = Math.abs(totalSystemDebits - totalSystemCredits);
    const isTrialBalanceBalanced = trialBalanceDiff === 0;

    const report: DoubleEntryReconciliationReport = {
      timestamp: new Date().toISOString(),
      totalAccountsChecked: accounts.length,
      matchedCount,
      mismatchCount,
      totalSystemDebits,
      totalSystemCredits,
      isTrialBalanceBalanced,
      totalTrialBalanceDifference: trialBalanceDiff,
      accounts: accountChecks,
    };

    await auditLogRepository.create({
      userId: 'SYSTEM',
      action: 'LEDGER_BALANCE_RECONCILED',
      entityType: 'RECONCILIATION',
      entityId: `rec_${Date.now()}`,
      newValues: {
        totalAccountsChecked: report.totalAccountsChecked,
        matchedCount: report.matchedCount,
        mismatchCount: report.mismatchCount,
        isTrialBalanceBalanced: report.isTrialBalanceBalanced,
      },
    });

    return report;
  }
}

export const ledgerReconciliationService = new LedgerReconciliationService();
