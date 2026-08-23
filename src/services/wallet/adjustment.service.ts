import { adjustmentRepository } from '../../repositories/adjustment.repository';
import { walletService } from './wallet.service';
import { WalletAdjustment, AdjustmentStatus, LedgerReferenceType } from '../../types/wallet';
import { ApiError } from '../../utils/errors/api-error';
import { auditLogService } from '../audit/audit-log.service';

export interface CreateAdjustmentInput {
  walletId: string;
  userId: string;
  amount: number;
  direction: 'CREDIT' | 'DEBIT';
  reasonCode: string; // RECONCILIATION_CORRECTION, GOODWILL_CREDIT, FRAUD_REVERSAL, CHARGEBACK, SYSTEM_GLITCH_FIX
  reason: string;
  referenceId: string;
  makerUserId: string;
  makerName: string;
  idempotencyKey?: string;
}

export class AdjustmentService {
  /**
   * Proposes a new manual financial adjustment (Maker role)
   */
  async requestAdjustment(input: CreateAdjustmentInput): Promise<WalletAdjustment> {
    const minorAmount = Math.round(input.amount);
    if (minorAmount <= 0) throw ApiError.badRequest('Nominal adjustment harus lebih besar dari 0');
    if (!input.reason.trim()) throw ApiError.badRequest('Alasan penyesuaian wajib diisi secara lengkap untuk kepatuhan audit');

    const idemKey = input.idempotencyKey || `idem_adj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const existing = await adjustmentRepository.findByIdempotencyKey(idemKey);
    if (existing) return existing;

    const adjustment = await adjustmentRepository.create({
      walletId: input.walletId,
      userId: input.userId,
      amount: minorAmount,
      direction: input.direction,
      reasonCode: input.reasonCode,
      reason: input.reason,
      referenceId: input.referenceId,
      makerUserId: input.makerUserId,
      makerName: input.makerName,
      status: AdjustmentStatus.REQUESTED,
      idempotencyKey: idemKey,
    });

    await auditLogService.recordEvent({
      actorUserId: input.makerUserId,
      actorName: input.makerName,
      action: 'WALLET_ADJUSTMENT_CREATED',
      resource: 'wallet_adjustments',
      resourceId: adjustment.id,
      status: 'SUCCESS',
      description: `Pengajuan koreksi saldo ${input.direction} Rp${minorAmount.toLocaleString('id-ID')} (${input.reasonCode}: ${input.reason}). Menunggu persetujuan Checker.`,
    });

    return adjustment;
  }

  /**
   * Approves and posts the adjustment to the immutable ledger (Checker role)
   */
  async approveAndPost(
    adjustmentId: string,
    checkerUserId: string,
    checkerName: string,
    checkerNotes?: string
  ): Promise<WalletAdjustment> {
    const adj = await adjustmentRepository.findById(adjustmentId);
    if (!adj) throw ApiError.notFound('Data adjustment tidak ditemukan');
    if (adj.status !== AdjustmentStatus.REQUESTED) {
      throw ApiError.badRequest(`Adjustment berstatus ${adj.status} dan tidak dapat disetujui.`);
    }

    // Maker-Checker Separation of Duties: Checker cannot be the same person as Maker
    if (adj.makerUserId === checkerUserId) {
      throw ApiError.forbidden('Prinsip Pemisahan Tugas (Maker-Checker): Pembuat pengajuan tidak boleh menyetujui transaksinya sendiri.');
    }

    // Execute financial operation
    let result;
    if (adj.direction === 'CREDIT') {
      result = await walletService.credit(
        adj.userId,
        adj.amount,
        LedgerReferenceType.ADJUSTMENT,
        adj.referenceId,
        `Penyesuaian Saldo (${adj.reasonCode}): ${adj.reason}`,
        {
          idempotencyKey: `exec_${adj.idempotencyKey}`,
          actorUserId: checkerUserId,
          actorName: checkerName,
        }
      );
    } else {
      result = await walletService.debit(
        adj.userId,
        adj.amount,
        LedgerReferenceType.ADJUSTMENT,
        adj.referenceId,
        `Penyesuaian Saldo Debit (${adj.reasonCode}): ${adj.reason}`,
        {
          idempotencyKey: `exec_${adj.idempotencyKey}`,
          actorUserId: checkerUserId,
          actorName: checkerName,
        }
      );
    }

    const updated = await adjustmentRepository.update(adj.id, {
      status: AdjustmentStatus.POSTED,
      checkerUserId,
      checkerName,
      checkerNotes,
      ledgerTransactionId: result.transactionId,
      reviewedAt: new Date().toISOString(),
      postedAt: new Date().toISOString(),
    });

    await auditLogService.recordEvent({
      actorUserId: checkerUserId,
      actorName: checkerName,
      action: 'WALLET_ADJUSTMENT_POSTED',
      resource: 'wallet_adjustments',
      resourceId: adj.id,
      status: 'SUCCESS',
      description: `Adjustment ${adj.direction} Rp${adj.amount.toLocaleString('id-ID')} disetujui dan dibukukan ke ledger (Tx: #${result.transactionId}).`,
    });

    return updated;
  }

  /**
   * Rejects proposed adjustment
   */
  async rejectAdjustment(
    adjustmentId: string,
    checkerUserId: string,
    checkerName: string,
    reason: string
  ): Promise<WalletAdjustment> {
    const adj = await adjustmentRepository.findById(adjustmentId);
    if (!adj) throw ApiError.notFound('Data adjustment tidak ditemukan');
    if (adj.status !== AdjustmentStatus.REQUESTED) {
      throw ApiError.badRequest(`Adjustment berstatus ${adj.status}`);
    }

    const updated = await adjustmentRepository.update(adj.id, {
      status: AdjustmentStatus.REJECTED,
      checkerUserId,
      checkerName,
      checkerNotes: reason,
      reviewedAt: new Date().toISOString(),
    });

    await auditLogService.recordEvent({
      actorUserId: checkerUserId,
      actorName: checkerName,
      action: 'WALLET_ADJUSTMENT_REJECTED',
      resource: 'wallet_adjustments',
      resourceId: adj.id,
      status: 'SUCCESS',
      description: `Pengajuan penyesuaian saldo Rp${adj.amount.toLocaleString('id-ID')} ditolak. Alasan: ${reason}`,
    });

    return updated;
  }

  async getAdjustments() {
    return adjustmentRepository.findMany();
  }
}

export const adjustmentService = new AdjustmentService();
