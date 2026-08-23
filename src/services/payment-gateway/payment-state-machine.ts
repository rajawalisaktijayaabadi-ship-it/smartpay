import {
  PaymentIntentStatus,
  PaymentOrderStatus,
  PaymentAttemptStatus,
  PaymentErrorCode,
} from '../../types/payment-gateway';

/**
 * Strict Valid Transitions Map for PaymentIntentStatus
 */
const VALID_PAYMENT_INTENT_TRANSITIONS: Record<PaymentIntentStatus, PaymentIntentStatus[]> = {
  [PaymentIntentStatus.REQUIRES_PAYMENT]: [
    PaymentIntentStatus.REQUIRES_ACTION,
    PaymentIntentStatus.PROCESSING,
    PaymentIntentStatus.SUCCEEDED,
    PaymentIntentStatus.FAILED,
    PaymentIntentStatus.CANCELLED,
    PaymentIntentStatus.EXPIRED,
  ],
  [PaymentIntentStatus.REQUIRES_ACTION]: [
    PaymentIntentStatus.PROCESSING,
    PaymentIntentStatus.SUCCEEDED,
    PaymentIntentStatus.FAILED,
    PaymentIntentStatus.CANCELLED,
    PaymentIntentStatus.EXPIRED,
  ],
  [PaymentIntentStatus.PROCESSING]: [
    PaymentIntentStatus.SUCCEEDED,
    PaymentIntentStatus.FAILED,
    PaymentIntentStatus.CANCELLED,
    PaymentIntentStatus.EXPIRED,
  ],
  [PaymentIntentStatus.SUCCEEDED]: [
    PaymentIntentStatus.PARTIALLY_REFUNDED,
    PaymentIntentStatus.REFUNDED,
  ],
  [PaymentIntentStatus.PARTIALLY_REFUNDED]: [
    PaymentIntentStatus.PARTIALLY_REFUNDED,
    PaymentIntentStatus.REFUNDED,
  ],
  // Terminal immutable states
  [PaymentIntentStatus.FAILED]: [],
  [PaymentIntentStatus.CANCELLED]: [],
  [PaymentIntentStatus.EXPIRED]: [],
  [PaymentIntentStatus.REFUNDED]: [],
};

/**
 * Valid Transitions Map for PaymentAttemptStatus
 */
const VALID_PAYMENT_ATTEMPT_TRANSITIONS: Record<PaymentAttemptStatus, PaymentAttemptStatus[]> = {
  [PaymentAttemptStatus.INITIATED]: [
    PaymentAttemptStatus.PROCESSING,
    PaymentAttemptStatus.AUTHORIZED,
    PaymentAttemptStatus.CAPTURED,
    PaymentAttemptStatus.SUCCEEDED,
    PaymentAttemptStatus.FAILED,
    PaymentAttemptStatus.EXPIRED,
    PaymentAttemptStatus.CANCELLED,
  ],
  [PaymentAttemptStatus.PROCESSING]: [
    PaymentAttemptStatus.AUTHORIZED,
    PaymentAttemptStatus.CAPTURED,
    PaymentAttemptStatus.SUCCEEDED,
    PaymentAttemptStatus.FAILED,
    PaymentAttemptStatus.EXPIRED,
    PaymentAttemptStatus.CANCELLED,
  ],
  [PaymentAttemptStatus.AUTHORIZED]: [
    PaymentAttemptStatus.CAPTURED,
    PaymentAttemptStatus.SUCCEEDED,
    PaymentAttemptStatus.FAILED,
    PaymentAttemptStatus.CANCELLED,
  ],
  [PaymentAttemptStatus.CAPTURED]: [
    PaymentAttemptStatus.SUCCEEDED,
    PaymentAttemptStatus.FAILED,
  ],
  [PaymentAttemptStatus.SUCCEEDED]: [],
  [PaymentAttemptStatus.FAILED]: [],
  [PaymentAttemptStatus.EXPIRED]: [],
  [PaymentAttemptStatus.CANCELLED]: [],
};

export class PaymentStateMachine {
  /**
   * Validate if a transition from currentStatus to nextStatus is allowed
   */
  static isValidIntentTransition(
    currentStatus: PaymentIntentStatus,
    nextStatus: PaymentIntentStatus
  ): boolean {
    if (currentStatus === nextStatus) return true; // Idempotent same-state
    const allowed = VALID_PAYMENT_INTENT_TRANSITIONS[currentStatus] || [];
    return allowed.includes(nextStatus);
  }

  /**
   * Assert valid intent transition or throw error with PaymentErrorCode
   */
  static assertValidIntentTransition(
    currentStatus: PaymentIntentStatus,
    nextStatus: PaymentIntentStatus,
    intentId: string = 'UNKNOWN'
  ): void {
    if (!this.isValidIntentTransition(currentStatus, nextStatus)) {
      const error: any = new Error(
        `[PaymentStateMachine] Illegal transition for Intent ${intentId}: cannot transition from '${currentStatus}' to '${nextStatus}'`
      );
      error.code = PaymentErrorCode.PAYMENT_INVALID_TRANSITION;
      error.status = 422;
      throw error;
    }
  }

  /**
   * Validate if an attempt transition is allowed
   */
  static isValidAttemptTransition(
    currentStatus: PaymentAttemptStatus,
    nextStatus: PaymentAttemptStatus
  ): boolean {
    if (currentStatus === nextStatus) return true;
    const allowed = VALID_PAYMENT_ATTEMPT_TRANSITIONS[currentStatus] || [];
    return allowed.includes(nextStatus);
  }

  /**
   * Check if a status is terminal (cannot be modified)
   */
  static isTerminalIntentStatus(status: PaymentIntentStatus): boolean {
    return (
      status === PaymentIntentStatus.FAILED ||
      status === PaymentIntentStatus.CANCELLED ||
      status === PaymentIntentStatus.EXPIRED ||
      status === PaymentIntentStatus.REFUNDED
    );
  }
}
