import { Environment } from '../../types/provider-gateway';

export interface RateLimitCheckResult {
  allowed: boolean;
  currentRpm: number;
  limitRpm: number;
  retryAfterSeconds?: number;
  inFlightRequests: number;
}

export class ProviderRateLimiter {
  private static requestTimestamps = new Map<string, number[]>();
  private static inFlightCount = new Map<string, number>();

  public static readonly DEFAULT_RPM = 120; // 120 requests per minute
  public static readonly DEFAULT_MAX_CONCURRENT = 20;

  private static getKey(providerId: string, environment: Environment): string {
    return `${providerId}:${environment}`;
  }

  /**
   * Evaluates if a request passes rate limiting checks
   */
  public static checkLimit(
    providerId: string,
    environment: Environment,
    limitRpm = ProviderRateLimiter.DEFAULT_RPM,
    maxConcurrent = ProviderRateLimiter.DEFAULT_MAX_CONCURRENT
  ): RateLimitCheckResult {
    const key = this.getKey(providerId, environment);
    const now = Date.now();
    const oneMinuteAgo = now - 60000;

    let timestamps = this.requestTimestamps.get(key) || [];
    // Clean old entries older than 60 seconds
    timestamps = timestamps.filter((t) => t > oneMinuteAgo);
    this.requestTimestamps.set(key, timestamps);

    const inFlight = this.inFlightCount.get(key) || 0;

    // Check concurrent limit
    if (inFlight >= maxConcurrent) {
      return {
        allowed: false,
        currentRpm: timestamps.length,
        limitRpm,
        retryAfterSeconds: 2,
        inFlightRequests: inFlight,
      };
    }

    // Check RPM limit
    if (timestamps.length >= limitRpm) {
      const oldestInWindow = timestamps[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestInWindow + 60000 - now) / 1000));
      return {
        allowed: false,
        currentRpm: timestamps.length,
        limitRpm,
        retryAfterSeconds,
        inFlightRequests: inFlight,
      };
    }

    return {
      allowed: true,
      currentRpm: timestamps.length,
      limitRpm,
      inFlightRequests: inFlight,
    };
  }

  /**
   * Records starting a request
   */
  public static recordStart(providerId: string, environment: Environment): void {
    const key = this.getKey(providerId, environment);
    const timestamps = this.requestTimestamps.get(key) || [];
    timestamps.push(Date.now());
    this.requestTimestamps.set(key, timestamps);

    const inFlight = this.inFlightCount.get(key) || 0;
    this.inFlightCount.set(key, inFlight + 1);
  }

  /**
   * Records ending a request
   */
  public static recordEnd(providerId: string, environment: Environment): void {
    const key = this.getKey(providerId, environment);
    const inFlight = this.inFlightCount.get(key) || 0;
    this.inFlightCount.set(key, Math.max(0, inFlight - 1));
  }
}
