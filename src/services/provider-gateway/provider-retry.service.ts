import {
  NormalizedErrorCode,
  RetryPolicyConfig,
} from '../../types/provider-gateway';

/**
 * Enterprise Provider Retry Service
 * Enforces exponential backoff with jitter, financial operation idempotency safety,
 * and intelligent retryable error classification.
 */

export class ProviderRetryService {
  /**
   * Evaluates whether an error is safely retryable
   */
  public static isRetryableError(error: unknown, isFinancialOperation = false): boolean {
    if (!error) return false;

    const errObj = error as Record<string, unknown>;

    // Non-retryable codes
    const nonRetryableCodes = [
      NormalizedErrorCode.VALIDATION_ERROR,
      NormalizedErrorCode.AUTHENTICATION_ERROR,
      NormalizedErrorCode.AUTHORIZATION_ERROR,
      NormalizedErrorCode.INSUFFICIENT_BALANCE,
      NormalizedErrorCode.DUPLICATE_TRANSACTION,
      '400',
      '401',
      '403',
      '422',
    ];

    if (errObj.code && nonRetryableCodes.includes(errObj.code as NormalizedErrorCode)) {
      return false;
    }

    if (errObj.httpStatus) {
      const status = Number(errObj.httpStatus);
      if (status >= 400 && status < 500 && status !== 429) {
        return false;
      }
    }

    // Financial Safety: If it's a financial operation and timeout occurred during transmission,
    // blind retry is dangerous without idempotency check or prior inquiry!
    if (isFinancialOperation && errObj.isTimeout) {
      return false;
    }

    // Retryable conditions (502, 503, 504, 429, network failures, timeouts on non-financial reads)
    if (errObj.isTimeout && !isFinancialOperation) return true;
    if (errObj.code === NormalizedErrorCode.NETWORK_ERROR) return true;
    if (errObj.code === NormalizedErrorCode.TEMPORARY_ERROR) return true;
    if (errObj.code === NormalizedErrorCode.RATE_LIMIT_ERROR) return true;

    if (errObj.httpStatus) {
      const status = Number(errObj.httpStatus);
      return status === 429 || status === 502 || status === 503 || status === 504;
    }

    return false;
  }

  /**
   * Calculates backoff delay based on policy
   */
  public static calculateDelay(
    attempt: number,
    policy: RetryPolicyConfig
  ): number {
    const { initial_delay_ms, max_delay_ms, backoff_strategy, jitter } = policy;

    let delay = initial_delay_ms;

    if (backoff_strategy === 'EXPONENTIAL') {
      delay = initial_delay_ms * Math.pow(2, attempt - 1);
    } else if (backoff_strategy === 'LINEAR') {
      delay = initial_delay_ms * attempt;
    }

    // Apply upper bound
    delay = Math.min(delay, max_delay_ms);

    // Apply jitter (±20% randomized jitter)
    if (jitter) {
      const randomFactor = 0.8 + Math.random() * 0.4;
      delay = Math.round(delay * randomFactor);
    }

    return delay;
  }

  /**
   * Executes a task with automatic retry policy
   */
  public static async executeWithRetry<T>(
    operationFn: (attempt: number) => Promise<T>,
    policy: RetryPolicyConfig,
    isFinancialOperation = false,
    onRetry?: (attempt: number, error: unknown, delayMs: number) => void
  ): Promise<{ result: T; attempts: number }> {
    let lastError: unknown = null;
    const maxAttempts = Math.max(1, policy.max_attempts);

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await operationFn(attempt);
        return { result, attempts: attempt };
      } catch (err) {
        lastError = err;

        // Check if we can retry
        const canRetry =
          attempt < maxAttempts &&
          this.isRetryableError(err, isFinancialOperation);

        if (!canRetry) {
          throw err;
        }

        const delay = this.calculateDelay(attempt, policy);
        if (onRetry) {
          onRetry(attempt, err, delay);
        }

        await new Promise((res) => setTimeout(res, delay));
      }
    }

    throw lastError;
  }
}
