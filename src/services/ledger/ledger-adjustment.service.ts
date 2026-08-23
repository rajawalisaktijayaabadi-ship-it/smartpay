import {
  DoubleEntryAdjustmentRequest,
  AdjustmentReasonCode,
  JournalType,
  EntryType,
  SystemAccountCode,
} from '../../types/double-entry';
import { doubleEntryAdjustmentRepository } from '../../repositories/double-entry-adjustment.repository';
import { ledgerPostingService } from './ledger-posting.service';
import { auditLogRepository } from '../../repositories/audit-log.repository';
import { ApiError } from '../../utils/errors/api-error';

export class LedgerAdjustmentService {
  async requestAdjustment(input: {
    sourceAccountCode: string;
    targetAccountCode: string;
    amount: number;
    currency?: string;
    reasonCode: AdjustmentReasonCode;
    reason: string;
    referenceId: string;
    makerUserId: string;
    makerName: string;
  }): Promise<DoubleEntryAdjustmentRequest> {
    if (input.amount <= 0) {
      throw ApiError.badRequest('INVALID_AMOUNT: Jumlah penyesuaian (adjustment) harus lebih besar dari 0.');
    }

    if (!input.reason || input.reason.trim().length < 5) {
      throw ApiError.badRequest('REASON_REQUIRED: Wajib mencantumkan alasan penyesuaian finansial yang jelas.');
    }

    const adjustmentNumber = doubleEntryAdjustmentRepository.generateAdjustmentNumber();

    const request = await doubleEntryAdjustmentRepository.create({
      adjustmentNumber,
      sourceAccountCode: input.sourceAccountCode || SystemAccountCode.SUSPENSE,
      targetAccountCode: input.targetAccountCode,
      amount: Math.round(input.amount),
      currency: input.currency || 'IDR',
      reasonCode: input.reasonCode,
      reason: input.reason,
      referenceId: input.referenceId,
      makerUserId: input.makerUserId,
      makerName: input.makerName,
      status: 'REQUESTED',
    });

    await auditLogRepository.create({
      userId: input.makerUserId,
      action: 'LEDGER_ADJUSTMENT_CREATED',
      entityType: 'ADJUSTMENT',
      entityId: request.id,
      newValues: {
        adjustmentNumber: request.adjustmentNumber,
        source: request.sourceAccountCode,
        target: request.targetAccountCode,
        amount: request.amount,
        reason: request.reason,
      },
    });

    return request;
  }

  async approveAdjustment(input: {
    adjustmentId: string;
    checkerUserId: string;
    checkerName: string;
  }): Promise<{ adjustment: DoubleEntryAdjustmentRequest; journalId: string }> {
    const adj = await doubleEntryAdjustmentRepository.findById(input.adjustmentId);
    if (!adj) {
      throw ApiError.notFound(`ADJUSTMENT_NOT_FOUND: Permintaan penyesuaian '${input.adjustmentId}' tidak ditemukan.`);
    }

    if (adj.status !== 'REQUESTED') {
      throw ApiError.badRequest(`INVALID_STATUS: Penyesuaian sudah berstatus ${adj.status}.`);
    }

    // Strict Maker-Checker Principle (Separation of Duties)
    if (adj.makerUserId === input.checkerUserId) {
      throw ApiError.badRequest('MAKER_CHECKER_VIOLATION: Pembuat penyesuaian (Maker) dilarang menyetujui (Approve) permohonannya sendiri.');
    }

    // Create balanced double-entry adjustment journal
    // Debit: source account (e.g. SUSPENSE or EXPENSE)
    // Credit: target account (e.g. USER_WALLET)
    const idempotencyKey = `idem_adj_${adj.adjustmentNumber}`;

    const journal = await ledgerPostingService.postJournal({
      journalType: JournalType.ADJUSTMENT,
      referenceType: 'ADJUSTMENT',
      referenceId: adj.adjustmentNumber,
      description: `[ADJUSTMENT] ${adj.reasonCode}: ${adj.reason}`,
      currency: adj.currency,
      idempotencyKey,
      createdBy: input.checkerUserId,
      actorRole: 'FINANCE_CHECKER',
      sourceChannel: 'ADMIN',
      entries: [
        {
          accountCodeOrId: adj.sourceAccountCode,
          entryType: EntryType.DEBIT,
          amount: adj.amount,
          description: `Debit Penyesuaian (${adj.reasonCode})`,
        },
        {
          accountCodeOrId: adj.targetAccountCode,
          entryType: EntryType.CREDIT,
          amount: adj.amount,
          description: `Kredit Penyesuaian ke Akun Tujuan`,
        },
      ],
      metadata: {
        adjustmentId: adj.id,
        adjustmentNumber: adj.adjustmentNumber,
        makerUserId: adj.makerUserId,
        checkerUserId: input.checkerUserId,
        reasonCode: adj.reasonCode,
      },
    });

    const updated = await doubleEntryAdjustmentRepository.update(adj.id, {
      status: 'APPROVED',
      checkerUserId: input.checkerUserId,
      checkerName: input.checkerName,
      approvedAt: new Date().toISOString(),
      journalId: journal.id,
    });

    await auditLogRepository.create({
      userId: input.checkerUserId,
      action: 'LEDGER_ADJUSTMENT_APPROVED',
      entityType: 'ADJUSTMENT',
      entityId: adj.id,
      newValues: {
        adjustmentNumber: adj.adjustmentNumber,
        journalId: journal.id,
        checkerUserId: input.checkerUserId,
      },
    });

    return {
      adjustment: updated,
      journalId: journal.id,
    };
  }

  async rejectAdjustment(input: {
    adjustmentId: string;
    checkerUserId: string;
    checkerName: string;
    reason: string;
  }): Promise<DoubleEntryAdjustmentRequest> {
    const adj = await doubleEntryAdjustmentRepository.findById(input.adjustmentId);
    if (!adj) {
      throw ApiError.notFound(`ADJUSTMENT_NOT_FOUND: Permintaan penyesuaian '${input.adjustmentId}' tidak ditemukan.`);
    }

    if (adj.status !== 'REQUESTED') {
      throw ApiError.badRequest(`INVALID_STATUS: Penyesuaian sudah berstatus ${adj.status}.`);
    }

    const updated = await doubleEntryAdjustmentRepository.update(adj.id, {
      status: 'REJECTED',
      checkerUserId: input.checkerUserId,
      checkerName: input.checkerName,
      reason: `${adj.reason} [Ditolak: ${input.reason}]`,
    });

    await auditLogRepository.create({
      userId: input.checkerUserId,
      action: 'LEDGER_ADJUSTMENT_REJECTED',
      entityType: 'ADJUSTMENT',
      entityId: adj.id,
      newValues: {
        adjustmentNumber: adj.adjustmentNumber,
        checkerUserId: input.checkerUserId,
        rejectionReason: input.reason,
      },
    });

    return updated;
  }
}

export const ledgerAdjustmentService = new LedgerAdjustmentService();
