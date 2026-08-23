import { paymentIdempotencyRepository } from '../../repositories/payment-idempotency.repository';
import { PaymentErrorCode, PaymentIdempotencyRecord } from '../../types/payment-gateway';

export class PaymentIdempotencyService {
  /**
   * Compute deterministic SHA256 / content hash of payload
   */
  static hashPayload(payload: unknown): string {
    const str = typeof payload === 'string' ? payload : JSON.stringify(payload);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return `hash_${Math.abs(hash).toString(16)}_${str.length}`;
  }

  /**
   * Check or register idempotency key
   */
  static async checkOrRegisterKey(params: {
    key?: string;
    scope: string;
    payload: unknown;
    ttlMinutes?: number;
  }): Promise<{ isReplay: boolean; existingRecord?: PaymentIdempotencyRecord; requestHash: string }> {
    const { key, scope, payload, ttlMinutes = 60 } = params;
    const requestHash = this.hashPayload(payload);

    if (!key) {
      return { isReplay: false, requestHash };
    }

    const existing = await paymentIdempotencyRepository.findByKeyAndScope(key, scope);

    if (existing) {
      if (existing.requestHash !== requestHash) {
        const error: any = new Error(
          `[PaymentIdempotency] Idempotency key '${key}' provided with different payload parameters`
        );
        error.code = PaymentErrorCode.PAYMENT_IDEMPOTENCY_MISMATCH;
        error.status = 409;
        throw error;
      }
      return { isReplay: true, existingRecord: existing, requestHash };
    }

    // Register pending placeholder
    await paymentIdempotencyRepository.create({
      key,
      scope,
      requestHash,
      responseStatus: 200,
      responseBody: {},
      expiresAt: new Date(Date.now() + ttlMinutes * 60000).toISOString(),
    });

    return { isReplay: false, requestHash };
  }

  /**
   * Store completed response for idempotency key
   */
  static async saveResponse(params: {
    key?: string;
    scope: string;
    paymentIntentId?: string;
    responseStatus: number;
    responseBody: Record<string, unknown>;
  }): Promise<void> {
    const { key, scope, paymentIntentId, responseStatus, responseBody } = params;
    if (!key) return;

    const existing = await paymentIdempotencyRepository.findByKeyAndScope(key, scope);
    if (existing) {
      await paymentIdempotencyRepository.update(existing.id, {
        paymentIntentId,
        responseStatus,
        responseBody,
      });
    }
  }
}
