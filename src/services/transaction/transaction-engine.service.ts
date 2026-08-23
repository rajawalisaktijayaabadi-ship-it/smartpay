import { transactionRepository } from '../../repositories/transaction.repository';
import { transactionAttemptRepository } from '../../repositories/transaction-attempt.repository';
import { transactionLogRepository } from '../../repositories/transaction-log.repository';
import { transactionStateMachine } from './transaction-state-machine';
import { transactionIdempotencyService } from './transaction-idempotency.service';
import { transactionRetryService } from './transaction-retry.service';
import { transactionTimeoutService } from './transaction-timeout.service';
import { transactionRefundService, RefundRequestInput, RefundResult } from './transaction-refund.service';
import { transactionRecoveryService } from './transaction-recovery.service';
import { providerAdapterFactory } from './provider-adapters/provider-adapter.factory';
import {
  Transaction,
  TransactionStatus,
  TransactionType,
  ServiceType,
  TransactionEventType,
  TransactionQueryParams,
  TransactionReceipt,
  TransactionMetrics,
  TransactionTimelineStep,
} from '../../types/transaction';
import { PaymentMethodType } from '../../constants/payment-status';
import { TRANSACTION_STATUS_LABELS } from '../../constants/transaction-status';
import { ledgerPostingService } from '../ledger/ledger-posting.service';
import { JournalType, SystemAccountCode, EntryType } from '../../types/double-entry';
import { financialAccountRepository } from '../../repositories/financial-account.repository';
import { ApiError } from '../../utils/errors/api-error';
import { logger } from '../../utils/logger/logger';
import { PaginationParams, PaginationMeta } from '../../types/common';

export interface CreateTransactionContract {
  orderId?: string;
  userId: string;
  merchantId?: string;
  resellerId?: string;
  agentId?: string;
  transactionType: TransactionType;
  serviceType: ServiceType;
  amount: number;              // Exact integer minor units
  feeAmount?: number;
  discountAmount?: number;
  cashbackAmount?: number;
  commissionAmount?: number;
  paymentMethod?: PaymentMethodType | string;
  paymentReference?: string;
  providerId?: string;
  productCode?: string;
  productName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAccountNo?: string;
  idempotencyKey?: string;
  maxAttempts?: number;
  metadata?: Record<string, unknown>;
}

export class TransactionEngineService {
  /**
   * 1. Create Transaction (Idempotent Orchestration Layer)
   */
  async createTransaction(input: CreateTransactionContract): Promise<Transaction> {
    if (input.amount <= 0) {
      throw ApiError.badRequest('Nominal transaksi harus lebih besar dari Rp 0');
    }

    const idemKey = input.idempotencyKey || `idem_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    // Check Idempotency Store
    const existingIdem = await transactionIdempotencyService.checkIdempotency(
      'TRANSACTION_CREATE',
      idemKey,
      input
    );
    if (existingIdem) {
      logger.info('Idempotent transaction creation hit, returning existing record', { idemKey, resourceId: existingIdem.resourceId });
      const existingTrx = await transactionRepository.findByTransactionId(existingIdem.resourceId);
      if (existingTrx) return existingTrx;
    }

    const feeAmount = input.feeAmount || 0;
    const discountAmount = input.discountAmount || 0;
    const cashbackAmount = input.cashbackAmount || 0;
    const commissionAmount = input.commissionAmount || 0;
    const totalAmount = Math.max(0, input.amount + feeAmount - discountAmount);

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomHex = Math.random().toString(36).substring(2, 10).toUpperCase();
    const transactionId = `TRX-${dateStr}-${randomHex}`;
    const orderId = input.orderId || `ORD-${dateStr}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const createdTrx = await transactionRepository.create({
      transactionId,
      orderId,
      userId: input.userId,
      merchantId: input.merchantId,
      resellerId: input.resellerId,
      agentId: input.agentId,
      transactionType: input.transactionType,
      serviceType: input.serviceType,
      status: TransactionStatus.INITIATED,
      amount: input.amount,
      feeAmount,
      discountAmount,
      cashbackAmount,
      commissionAmount,
      totalAmount,
      refundedAmount: 0,
      currency: 'IDR',
      paymentMethod: input.paymentMethod,
      paymentReference: input.paymentReference,
      providerId: input.providerId || 'IAK',
      productCode: input.productCode,
      productName: input.productName,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail,
      customerAccountNo: input.customerAccountNo,
      idempotencyKey: idemKey,
      attemptCount: 0,
      maxAttempts: input.maxAttempts || 3,
      expiresAt: transactionTimeoutService.calculateExpiryTimestamp(30),
      metadata: input.metadata || {},
    });

    // Save Idempotency
    await transactionIdempotencyService.saveResult(
      'TRANSACTION_CREATE',
      idemKey,
      input,
      201,
      { transactionId, orderId },
      'TRANSACTION',
      transactionId
    );

    // Initial Append-Only Log
    await transactionLogRepository.append({
      transactionId,
      eventType: TransactionEventType.TRANSACTION_CREATED,
      newStatus: TransactionStatus.INITIATED,
      message: `Transaksi dibuat [${input.serviceType} / ${input.transactionType}] senilai Rp ${input.amount.toLocaleString('id-ID')}`,
      source: 'TRANSACTION_ENGINE',
      actorType: 'USER',
      actorId: input.userId,
      metadata: { orderId, amount: input.amount, totalAmount },
    });

    logger.info('Transaction successfully initialized in orchestration engine', { transactionId, orderId });
    return createdTrx;
  }

