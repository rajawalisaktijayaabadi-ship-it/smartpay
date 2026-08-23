import {
  ReverseJournalInput,
  Journal,
  JournalType,
  JournalStatus,
  EntryType,
  PostJournalEntryDraft,
} from '../../types/double-entry';
import { journalRepository } from '../../repositories/journal.repository';
import { ledgerEntryRepository } from '../../repositories/ledger-entry.repository';
import { ledgerPostingService } from './ledger-posting.service';
import { auditLogRepository } from '../../repositories/audit-log.repository';
import { ApiError } from '../../utils/errors/api-error';

export class LedgerReversalService {
  async reverseJournal(input: ReverseJournalInput): Promise<{
    originalJournal: Journal;
    reversalJournal: Journal;
  }> {
    const original = await journalRepository.findById(input.originalJournalId);
    if (!original) {
      throw ApiError.notFound(`JOURNAL_NOT_FOUND: Jurnal asli ID '${input.originalJournalId}' tidak ditemukan.`);
    }

    if (original.status === JournalStatus.REVERSED) {
      throw ApiError.badRequest('JOURNAL_ALREADY_REVERSED: Jurnal ini sudah dibalik (reversed) sebelumnya.');
    }

    if (original.status !== JournalStatus.POSTED) {
      throw ApiError.badRequest(`INVALID_JOURNAL_STATUS: Hanya jurnal berstatus POSTED yang dapat di-reverse. Status saat ini: ${original.status}.`);
    }

    const originalEntries = await ledgerEntryRepository.findByJournalId(original.id);
    if (!originalEntries || originalEntries.length === 0) {
      throw ApiError.badRequest('LEDGER_ENTRIES_NOT_FOUND: Entri pembukuan untuk jurnal asli tidak ditemukan.');
    }

    // Determine scale factor for partial reversal
    let scaleRatio = 1.0;
    if (input.partialAmount && input.partialAmount > 0) {
      const originalTotal = original.totalDebit || 0;
      if (input.partialAmount > originalTotal) {
        throw ApiError.badRequest(`INVALID_REVERSAL_AMOUNT: Nilai pembalikan (${input.partialAmount.toLocaleString()}) melebihi nilai transaksi jurnal asli (${originalTotal.toLocaleString()}).`);
      }
      scaleRatio = input.partialAmount / originalTotal;
    }

    // Invert Entries: DEBIT becomes CREDIT, CREDIT becomes DEBIT
    const invertedDrafts: PostJournalEntryDraft[] = originalEntries.map(entry => {
      const invertedType = entry.entryType === EntryType.DEBIT ? EntryType.CREDIT : EntryType.DEBIT;
      const reversalAmount = Math.round(entry.amount * scaleRatio);

      return {
        accountCodeOrId: entry.accountCode || entry.financialAccountId,
        entryType: invertedType,
        amount: reversalAmount,
        description: `[REVERSAL] Pembalikan untuk ${original.journalNumber}: ${input.reason}`,
        metadata: {
          originalEntryId: entry.id,
          originalType: entry.entryType,
        },
      };
    });

    const reversalIdemKey = input.idempotencyKey || `idem_rev_${original.id}_${Date.now()}`;

    // Post reversal journal atomically
    const reversalJournal = await ledgerPostingService.postJournal({
      journalType: JournalType.REVERSAL,
      referenceType: original.referenceType,
      referenceId: original.referenceId,
      description: `[REVERSAL] ${input.reason} (Ref: ${original.journalNumber})`,
      currency: original.currency,
      idempotencyKey: reversalIdemKey,
      createdBy: input.reversedBy,
      actorRole: 'FINANCE',
      sourceChannel: 'ADMIN',
      entries: invertedDrafts,
      metadata: {
        originalJournalId: original.id,
        originalJournalNumber: original.journalNumber,
        reason: input.reason,
        isPartial: scaleRatio < 1.0,
      },
    });

    // Mark original as REVERSED
    const now = new Date().toISOString();
    const updatedOriginal = await journalRepository.update(original.id, {
      status: JournalStatus.REVERSED,
      reversedAt: now,
      reversalJournalId: reversalJournal.id,
    });

    // Link original ID on reversal journal
    await journalRepository.update(reversalJournal.id, {
      originalJournalId: original.id,
    });

    // Audit Event
    await auditLogRepository.create({
      userId: input.reversedBy,
      action: 'LEDGER_REVERSAL_CREATED',
      entityType: 'JOURNAL',
      entityId: reversalJournal.id,
      newValues: {
        originalJournalId: original.id,
        originalJournalNumber: original.journalNumber,
        reversalJournalNumber: reversalJournal.journalNumber,
        reason: input.reason,
      },
    });

    return {
      originalJournal: updatedOriginal,
      reversalJournal,
    };
  }
}

export const ledgerReversalService = new LedgerReversalService();
