import { PaymentIntentStatus } from '../../types/payment-gateway';

export class PaymentStatusNormalizerService {
  /**
   * Normalize arbitrary external provider status strings to canonical PaymentIntentStatus
   */
  static normalize(providerId: string, rawStatus: string): PaymentIntentStatus {
    const clean = (rawStatus || '').toUpperCase().trim();

    // Success terms across providers
    if (
      clean === 'PAID' ||
      clean === 'SUCCESS' ||
      clean === 'SUCCEEDED' ||
      clean === 'SETTLEMENT' ||
      clean === 'CAPTURE' ||
      clean === 'COMPLETED' ||
      clean === '00'
    ) {
      return PaymentIntentStatus.SUCCEEDED;
    }

    // Pending / processing terms
    if (
      clean === 'UNPAID' ||
      clean === 'PENDING' ||
      clean === 'PROCESSING' ||
      clean === 'WAITING' ||
      clean === 'CHALLENGE' ||
      clean === '01'
    ) {
      return PaymentIntentStatus.PROCESSING;
    }

    // Expired terms
    if (clean === 'EXPIRED' || clean === 'EXPIRY' || clean === 'TIMEOUT') {
      return PaymentIntentStatus.EXPIRED;
    }

    // Cancelled terms
    if (clean === 'CANCELLED' || clean === 'CANCELED' || clean === 'VOID') {
      return PaymentIntentStatus.CANCELLED;
    }

    // Refunded terms
    if (clean === 'REFUNDED' || clean === 'REFUND') {
      return PaymentIntentStatus.REFUNDED;
    }

    if (clean === 'PARTIAL_REFUND' || clean === 'PARTIALLY_REFUNDED') {
      return PaymentIntentStatus.PARTIALLY_REFUNDED;
    }

    // Failure terms
    if (
      clean === 'FAILED' ||
      clean === 'FAILURE' ||
      clean === 'DENY' ||
      clean === 'DENIED' ||
      clean === 'ERROR'
    ) {
      return PaymentIntentStatus.FAILED;
    }

    // Default fallback
    return PaymentIntentStatus.PROCESSING;
  }
}
