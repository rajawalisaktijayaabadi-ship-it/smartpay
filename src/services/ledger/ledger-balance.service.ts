import {
  FinancialAccount,
  FinancialAccountType,
  EntryType,
  AccountBalanceProjection,
} from '../../types/double-entry';
import { financialAccountRepository } from '../../repositories/financial-account.repository';
import { ledgerEntryRepository } from '../../repositories/ledger-entry.repository';
import { accountBalanceRepository } from '../../repositories/account-balance.repository';
import { ApiError } from '../../utils/errors/api-error';

export class LedgerBalanceService {
  /**
   * Computes the deterministic balance directly from the immutable ledger entries.
   * ASSET & EXPENSE accounts have DEBIT normal balance: Balance = Total Debits - Total Credits
   * LIABILITY, EQUITY & REVENUE accounts have CREDIT normal balance: Balance = Total Credits - Total Debits
   */
  async calculateBalance(accountId: string): Promise<{
    accountId: string;
    accountCode: string;
    accountName: string;
    accountType: FinancialAccountType;
    totalDebits: number;
    totalCredits: number;
    calculatedBalance: number;
  }> {
    const account = await financialAccountRepository.findById(accountId);
    if (!account) {
      throw ApiError.notFound(`Financial account '${accountId}' not found`);
    }

    const entries = await ledgerEntryRepository.findByAccountId(accountId);

    let totalDebits = 0;
    let totalCredits = 0;

    entries.forEach(e => {
      if (e.entryType === EntryType.DEBIT) {
        totalDebits += e.amount;
      } else if (e.entryType === EntryType.CREDIT) {
        totalCredits += e.amount;
      }
    });

    let calculatedBalance = 0;
    if (
      account.accountType === FinancialAccountType.ASSET ||
      account.accountType === FinancialAccountType.EXPENSE
    ) {
      calculatedBalance = totalDebits - totalCredits;
    } else {
      // LIABILITY, EQUITY, REVENUE
      calculatedBalance = totalCredits - totalDebits;
    }

    return {
      accountId: account.id,
      accountCode: account.accountCode,
      accountName: account.accountName,
      accountType: account.accountType,
      totalDebits,
      totalCredits,
      calculatedBalance,
    };
  }

  /**
   * Returns current projected balance for a financial account, creating or fetching projection
   */
  async getAccountBalance(accountId: string): Promise<number> {
    const account = await financialAccountRepository.findById(accountId);
    if (!account) {
      throw ApiError.notFound(`Financial account '${accountId}' not found`);
    }
    return account.balance;
  }

  /**
   * Recalculates balance from raw ledger entries and synchronizes projection
   */
  async recalculateBalance(accountId: string): Promise<number> {
    const { calculatedBalance } = await this.calculateBalance(accountId);
    await financialAccountRepository.updateBalance(accountId, calculatedBalance);
    await accountBalanceRepository.upsert(accountId, calculatedBalance);
    return calculatedBalance;
  }

  /**
   * Gets balance for a specific wallet through its linked financial account
   */
  async getWalletBalance(walletId: string): Promise<number> {
    const account = await financialAccountRepository.findByWalletId(walletId);
    if (!account) {
      return 0;
    }
    return account.balance;
  }
}

export const ledgerBalanceService = new LedgerBalanceService();
