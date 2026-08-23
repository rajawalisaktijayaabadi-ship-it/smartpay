import { Transaction, TransactionStatus, TransactionEventType } from '../../types/transaction';
import { transactionStateMachine } from './transaction-state-machine';
import { transactionRepository } from '../../repositories/transaction.repository';
import { logger } from '../../utils/logger/logger';

export interface TimeoutConfig {
  requestTimeoutMs: number;       // 15 seconds HTTP request timeout
  providerTimeoutMs: number;      // 30 seconds upstream provider timeout
  processingTimeoutMs: number;    // 3 minutes before flag as stuck processing
  defaultExpiryMinutes: number;   // 15 minutes for payment/deposit expiry
}

export const DEFAULT_TIMEOUT_CONFIG: TimeoutConfig = {
  requestTimeoutMs: 15000,
  providerTimeoutMs: 30000,
  processingTimeoutMs: 180000,
  defaultExpiryMinutes: 15,
};

export class TransactionTimeoutService {
  private config: TimeoutConfig;

  constructor(config: TimeoutConfig = DEFAULT_TIMEOUT_CONFIG) {
    this.config = config;
  }

  /**
   * Handle Technical Provider Timeout
   * CRITICAL: Provider timeout does NOT mean transaction failed!
   * Transaction MUST remain PENDING / UNKNOWN_PROVIDER_RESULT to prevent double charging.
   */
  async handleProviderTimeout(trx: Transaction, attemptNumber: number, providerId: string): Promise<Transaction> {
    logger.warn('Provider Timeout occurred - retaining PENDING status for inquiry', {
      transactionId: trx.transactionId,
      attemptNumber,
      providerId,
    });

    // If transaction was in PROCESSING or INITIATED, set/keep in PENDING
    let currentStatus = trx.status;
    let updatedFields: Partial<Transaction> = {};

    if (currentStatus !== TransactionStatus.PENDING) {
      if (transactionStateMachine.canTransition(currentStatus, TransactionStatus.PENDING)) {
        const res = await transactionStateMachine.transition(trx, TransactionStatus.PENDING, {
          message: `Provider ${providerId} timeout pada attempt #${attemptNumber}. Transaksi tetap PENDING menunggu Inquiry/Webhook.`,
          source: 'TIMEOUT_ENGINE',
          actorType: 'WORKER',
          eventType: TransactionEventType.PROVIDER_TIMEOUT,
          metadata: { providerId, attemptNumber, timeoutMs: this.config.providerTimeoutMs },
        });
        updatedFields = res.updatedFields;
      }
    }

    return transactionRepository.update(trx.id, {
      ...updatedFields,
      metadata: {
        ...trx.metadata,
        lastTimeoutReason: 'UNKNOWN_PROVIDER_RESULT',
        lastTimeoutAt: new Date().toISOString(),
      },
    });
  }

  /**
   * Handle Business Expiration (expires_at passed)
   * Only transitions if status allows PENDING -> EXPIRED
   */
  async handleTransactionExpiry(trx: Transaction): Promise<Transaction> {
    if (trx.status !== TransactionStatus.PENDING && trx.status !== TransactionStatus.INITIATED) {
      return trx; // Only pending/initiated can expire
    }

    const { updatedFields } = await transactionStateMachine.transition(
      trx,
      TransactionStatus.EXPIRED,
      {
        message: `Transaksi melewati batas waktu kedaluwarsa (${trx.expiresAt}).`,
        source: 'EXPIRY_WORKER',
        actorType: 'SYSTEM',
        eventType: TransactionEventType.TRANSACTION_EXPIRED,
        metadata: { expiresAt: trx.expiresAt },
      }
    );

    return transactionRepository.update(trx.id, updatedFields);
  }

  /**
   * Check if a transaction is expired
   */
  isExpired(trx: Transaction): boolean {
    if (!trx.expiresAt) return false;
    return new Date(trx.expiresAt).getTime() < Date.now();
  }

  /**
   * Calculate standard expiration timestamp
   */
  calculateExpiryTimestamp(minutes = this.config.defaultExpiryMinutes): string {
    return new Date(Date.now() + minutes * 60 * 1000).toISOString();
  }
}

export const transactionTimeoutService = new TransactionTimeoutService();
