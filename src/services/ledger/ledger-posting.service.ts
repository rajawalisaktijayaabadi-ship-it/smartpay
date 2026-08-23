import {
  PostJournalInput,
  Journal,
  JournalType,
  JournalStatus,
  LedgerTransaction,
  LedgerEntry,
  EntryType,
  FinancialAccount,
  FinancialAccountType,
  AccountStatus,
  OwnerType,
} from '../../types/double-entry';
import { journalRepository } from '../../repositories/journal.repository';
import { ledgerTransactionRepository } from '../../repositories/ledger-transaction.repository';
import { ledgerEntryRepository } from '../../repositories/ledger-entry.repository';
import { financialAccountRepository } from '../../repositories/financial-account.repository';
import { accountBalanceRepository } from '../../repositories/account-balance.repository';
import { accountingPeriodRepository } from '../../repositories/accounting-period.repository';
import { walletRepository } from '../../repositories/wallet.repository';
import { auditLogRepository } from '../../repositories/audit-log.repository';
import { securityEventRepository } from '../../repositories/security-event.repository';
import { ApiError } from '../../utils/errors/api-error';

export class LedgerPostingService {
  private activeLocks: Set<string> = new Set();

  /**
   * Acquire atomic lock on accounts to prevent concurrency race conditions
   */
  private async acquireLock(accountIds: string[]): Promise<void> {
    const sorted = [...accountIds].sort();
    let attempts = 0;
    while (attempts < 50) {
      const isFree = sorted.every(id => !this.activeLocks.has(id));
      if (isFree) {
        sorted.forEach(id => this.activeLocks.add(id));
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 10 + Math.random() * 20));
      attempts++;
    }
    throw ApiError.badRequest('LOCK_TIMEOUT: Gagal mengunci akun finansial karena transaksi konkuren.');
  }

  private releaseLock(accountIds: string[]): void {
    accountIds.forEach(id => this.activeLocks.delete(id));
  }

  /**
   * Main Atomic Double-Entry Journal Posting Engine
   * Validates: Debit = Credit, Min 2 entries, Active period, Account status, Idempotency, etc.
   */
  async postJournal(input: PostJournalInput): Promise<Journal> {
    // 1. Idempotency Check
    const existing = await journalRepository.findByIdempotencyKey(input.idempotencyKey);
    if (existing) {
      return existing;
    }

    if (!input.entries || input.entries.length < 2) {
      throw ApiError.badRequest('MINIMUM_TWO_ENTRIES: Jurnal wajib memiliki minimal 2 entri (1 Debit & 1 Credit).');
    }

    // 2. Validate Accounting Period
    const activePeriod = await accountingPeriodRepository.getActivePeriod();
    if (!activePeriod) {
      throw ApiError.badRequest('ACCOUNTING_PERIOD_CLOSED: Tidak ada periode akuntansi aktif yang terbuka.');
    }

    // 3. Resolve and Validate Financial Accounts
    const resolvedEntries: Array<{
      account: FinancialAccount;
      entryType: EntryType;
      amount: number;
      description: string;
      metadata?: Record<string, unknown>;
    }> = [];

    const currency = input.currency || 'IDR';
    let totalDebit = 0;
    let totalCredit = 0;
    let debitCount = 0;
    let creditCount = 0;

    for (const draft of input.entries) {
      if (draft.amount <= 0 || !Number.isFinite(draft.amount)) {
        throw ApiError.badRequest('INVALID_AMOUNT: Jumlah nilai nominal per entri harus berupa integer positif (> 0).');
      }

      const amountInt = Math.round(draft.amount);

      let acc = await financialAccountRepository.findByCode(draft.accountCodeOrId);
      if (!acc) {
        acc = await financialAccountRepository.findById(draft.accountCodeOrId);
      }
      if (!acc && draft.accountCodeOrId.startsWith('USER_WALLET:')) {
        const walletId = draft.accountCodeOrId.replace('USER_WALLET:', '');
        acc = await financialAccountRepository.findOrCreateForWallet(walletId);
      }

      if (!acc) {
        throw ApiError.badRequest(`ACCOUNT_NOT_FOUND: Akun finansial '${draft.accountCodeOrId}' tidak ditemukan.`);
      }

      if (acc.status === AccountStatus.LOCKED) {
        throw ApiError.badRequest(`ACCOUNT_LOCKED: Akun finansial '${acc.accountCode}' (${acc.accountName}) sedang dikunci.`);
      }

      if (acc.status === AccountStatus.CLOSED) {
        throw ApiError.badRequest(`ACCOUNT_CLOSED: Akun finansial '${acc.accountCode}' (${acc.accountName}) sudah ditutup.`);
      }

      if (acc.currency !== currency) {
        throw ApiError.badRequest(`INVALID_CURRENCY: Mata uang akun '${acc.currency}' tidak sesuai dengan jurnal '${currency}'.`);
      }

      if (draft.entryType === EntryType.DEBIT) {
        totalDebit += amountInt;
        debitCount++;
      } else if (draft.entryType === EntryType.CREDIT) {
        totalCredit += amountInt;
        creditCount++;
      } else {
        throw ApiError.badRequest(`INVALID_ENTRY_TYPE: Tipe entri harus DEBIT atau CREDIT.`);
      }

      resolvedEntries.push({
        account: acc,
        entryType: draft.entryType,
        amount: amountInt,
        description: draft.description || input.description,
        metadata: draft.metadata,
      });
    }

    // 4. Validate Min 1 Debit and 1 Credit
    if (debitCount === 0 || creditCount === 0) {
      throw ApiError.badRequest('MINIMUM_TWO_ENTRIES: Jurnal wajib memiliki minimal satu baris Debit dan satu baris Credit.');
    }

    // 5. CRITICAL: Total Debit must strictly equal Total Credit!
    if (totalDebit !== totalCredit) {
      await securityEventRepository.create({
        userId: input.createdBy,
        ipAddress: '127.0.0.1',
        userAgent: 'LedgerEngine',
        eventType: 'SUSPICIOUS_UNBALANCED_JOURNAL_ATTEMPT',
        severity: 'high' as any,
        status: 'investigating' as any,
        details: {
          totalDebit,
          totalCredit,
          difference: totalDebit - totalCredit,
          idempotencyKey: input.idempotencyKey,
        },
      });

      throw ApiError.badRequest(
        `JOURNAL_NOT_BALANCED: Total Debit (${totalDebit.toLocaleString()}) tidak sama dengan Total Credit (${totalCredit.toLocaleString()}). Selisih: ${Math.abs(totalDebit - totalCredit)}.`
      );
    }

    // 6. Acquire Mutex Locks on unique accounts
    const accountIds = Array.from(new Set(resolvedEntries.map(e => e.account.id)));
    await this.acquireLock(accountIds);

    try {
      const now = new Date().toISOString();
      const journalNumber = journalRepository.generateJournalNumber(input.journalType);
      const transactionNumber = ledgerTransactionRepository.generateTransactionNumber();

      // Create Journal
      const journal = await journalRepository.create({
        journalNumber,
        journalType: input.journalType,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        description: input.description,
        currency,
        status: JournalStatus.POSTED,
        idempotencyKey: input.idempotencyKey,
        createdBy: input.createdBy,
        postedAt: now,
        totalDebit,
        totalCredit,
        metadata: {
          actorRole: input.actorRole || 'SYSTEM',
          sourceChannel: input.sourceChannel || 'SYSTEM',
          ...input.metadata,
        },
      });

      // Create Ledger Transaction Header
      const ledgerTx = await ledgerTransactionRepository.create({
        journalId: journal.id,
        transactionNumber,
        transactionType: input.journalType,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        currency,
        totalAmount: totalDebit,
        status: JournalStatus.POSTED,
        idempotencyKey: `ltx_${input.idempotencyKey}`,
        postedAt: now,
        metadata: input.metadata,
      });

      // Process Entries & Calculate Balances Deterministically
      const createdEntries: LedgerEntry[] = [];

      for (let i = 0; i < resolvedEntries.length; i++) {
        const item = resolvedEntries[i];
        const acc = await financialAccountRepository.findById(item.account.id);
        if (!acc) continue;

        const balanceBefore = acc.balance;
        let balanceAfter = balanceBefore;

        // Normal balance mechanics
        if (
          acc.accountType === FinancialAccountType.ASSET ||
          acc.accountType === FinancialAccountType.EXPENSE
        ) {
          if (item.entryType === EntryType.DEBIT) {
            balanceAfter = balanceBefore + item.amount;
          } else {
            balanceAfter = balanceBefore - item.amount;
          }
        } else {
          // LIABILITY, EQUITY, REVENUE
          if (item.entryType === EntryType.CREDIT) {
            balanceAfter = balanceBefore + item.amount;
          } else {
            balanceAfter = balanceBefore - item.amount;
          }
        }

        // Create immutable entry
        const entry = await ledgerEntryRepository.create({
          ledgerTransactionId: ledgerTx.id,
          journalId: journal.id,
          financialAccountId: acc.id,
          accountCode: acc.accountCode,
          accountName: acc.accountName,
          accountType: acc.accountType,
          entryType: item.entryType,
          amount: item.amount,
          currency,
          sequence: i + 1,
          balanceBefore,
          balanceAfter,
          description: item.description,
          metadata: item.metadata,
        });

        createdEntries.push(entry);

        // Update Materialized Account Projection
        await financialAccountRepository.updateBalance(acc.id, balanceAfter);
        await accountBalanceRepository.upsert(acc.id, balanceAfter, currency, entry.id);

        // Synchronize Wallet Stored Balance if linked to a wallet
        if (acc.ownerType === OwnerType.WALLET && acc.ownerId) {
          await this.syncWalletBalance(acc.ownerId, balanceAfter);
        }
      }

      // Log Audit Event
      await auditLogRepository.create({
        userId: input.createdBy,
        action: 'LEDGER_JOURNAL_POSTED',
        entityType: 'JOURNAL',
        entityId: journal.id,
        newValues: {
          journalNumber: journal.journalNumber,
          journalType: journal.journalType,
          referenceId: journal.referenceId,
          totalDebit,
          totalCredit,
          entryCount: createdEntries.length,
        },
      });

      return {
        ...journal,
        entries: createdEntries,
      };
    } finally {
      this.releaseLock(accountIds);
    }
  }

  /**
   * Synchronizes Wallet projection with Ledger source of truth
   */
  private async syncWalletBalance(walletId: string, availableBalance: number): Promise<void> {
    try {
      const wallet = await walletRepository.findById(walletId);
      if (wallet) {
        await walletRepository.update(walletId, {
          availableBalance: Math.max(0, availableBalance),
          balance: Math.max(0, availableBalance),
        });
      }
    } catch {
      // Wallet sync error is non-fatal to ledger
    }
  }
}

export const ledgerPostingService = new LedgerPostingService();
