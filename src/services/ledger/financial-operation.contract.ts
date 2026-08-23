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

/**
 * Standard Financial Operation Contract
 * Used across Payment Gateway, PPOB, Commission, Cashback, Withdrawal, etc.
 */
export interface IFinancialOperation<TInput, TOutput> {
  validate(input: TInput): Promise<void>;
  prepare(input: TInput): Promise<PostJournalInput>;
  post(journalInput: PostJournalInput): Promise<Journal>;
  commit(journal: Journal, input: TInput): Promise<TOutput>;
  audit(journal: Journal, output: TOutput): Promise<void>;
  execute(input: TInput): Promise<TOutput>;
}

export abstract class BaseFinancialOperation<TInput, TOutput> implements IFinancialOperation<TInput, TOutput> {
  abstract validate(input: TInput): Promise<void>;
  abstract prepare(input: TInput): Promise<PostJournalInput>;
  abstract commit(journal: Journal, input: TInput): Promise<TOutput>;
  abstract audit(journal: Journal, output: TOutput): Promise<void>;

  async post(journalInput: PostJournalInput): Promise<Journal> {
    const { ledgerPostingService } = await import('./ledger-posting.service');
    return ledgerPostingService.postJournal(journalInput);
  }

  async execute(input: TInput): Promise<TOutput> {
    await this.validate(input);
    const journalInput = await this.prepare(input);
    const journal = await this.post(journalInput);
    const output = await this.commit(journal, input);
    await this.audit(journal, output);
    return output;
  }
}