  /**
   * 2. Process Transaction Pipeline (Strict State Transitions + Provider Call + Ledger Commit)
   */
  async processTransaction(transactionId: string): Promise<Transaction> {
    const unlock = await transactionRepository.acquireLock(transactionId);

    try {
      let trx = await transactionRepository.findById(transactionId);
      if (!trx) throw ApiError.notFound(`Transaksi ${transactionId} tidak ditemukan`);

      // If already SUCCESS or FAILED or CANCELLED, return as terminal
      if (
        trx.status === TransactionStatus.SUCCESS ||
        trx.status === TransactionStatus.FAILED ||
        trx.status === TransactionStatus.CANCELLED ||
        trx.status === TransactionStatus.REFUNDED
      ) {
        return trx;
      }

      // 1. Move to PENDING if INITIATED
      if (trx.status === TransactionStatus.INITIATED) {
        const { updatedFields } = await transactionStateMachine.transition(
          trx,
          TransactionStatus.PENDING,
          {
            message: 'Transaksi diverifikasi dan siap diproses ke provider',
            source: 'TRANSACTION_ENGINE',
            actorType: 'SYSTEM',
          }
        );
        trx = await transactionRepository.update(trx.id, updatedFields);
      }

      // 2. Move to PROCESSING
      const { updatedFields: procFields } = await transactionStateMachine.transition(
        trx,
        TransactionStatus.PROCESSING,
        {
          message: `Mengirim permintaan transaksi ke upstream provider ${trx.providerId}`,
          source: 'TRANSACTION_ENGINE',
          actorType: 'SYSTEM',
        }
      );
      trx = await transactionRepository.update(trx.id, procFields);

      // Increment Attempt
      const currentAttempt = trx.attemptCount + 1;
      await transactionRepository.update(trx.id, { attemptCount: currentAttempt });

      const adapter = providerAdapterFactory.getAdapter(trx.providerId);
      const attemptStart = new Date().toISOString();

      // 3. Create Attempt Record
      const attemptRecord = await transactionAttemptRepository.create({
        transactionId: trx.transactionId,
        attemptNumber: currentAttempt,
        providerId: trx.providerId || 'IAK',
        requestPayload: {
          transactionId: trx.transactionId,
          orderId: trx.orderId,
          amount: trx.amount,
          productCode: trx.productCode,
          customerAccountNo: trx.customerAccountNo,
          customerPhone: trx.customerPhone,
        },
        status: TransactionStatus.PROCESSING,
        startedAt: attemptStart,
      });

      // 4. Call Provider Adapter
      try {
        const providerRes = await adapter.createTransaction({
          transactionId: trx.transactionId,
          orderId: trx.orderId,
          amount: trx.amount,
          productCode: trx.productCode,
          customerAccountNo: trx.customerAccountNo,
          customerPhone: trx.customerPhone,
          customerEmail: trx.customerEmail,
          paymentMethod: trx.paymentMethod,
        });

        if (providerRes.success && providerRes.status === TransactionStatus.SUCCESS) {
          // --- SUCCESS PATH ---
          // Post Double-Entry Ledger Journal (Financial Source of Truth)
          let journalId = '';
          try {
            const userWalletAccount = await financialAccountRepository.findOrCreateForWallet(
              `wal_${trx.userId}`,
              `Dompet User ${trx.userId}`,
              0
            );

            const journal = await ledgerPostingService.postJournal({
              journalType:
                trx.transactionType === TransactionType.DEPOSIT
                  ? JournalType.DEPOSIT
                  : JournalType.PAYMENT,
              referenceType: 'TRANSACTION_SETTLED',
              referenceId: trx.transactionId,
              description: `Penyelesaian Transaksi ${trx.transactionId} (${trx.serviceType})`,
              idempotencyKey: `idem_settle_${trx.transactionId}`,
              createdBy: 'TRANSACTION_ENGINE',
              entries: [
                {
                  accountCodeOrId: userWalletAccount.accountCode,
                  entryType: EntryType.DEBIT,
                  amount: trx.totalAmount,
                  description: `Debit pembelian ${trx.serviceType} TRX #${trx.transactionId}`,
                },
                {
                  accountCodeOrId: SystemAccountCode.PROVIDER_PAYABLE,
                  entryType: EntryType.CREDIT,
                  amount: trx.amount,
                  description: `Kewajiban hutang provider ${trx.providerId}`,
                },
                ...(trx.feeAmount > 0
                  ? [
                      {
                        accountCodeOrId: SystemAccountCode.FEE_REVENUE,
                        entryType: EntryType.CREDIT,
                        amount: trx.feeAmount,
                        description: `Pendapatan fee admin transaksi ${trx.transactionId}`,
                      },
                    ]
                  : []),
              ],
            });
            journalId = journal.journalNumber;
          } catch (ledgerError) {
            logger.error('Failed posting double-entry ledger for transaction', { error: ledgerError, transactionId });
          }

          // Transition to SUCCESS
          const { updatedFields: successFields } = await transactionStateMachine.transition(
            trx,
            TransactionStatus.SUCCESS,
            {
              message: `Transaksi BERHASIL diproses provider ${trx.providerId}. Ref: ${providerRes.providerReference}`,
              source: 'PROVIDER_ADAPTER',
              actorType: 'PROVIDER',
              actorId: trx.providerId,
              eventType: TransactionEventType.TRANSACTION_SUCCESS,
              metadata: {
                sn: providerRes.serialNumber,
                providerRef: providerRes.providerReference,
                journalId,
              },
            }
          );

          // Update Attempt as SUCCESS
          await transactionAttemptRepository.update(attemptRecord.id, {
            status: TransactionStatus.SUCCESS,
            providerReference: providerRes.providerReference,
            responsePayload: providerRes.rawPayload,
            completedAt: new Date().toISOString(),
          });

          return transactionRepository.update(trx.id, {
            ...successFields,
            providerReference: providerRes.providerReference,
            metadata: {
              ...trx.metadata,
              sn: providerRes.serialNumber,
              journalId,
            },
          });
        } else {
          // --- FAILURE / RETRY EVALUATION ---
          const isRetryable = transactionRetryService.canRetry(trx, providerRes.errorCode);

          await transactionAttemptRepository.update(attemptRecord.id, {
            status: TransactionStatus.FAILED,
            errorCode: providerRes.errorCode || 'PROVIDER_ERROR',
            errorMessage: providerRes.errorMessage || providerRes.rawResponseMessage,
            responsePayload: providerRes.rawPayload,
            completedAt: new Date().toISOString(),
          });

          if (isRetryable) {
            // Put back in PENDING for retry engine
            const { updatedFields: retryPendingFields } = await transactionStateMachine.transition(
              trx,
              TransactionStatus.PENDING,
              {
                message: `Attempt #${currentAttempt} gagal (${providerRes.errorMessage || 'Retryable error'}). Dijadwalkan untuk retry otomatis.`,
                source: 'RETRY_ENGINE',
                actorType: 'SYSTEM',
                eventType: TransactionEventType.RETRY_STARTED,
                metadata: { attempt: currentAttempt, errorCode: providerRes.errorCode },
              }
            );
            return transactionRepository.update(trx.id, retryPendingFields);
          } else {
            // Terminal FAIL
            const { updatedFields: failFields } = await transactionStateMachine.transition(
              trx,
              TransactionStatus.FAILED,
              {
                message: `Transaksi GAGAL: ${providerRes.errorMessage || 'Ditolak oleh provider'} (Non-retryable)`,
                source: 'PROVIDER_ADAPTER',
                actorType: 'PROVIDER',
                actorId: trx.providerId,
                eventType: TransactionEventType.TRANSACTION_FAILED,
                metadata: { errorCode: providerRes.errorCode },
              }
            );
            return transactionRepository.update(trx.id, failFields);
          }
        }
      } catch (adapterErr) {
        // --- TIMEOUT / NETWORK EXCEPTION ---
        const errorMsg = (adapterErr as Error).message;
        const isTimeout = errorMsg.includes('timed out') || errorMsg.includes('TIMEOUT') || errorMsg.includes('PROVIDER_TEMPORARY_ERROR');

        await transactionAttemptRepository.update(attemptRecord.id, {
          status: TransactionStatus.FAILED,
          errorCode: isTimeout ? 'NETWORK_TIMEOUT' : 'UNHANDLED_EXCEPTION',
          errorMessage: errorMsg,
          completedAt: new Date().toISOString(),
        });

        if (isTimeout) {
          // IMPORTANT: Provider timeout does NOT fail the transaction! Keeps in PENDING to avoid double charging
          return transactionTimeoutService.handleProviderTimeout(trx, currentAttempt, trx.providerId || 'IAK');
        } else {
          const { updatedFields: failFields } = await transactionStateMachine.transition(
            trx,
            TransactionStatus.FAILED,
            {
              message: `Eksekusi transaksi gagal: ${errorMsg}`,
              source: 'TRANSACTION_ENGINE',
              actorType: 'SYSTEM',
              eventType: TransactionEventType.TRANSACTION_FAILED,
            }
          );
          return transactionRepository.update(trx.id, failFields);
        }
      }
    } finally {
      unlock();
    }
  }

