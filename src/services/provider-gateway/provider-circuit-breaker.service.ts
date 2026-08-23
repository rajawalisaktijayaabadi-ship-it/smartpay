import {
  CircuitBreakerConfig,
  CircuitBreakerState,
  Environment,
} from '../../types/provider-gateway';

export interface CircuitBreakerStatus {
  providerId: string;
  environment: Environment;
  state: CircuitBreakerState;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  halfOpenAttempts: number;
  lastFailureTime?: number;
  lastSuccessTime?: number;
  openedAt?: number;
  config: CircuitBreakerConfig;
}

export class ProviderCircuitBreaker {
  private static breakers = new Map<string, CircuitBreakerStatus>();

  public static readonly DEFAULT_CONFIG: CircuitBreakerConfig = {
    failure_threshold: 5,
    success_threshold: 2,
    open_duration_ms: 30000, // 30 seconds cooldown
    half_open_max_requests: 3,
    rolling_window_ms: 60000,
  };

  private static getKey(providerId: string, environment: Environment): string {
    return `${providerId}:${environment}`;
  }

  /**
   * Retrieves or initializes breaker state
   */
  public static getStatus(
    providerId: string,
    environment: Environment,
    customConfig?: Partial<CircuitBreakerConfig>
  ): CircuitBreakerStatus {
    const key = this.getKey(providerId, environment);
    let breaker = this.breakers.get(key);

    if (!breaker) {
      breaker = {
        providerId,
        environment,
        state: CircuitBreakerState.CLOSED,
        consecutiveFailures: 0,
        consecutiveSuccesses: 0,
        halfOpenAttempts: 0,
        config: { ...this.DEFAULT_CONFIG, ...customConfig },
      };
      this.breakers.set(key, breaker);
    }

    // Auto check if OPEN state cooldown has expired
    if (breaker.state === CircuitBreakerState.OPEN && breaker.openedAt) {
      const elapsed = Date.now() - breaker.openedAt;
      if (elapsed >= breaker.config.open_duration_ms) {
        breaker.state = CircuitBreakerState.HALF_OPEN;
        breaker.halfOpenAttempts = 0;
        breaker.consecutiveSuccesses = 0;
      }
    }

    return breaker;
  }

  /**
   * Asserts whether a request is permitted to proceed
   */
  public static canExecute(
    providerId: string,
    environment: Environment,
    customConfig?: Partial<CircuitBreakerConfig>
  ): { allowed: boolean; state: CircuitBreakerState; reason?: string } {
    const breaker = this.getStatus(providerId, environment, customConfig);

    if (breaker.state === CircuitBreakerState.OPEN) {
      const remainingCooldown = Math.max(
        0,
        Math.ceil((breaker.openedAt! + breaker.config.open_duration_ms - Date.now()) / 1000)
      );
      return {
        allowed: false,
        state: CircuitBreakerState.OPEN,
        reason: `Circuit breaker is OPEN for provider ${providerId}. Cooldown remaining: ${remainingCooldown}s`,
      };
    }

    if (breaker.state === CircuitBreakerState.HALF_OPEN) {
      if (breaker.halfOpenAttempts >= breaker.config.half_open_max_requests) {
        return {
          allowed: false,
          state: CircuitBreakerState.HALF_OPEN,
          reason: `Circuit breaker is HALF_OPEN and reached max concurrent test probes (${breaker.config.half_open_max_requests})`,
        };
      }
      breaker.halfOpenAttempts++;
    }

    return { allowed: true, state: breaker.state };
  }

  /**
   * Records a successful execution
   */
  public static recordSuccess(providerId: string, environment: Environment): void {
    const breaker = this.getStatus(providerId, environment);
    breaker.lastSuccessTime = Date.now();
    breaker.consecutiveFailures = 0;

    if (breaker.state === CircuitBreakerState.HALF_OPEN) {
      breaker.consecutiveSuccesses++;
      if (breaker.consecutiveSuccesses >= breaker.config.success_threshold) {
        // Recovered
        breaker.state = CircuitBreakerState.CLOSED;
        breaker.halfOpenAttempts = 0;
        breaker.consecutiveSuccesses = 0;
        breaker.openedAt = undefined;
      }
    }
  }

  /**
   * Records a failed execution
   */
  public static recordFailure(
    providerId: string,
    environment: Environment,
    customConfig?: Partial<CircuitBreakerConfig>
  ): void {
    const breaker = this.getStatus(providerId, environment, customConfig);
    breaker.lastFailureTime = Date.now();
    breaker.consecutiveSuccesses = 0;
    breaker.consecutiveFailures++;

    if (breaker.state === CircuitBreakerState.HALF_OPEN) {
      // Immediate trip back to OPEN
      breaker.state = CircuitBreakerState.OPEN;
      breaker.openedAt = Date.now();
      breaker.halfOpenAttempts = 0;
    } else if (breaker.state === CircuitBreakerState.CLOSED) {
      if (breaker.consecutiveFailures >= breaker.config.failure_threshold) {
        breaker.state = CircuitBreakerState.OPEN;
        breaker.openedAt = Date.now();
      }
    }
  }

  /**
   * Admin manual trip
   */
  public static trip(providerId: string, environment: Environment = Environment.SANDBOX): void {
    const breaker = this.getStatus(providerId, environment);
    breaker.state = CircuitBreakerState.OPEN;
    breaker.openedAt = Date.now();
  }

  public static forceTrip(providerId: string, environment: Environment = Environment.SANDBOX): void {
    this.trip(providerId, environment);
  }

  /**
   * Admin manual reset
   */
  public static reset(providerId: string, environment: Environment = Environment.SANDBOX): void {
    const breaker = this.getStatus(providerId, environment);
    breaker.state = CircuitBreakerState.CLOSED;
    breaker.consecutiveFailures = 0;
    breaker.consecutiveSuccesses = 0;
    breaker.halfOpenAttempts = 0;
    breaker.openedAt = undefined;
  }

  public static getState(providerId: string, environment: Environment = Environment.SANDBOX): CircuitBreakerState {
    return this.getStatus(providerId, environment).state;
  }

  /**
   * Returns all active circuit breakers for CMS
   */
  public static getAllStatuses(): CircuitBreakerStatus[] {
    return Array.from(this.breakers.values()).map((b) => this.getStatus(b.providerId, b.environment));
  }
}
