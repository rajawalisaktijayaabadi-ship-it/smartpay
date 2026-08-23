import { NormalizedErrorCode } from '../../types/provider-gateway';

/**
 * Provider Timeout Service
 * Provides fine-grained timeout execution with AbortController support
 */

export interface TimeoutOptions {
  timeoutMs: number;
  operationName?: string;
  isFinancialOperation?: boolean;
}

export class ProviderTimeoutService {
  public static readonly DEFAULT_TIMEOUT_MS = 10000; // 10 seconds

  /**
   * Executes a promise with an enforced timeout limit
   */
  public static async executeWithTimeout<T>(
    promiseFn: (signal: AbortSignal) => Promise<T>,
    options: TimeoutOptions
  ): Promise<T> {
    const timeoutMs = options.timeoutMs || this.DEFAULT_TIMEOUT_MS;
    const controller = new AbortController();
    let timeoutId: NodeJS.Timeout | number | null = null;

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        controller.abort();
        const err = new Error(
          `Provider request timed out after ${timeoutMs}ms (${options.operationName || 'Operation'})`
        );
        (err as unknown as Record<string, unknown>).isTimeout = true;
        (err as unknown as Record<string, unknown>).code = NormalizedErrorCode.TIMEOUT_ERROR;
        (err as unknown as Record<string, unknown>).isFinancialOperation = options.isFinancialOperation;
        reject(err);
      }, timeoutMs);
    });

    try {
      const result = await Promise.race([promiseFn(controller.signal), timeoutPromise]);
      return result;
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId as NodeJS.Timeout);
      }
    }
  }
}