  /**
   * 3. Retry Transaction
   */
  async retryTransaction(transactionId: string): Promise<Transaction> {
    const trx = await transactionRepository.findById(transactionId);
    if (!trx) throw ApiError.notFound(`Transaksi ${transactionId} tidak ditemukan`);

    if (trx.status !== TransactionStatus.PENDING && trx.status !== TransactionStatus.FAILED) {
      throw new ApiError(
        400,
        `Transaksi dengan status ${trx.status} tidak dapat di-retry.`,
        'CANNOT_RETRY_TRANSACTION'
      );
    }

    if (trx.attemptCount >= trx.maxAttempts) {
      throw new ApiError(
        400,
        `Batas maksimum percobaan (${trx.maxAttempts}x) telah tercapai.`,
        'MAX_RETRY_ATTEMPTS_EXCEEDED'
      );
    }

    logger.info(`Initiating transaction retry for ${transactionId} (Attempt #${trx.attemptCount + 1})`);
    return this.processTransaction(trx.transactionId);
  }

  /**
   * 4. Cancel Transaction
   */
  async cancelTransaction(transactionId: string, reason = 'Dibatalkan oleh pengguna/admin', actorId = 'SYSTEM'): Promise<Transaction> {
    const unlock = await transactionRepository.acquireLock(transactionId);

    try {
      const trx = await transactionRepository.findById(transactionId);
      if (!trx) throw ApiError.notFound(`Transaksi ${transactionId} tidak ditemukan`);

      transactionStateMachine.validateTransition(trx.status, TransactionStatus.CANCELLED);

      const { updatedFields } = await transactionStateMachine.transition(
        trx,
        TransactionStatus.CANCELLED,
        {
          message: `Transaksi dibatalkan. Alasan: ${reason}`,
          source: 'API',
          actorType: 'ADMIN',
          actorId,
          eventType: TransactionEventType.TRANSACTION_CANCELLED,
          metadata: { reason },
        }
      );

      return transactionRepository.update(trx.id, updatedFields);
    } finally {
      unlock();
    }
  }

