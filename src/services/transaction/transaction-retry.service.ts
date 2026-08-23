import { Transaction } from '../../types/transaction';

export const RETRYABLE_ERROR_CODES = new Set([
  'NETWORK_TIMEOUT',
  'PROVIDER_TEMPORARY_ERROR',
  'CONNECTION_ERROR',
  'GATEWAY_TIMEOUT',
  'HTTP_502',
  'HTTP_503',
  'HTTP_504',
  'RATE_LIMITED',
  'PROVIDER_SOCKET_HANGUP',
  'PROVIDER_BUSY',
]);

export const NON_RETRYABLE_ERROR_CODES = new Set([
  'INVALID_CUSTOMER',
  'INVALID_CUSTOMER_NUMBER',
  'INVALID_PRODUCT',
  'PRODUCT_NOT_FOUND',
  'PRODUCT_OUT_OF_STOCK',
  'INSUFFICIENT_BALANCE',
  'INSUFFICIENT_CREDIT',
  'INVALID_REQUEST',
  'BLOCKED_DESTINATION',
  'ACCOUNT_SUSPENDED',
  'UNAUTHORIZED',
  'DUPLICATE_ORDER',
]);

export interface RetryPolicyConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffFactor: number;
  jitterRatio: number;
}

export const DEFAULT_RETRY_POLICY: RetryPolicyConfig = {
  maxAttempts: 3,
  initialDelayMs: 1000,     // 1s
  maxDelayMs: 16000,        // 16s max
  backoffFactor: 2,         // 1s -> 2s -> 4s -> 8s -> 16s
  jitterRatio: 0.15,        // 15% random jitter
};

export class TransactionRetryService {
  private policy: RetryPolicyConfig;

  constructor(policy: RetryPolicyConfig = DEFAULT_RETRY_POLICY) {
    this.policy = policy;
  }

  isRetryableError(errorCode?: string): boolean {
    if (!errorCode) return true; // Default to retry if unknown network error
    if (NON_RETRYABLE_ERROR_CODES.has(errorCode)) return false;
    if (RETRYABLE_ERROR_CODES.has(errorCode)) return true;
    return false;
  }

  canRetry(trx: Transaction, errorCode?: string): boolean {
    if (!this.isRetryableError(errorCode)) {
      return false;
    }
    const max = trx.maxAttempts || this.policy.maxAttempts;
    return trx.attemptCount < max;
  }

  calculateRetryDelay(attemptNumber: number): number {
    const attempt = Math.max(1, attemptNumber);
    // Exponential formula: delay = initialDelay * (backoffFactor ^ (attempt - 1))
    const baseDelay = this.policy.initialDelayMs * Math.pow(this.policy.backoffFactor, attempt - 1);
    const cappedDelay = Math.min(baseDelay, this.policy.maxDelayMs);

    // Add jitter: cappedDelay +/- (cappedDelay * jitterRatio * random)
    const jitter = cappedDelay * this.policy.jitterRatio * (Math.random() * 2 - 1);
    return Math.max(100, Math.round(cappedDelay + jitter));
  }

  getAttemptCount(trx: Transaction): number {
    return trx.attemptCount;
  }
}

export const transactionRetryService = new TransactionRetryService();
