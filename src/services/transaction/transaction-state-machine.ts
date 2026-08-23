import { TransactionStatus, TransactionLog, TransactionEventType, Transaction } from '../../types/transaction';
import { transactionLogRepository } from '../../repositories/transaction-log.repository';
import { ApiError } from '../../utils/errors/api-error';

/**
 * Strict Allowed State Transitions Map
 *
 * INITIATED -> PENDING, FAILED, CANCELLED
 * PENDING   -> PROCESSING, SUCCESS, FAILED, EXPIRED, CANCELLED
 * PROCESSING-> SUCCESS, FAILED, EXPIRED, PENDING (for timeout recovery fallback)
 * SUCCESS   -> PARTIALLY_REFUNDED, REFUNDED
 * PARTIALLY_REFUNDED -> REFUNDED
 */
export const ALLOWED_TRANSITIONS: Record<TransactionStatus, TransactionStatus[]> = {
  [TransactionStatus.INITIATED]: [
    TransactionStatus.PENDING,
    TransactionStatus.FAILED,
    TransactionStatus.CANCELLED,
  ],
  [TransactionStatus.PENDING]: [
    TransactionStatus.PROCESSING,
    TransactionStatus.SUCCESS,
    TransactionStatus.FAILED,
    TransactionStatus.EXPIRED,
    TransactionStatus.CANCELLED,
  ],
  [TransactionStatus.PROCESSING]: [
    TransactionStatus.SUCCESS,
    TransactionStatus.FAILED,
    TransactionStatus.EXPIRED,
    TransactionStatus.PENDING, // Safe fallback on provider timeout to retain PENDING state
  ],
  [TransactionStatus.SUCCESS]: [
    TransactionStatus.PARTIALLY_REFUNDED,
    TransactionStatus.REFUNDED,
  ],
  [TransactionStatus.PARTIALLY_REFUNDED]: [
    TransactionStatus.REFUNDED,
  ],
  [TransactionStatus.FAILED]: [],
  [TransactionStatus.EXPIRED]: [],
  [TransactionStatus.CANCELLED]: [],
  [TransactionStatus.REFUNDED]: [],
};

export interface StateTransitionContext {
  message: string;
  source: string;              // 'API', 'WEBHOOK', 'WORKER', 'ADMIN', 'TIMEOUT_ENGINE'
  actorType: 'SYSTEM' | 'USER' | 'ADMIN' | 'PROVIDER' | 'WORKER' | 'WEBHOOK';
  actorId?: string;
  metadata?: Record<string, unknown>;
  eventType?: TransactionEventType;
}

export class TransactionStateMachine {
  /**
   * Check if a transition from fromStatus to toStatus is strictly allowed
   */
  canTransition(fromStatus: TransactionStatus, toStatus: TransactionStatus): boolean {
    if (fromStatus === toStatus) return true; // No-op transition allowed
    const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
    return allowed.includes(toStatus);
  }

  /**
   * Get all allowable next statuses from current status
   */
  getAllowedTransitions(currentStatus: TransactionStatus): TransactionStatus[] {
    return ALLOWED_TRANSITIONS[currentStatus] || [];
  }

  /**
   * Validate transition and throw INVALID_TRANSACTION_STATE_TRANSITION on violation
   */
  validateTransition(fromStatus: TransactionStatus, toStatus: TransactionStatus): void {
    if (!this.canTransition(fromStatus, toStatus)) {
      throw new ApiError(
        400,
        'INVALID_TRANSACTION_STATE_TRANSITION',
        `Transisi status tidak valid dari ${fromStatus} ke ${toStatus}`,
        { fromStatus, toStatus, allowed: this.getAllowedTransitions(fromStatus) }
      );
    }
  }

  /**
   * Apply state transition, append immutable transaction log, and update status timestamp fields
   */
  async transition(
    trx: Transaction,
    toStatus: TransactionStatus,
    context: StateTransitionContext
  ): Promise<{ updatedFields: Partial<Transaction>; log: TransactionLog }> {
    const fromStatus = trx.status;

    // Idempotent state application
    if (fromStatus === toStatus) {
      const log = await transactionLogRepository.append({
        transactionId: trx.transactionId,
        eventType: context.eventType || TransactionEventType.STATUS_CHANGED,
        previousStatus: fromStatus,
        newStatus: toStatus,
        message: `Idempotent state confirmation: ${toStatus} (${context.message})`,
        source: context.source,
        actorType: context.actorType,
        actorId: context.actorId,
        metadata: context.metadata,
      });
      return { updatedFields: {}, log };
    }

    // Strict validation
    this.validateTransition(fromStatus, toStatus);

    const now = new Date().toISOString();
    const updatedFields: Partial<Transaction> = {
      status: toStatus,
      updatedAt: now,
    };

    if (toStatus === TransactionStatus.PROCESSING && !trx.processedAt) {
      updatedFields.processedAt = now;
    } else if (toStatus === TransactionStatus.SUCCESS) {
      updatedFields.completedAt = now;
    } else if (toStatus === TransactionStatus.FAILED) {
      updatedFields.failedAt = now;
    } else if (toStatus === TransactionStatus.CANCELLED) {
      updatedFields.cancelledAt = now;
    }

    // Append immutable transaction log
    const eventType =
      context.eventType ||
      (toStatus === TransactionStatus.SUCCESS
        ? TransactionEventType.TRANSACTION_SUCCESS
        : toStatus === TransactionStatus.FAILED
        ? TransactionEventType.TRANSACTION_FAILED
        : toStatus === TransactionStatus.EXPIRED
        ? TransactionEventType.TRANSACTION_EXPIRED
        : toStatus === TransactionStatus.CANCELLED
        ? TransactionEventType.TRANSACTION_CANCELLED
        : TransactionEventType.STATUS_CHANGED);

    const log = await transactionLogRepository.append({
      transactionId: trx.transactionId,
      eventType,
      previousStatus: fromStatus,
      newStatus: toStatus,
      message: context.message,
      source: context.source,
      actorType: context.actorType,
      actorId: context.actorId,
      metadata: context.metadata,
    });

    return { updatedFields, log };
  }
}

export const transactionStateMachine = new TransactionStateMachine();