  /**
   * 5. Inquire Status from Upstream Provider
   */
  async inquireStatus(transactionId: string): Promise<Transaction> {
    const trx = await transactionRepository.findById(transactionId);
    if (!trx) throw ApiError.notFound(`Transaksi ${transactionId} tidak ditemukan`);

    return transactionRecoveryService.recoverSingleTransaction(trx);
  }

  /**
   * 6. Refund Transaction
   */
  async refundTransaction(input: RefundRequestInput): Promise<RefundResult> {
    return transactionRefundService.processRefund(input);
  }

  /**
   * 7. Query Transactions with Filtering
   */
  async queryTransactions(params?: TransactionQueryParams): Promise<{ data: Transaction[]; meta: PaginationMeta }> {
    return transactionRepository.findWithFilters(params);
  }

  /**
   * 8. Get Transaction Details with Logs & Attempts
   */
  async getTransactionDetails(transactionId: string): Promise<{
    transaction: Transaction;
    attempts: any[];
    logs: any[];
    timeline: TransactionTimelineStep[];
    receipt: TransactionReceipt;
  }> {
    const trx = await transactionRepository.findById(transactionId);
    if (!trx) throw ApiError.notFound(`Transaksi ${transactionId} tidak ditemukan`);

    const attempts = await transactionAttemptRepository.findByTransactionId(trx.transactionId);
    const logs = await transactionLogRepository.findByTransactionId(trx.transactionId);
    const receipt = this.buildReceipt(trx);
    const timeline = this.buildTimeline(trx, logs);

    return {
      transaction: trx,
      attempts,
      logs,
      timeline,
      receipt,
    };
  }

