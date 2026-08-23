import { transactionRepository } from '../../repositories/transaction.repository';
import { transactionStateMachine } from './transaction-state-machine';
import { Transaction, TransactionStatus, TransactionEventType } from '../../types/transaction';
import { ledgerPostingService } from '../ledger/ledger-posting.service';
import {
  JournalType,
  SystemAccountCode,
  EntryType,
} from '../../types/double-entry';
import { financialAccountRepository } from '../../repositories/financial-account.repository';
import { ApiError } from '../../utils/errors/api-error';
import { logger } from '../../utils/logger/logger';

export interface RefundRequestInput {
  transactionId: string;
  amount: number;              // Refund amount in minor units (IDR)
  reason: string;
  requestedBy: string;
  actorType?: 'ADMIN' | 'USER' | 'SYSTEM';
  idempotencyKey?: string;
}

export interface RefundResult {
  success: boolean;
  transactionId: string;
  refundedAmountThisTime: number;
  totalRefundedAmount: number;
  remainingAmount: number;
  newStatus: TransactionStatus;
  journalId?: string;
  message: string;
}

export class TransactionRefundService {
  /**
   * Process Partial or Full Refund with Double-Entry Ledger Posting
   */
  async processRefund(input: RefundRequestInput): Promise<RefundResult> {
    if (input.amount <= 0) {
      throw ApiError.badRequest('Nominal refund harus lebih besar dari Rp 0');
    }

    // 1. Concurrency lock
    const unlock = await transactionRepository.acquireLock(input.transactionId);

    try {
      const trx = await transactionRepository.findById(input.transactionId);
      if (!trx) {
        throw ApiError.notFound(`Transaksi ${input.transactionId} tidak ditemukan`);
      }

      // Check current status
      if (trx.status !== TransactionStatus.SUCCESS && trx.status !== TransactionStatus.PARTIALLY_REFUNDED) {
        throw new ApiError(
          400,
          'INVALID_REFUND_STATE',
          `Hanya transaksi dengan status SUCCESS atau PARTIALLY_REFUNDED yang dapat di-refund. Status saat ini: ${trx.status}`
        );
      }

      const currentRefunded = trx.refundedAmount || 0;
      const remainingAmount = trx.amount - currentRefunded;

      // Validate Refund Capacity
      if (input.amount > remainingAmount) {
        throw new ApiError(
          400,
          'REFUND_AMOUNT_EXCEEDS_REMAINING',
          `Nominal refund (Rp ${input.amount.toLocaleString('id-ID')}) melebihi sisa dana yang dapat di-refund (Rp ${remainingAmount.toLocaleString('id-ID')}).`,
          { requested: input.amount, remaining: remainingAmount, originalAmount: trx.amount }
        );
      }

      const newTotalRefunded = currentRefunded + input.amount;
      const targetStatus =
        newTotalRefunded >= trx.amount
          ? TransactionStatus.REFUNDED
          : TransactionStatus.PARTIALLY_REFUNDED;

      // 2. Perform Double-Entry Ledger Posting for the refund
      let journalId = '';
      try {
        const userWalletAccount = await financialAccountRepository.findOrCreateForWallet(
          `wal_${trx.userId}`,
          `Dompet User ${trx.userId}`,
          0
        );

        const refundRef = `REFUND_${trx.transactionId}_${Date.now()}`;
        const journal = await ledgerPostingService.postJournal({
          journalType: JournalType.REFUND,
          referenceType: 'TRANSACTION_REFUND',
          referenceId: refundRef,
          description: `Refund Transaksi ${trx.transactionId}: ${input.reason}`,
          idempotencyKey: input.idempotencyKey || `idem_${refundRef}`,
          createdBy: input.requestedBy,
          entries: [
            // Debit: Refund Payable / Platform Revenue
            {
              accountCodeOrId: SystemAccountCode.REFUND_PAYABLE,
              entryType: EntryType.DEBIT,
              amount: input.amount,
              description: `Pengembalian dana untuk transaksi ${trx.transactionId}`,
            },
            // Credit: User Wallet Account (Balance restored)
            {
              accountCodeOrId: userWalletAccount.accountCode,
              entryType: EntryType.CREDIT,
              amount: input.amount,
              description: `Kredit saldo refund transaksi ${trx.transactionId}`,
            },
          ],
        });
        journalId = journal.journalNumber;
      } catch (ledgerErr) {
        logger.error('Failed to post Double-Entry refund journal', { error: ledgerErr, transactionId: trx.transactionId });
        throw new ApiError(500, 'LEDGER_REFUND_FAILED', 'Gagal memposting jurnal akuntansi double-entry untuk refund');
      }

      // 3. Apply state transition
      const { updatedFields } = await transactionStateMachine.transition(trx, targetStatus, {
        message: `Refund sebesar Rp ${input.amount.toLocaleString('id-ID')} diproses. Alasan: ${input.reason}. Jurnal: ${journalId}`,
        source: 'REFUND_ENGINE',
        actorType: input.actorType || 'ADMIN',
        actorId: input.requestedBy,
        eventType:
          targetStatus === TransactionStatus.REFUNDED
            ? TransactionEventType.REFUND_COMPLETED
            : TransactionEventType.REFUND_REQUESTED,
        metadata: {
          refundAmount: input.amount,
          totalRefunded: newTotalRefunded,
          remainingAmount: trx.amount - newTotalRefunded,
          reason: input.reason,
          journalId,
        },
      });

      // 4. Update transaction table
      await transactionRepository.update(trx.id, {
        ...updatedFields,
        refundedAmount: newTotalRefunded,
      });

      return {
        success: true,
        transactionId: trx.transactionId,
        refundedAmountThisTime: input.amount,
        totalRefundedAmount: newTotalRefunded,
        remainingAmount: trx.amount - newTotalRefunded,
        newStatus: targetStatus,
        journalId,
        message: `Refund berhasil diproses (${targetStatus})`,
      };
    } finally {
      unlock();
    }
  }
}

export const transactionRefundService = new TransactionRefundService();
