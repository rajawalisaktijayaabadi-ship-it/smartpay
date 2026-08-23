import { idempotencyRepository } from '../../repositories/idempotency.repository';
import { ApiError } from '../../utils/errors/api-error';
import { IdempotencyRecord } from '../../types/transaction';

export class TransactionIdempotencyService {
  /**
   * Deterministic request hash generation
   */
  hashPayload(payload: unknown): string {
    const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload, Object.keys(payload as object || {}).sort());
    let hash = 0;
    for (let i = 0; i < serialized.length; i++) {
      const char = serialized.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0; // Convert to 32bit integer
    }
    return `h_${Math.abs(hash).toString(16)}`;
  }

  /**
   * Check idempotency before executing a request
   */
  async checkIdempotency(
    scope: string,
    key: string,
    payload: unknown
  ): Promise<IdempotencyRecord | null> {
    if (!key) return null;

    const record = await idempotencyRepository.find(scope, key);
    if (!record) return null;

    const currentHash = this.hashPayload(payload);
    if (record.requestHash !== currentHash) {
      throw new ApiError(
        422,
        'IDEMPOTENCY_REQUEST_MISMATCH',
        `Kunci idempotency '${key}' sudah pernah digunakan dengan payload parameter yang berbeda.`,
        { scope, key, expectedHash: record.requestHash, currentHash }
      );
    }

    return record;
  }

  /**
   * Save response result for idempotent playback
   */
  async saveResult(
    scope: string,
    key: string,
    payload: unknown,
    responseStatus: number,
    responseBody: Record<string, unknown> | string,
    resourceType: string,
    resourceId: string,
    ttlSeconds = 86400 // 24 hours
  ): Promise<IdempotencyRecord> {
    const requestHash = this.hashPayload(payload);
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();

    return idempotencyRepository.save({
      key,
      scope,
      requestHash,
      responseStatus,
      responseBody,
      resourceType,
      resourceId,
      expiresAt,
    });
  }
}

export const transactionIdempotencyService = new TransactionIdempotencyService();