  /**
   * 9. Build Customer Receipt DTO
   */
  buildReceipt(trx: Transaction): TransactionReceipt {
    return {
      transactionId: trx.transactionId,
      orderId: trx.orderId,
      serviceType: trx.serviceType,
      productName: trx.productName || `${trx.serviceType} Payment`,
      customerIdentifier: trx.customerPhone || trx.customerAccountNo || trx.customerEmail || trx.userId,
      amount: trx.amount,
      feeAmount: trx.feeAmount,
      discountAmount: trx.discountAmount,
      totalAmount: trx.totalAmount,
      paymentMethod: (trx.paymentMethod as string) || 'WALLET_BALANCE',
      providerReference: trx.providerReference,
      status: trx.status,
      statusLabel: TRANSACTION_STATUS_LABELS[trx.status] || trx.status,
      paidAt: trx.completedAt || trx.createdAt,
      snCode: (trx.metadata?.sn as string) || (trx.metadata?.token as string),
      notes: trx.status === TransactionStatus.SUCCESS ? 'Transaksi Sah & Terverifikasi oleh SmartPay Ledger Engine' : undefined,
    };
  }

  /**
   * 10. Build Visual Timeline Steps
   */
  buildTimeline(trx: Transaction, logs: any[]): TransactionTimelineStep[] {
    const steps: TransactionTimelineStep[] = [];

    // Step 1: Created
    steps.push({
      id: 'step_created',
      title: 'Inisiasi Transaksi',
      description: `Order ${trx.orderId} dibuat senilai Rp ${trx.totalAmount.toLocaleString('id-ID')}`,
      status: 'COMPLETED',
      timestamp: trx.createdAt,
      iconName: 'PlusCircle',
    });

    // Step 2: Verification / Pending
    const isPendingOrLater = trx.status !== TransactionStatus.INITIATED;
    steps.push({
      id: 'step_pending',
      title: 'Verifikasi & Routing',
      description: `Rute provider dialokasikan ke ${trx.providerId || 'IAK'}`,
      status: isPendingOrLater ? 'COMPLETED' : 'PENDING',
      timestamp: trx.createdAt,
      iconName: 'ShieldCheck',
    });

    // Step 3: Provider Processing
    const isProcessingOrLater =
      trx.status === TransactionStatus.PROCESSING ||
      trx.status === TransactionStatus.SUCCESS ||
      trx.status === TransactionStatus.FAILED ||
      trx.status === TransactionStatus.REFUNDED ||
      trx.status === TransactionStatus.PARTIALLY_REFUNDED;

    steps.push({
      id: 'step_processing',
      title: 'Eksekusi Upstream Provider',
      description: `Permintaan diproses oleh gateway provider (${trx.attemptCount} attempt)`,
      status:
        trx.status === TransactionStatus.PROCESSING
          ? 'IN_PROGRESS'
          : isProcessingOrLater
          ? 'COMPLETED'
          : 'PENDING',
      timestamp: trx.processedAt,
      iconName: 'Zap',
    });

    // Step 4: Final Outcome
    if (trx.status === TransactionStatus.SUCCESS || trx.status === TransactionStatus.REFUNDED || trx.status === TransactionStatus.PARTIALLY_REFUNDED) {
      steps.push({
        id: 'step_success',
        title: 'Transaksi Sukses & Ledger Posted',
        description: `SN: ${trx.metadata?.sn || trx.providerReference || 'SUCCESS'}. Jurnal Akuntansi tercatat.`,
        status: 'COMPLETED',
        timestamp: trx.completedAt,
        iconName: 'CheckCircle2',
      });
    } else if (trx.status === TransactionStatus.FAILED) {
      steps.push({
        id: 'step_failed',
        title: 'Transaksi Gagal',
        description: 'Ditolak oleh provider atau batas percobaan habis.',
        status: 'FAILED',
        timestamp: trx.failedAt,
        iconName: 'XCircle',
      });
    } else if (trx.status === TransactionStatus.EXPIRED) {
      steps.push({
        id: 'step_expired',
        title: 'Batas Waktu Kedaluwarsa',
        description: 'Transaksi melewati batas waktu pembayaran.',
        status: 'FAILED',
        timestamp: trx.expiresAt,
        iconName: 'Clock',
      });
    }

    // Step 5: Refund if applicable
    if (trx.status === TransactionStatus.PARTIALLY_REFUNDED || trx.status === TransactionStatus.REFUNDED) {
      steps.push({
        id: 'step_refund',
        title: trx.status === TransactionStatus.REFUNDED ? 'Dana Dikembalikan Penuh (Refunded)' : 'Refund Sebagian (Partially Refunded)',
        description: `Total dana dikembalikan: Rp ${(trx.refundedAmount || 0).toLocaleString('id-ID')}`,
        status: 'COMPLETED',
        timestamp: trx.updatedAt,
        iconName: 'RotateCcw',
      });
    }

    return steps;
  }

  /**
   * 11. Executive Metrics
   */
  async getMetrics(): Promise<TransactionMetrics> {
    return transactionRepository.getMetrics();
  }
}

export const transactionEngineService = new TransactionEngineService();
// Legacy alias for compatibility
export const transactionService = transactionEngineService;
