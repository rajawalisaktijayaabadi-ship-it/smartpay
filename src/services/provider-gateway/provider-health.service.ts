import {
  Environment,
  HealthStatus,
  ProviderHealthCheckEntity,
  ProviderHealthCheckResult,
  ProviderMetricEntity,
} from '../../types/provider-gateway';

const HEALTH_CHECK_HISTORY: ProviderHealthCheckEntity[] = [];
const METRICS_MAP = new Map<string, ProviderMetricEntity>();

export class ProviderHealthService {
  /**
   * Records a health check result in history
   */
  public static recordHealthCheck(
    providerId: string,
    environment: Environment,
    result: ProviderHealthCheckResult
  ): ProviderHealthCheckEntity {
    const entry: ProviderHealthCheckEntity = {
      id: `hc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      provider_id: providerId,
      environment,
      status: result.status,
      latency_ms: result.latencyMs,
      http_status: result.httpStatus,
      details: result.message,
      checked_at: result.checkedAt || new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    HEALTH_CHECK_HISTORY.unshift(entry);

    // Keep history capped to last 200 items in memory
    if (HEALTH_CHECK_HISTORY.length > 200) {
      HEALTH_CHECK_HISTORY.pop();
    }

    return entry;
  }

  /**
   * Retrieves health check history
   */
  public static getHealthHistory(providerId?: string, limit = 50): ProviderHealthCheckEntity[] {
    if (!providerId) return HEALTH_CHECK_HISTORY.slice(0, limit);
    return HEALTH_CHECK_HISTORY.filter((h) => h.provider_id === providerId).slice(0, limit);
  }

  /**
   * Updates provider execution metrics
   */
  public static updateMetric(
    providerId: string,
    isSuccess: boolean,
    isTimeout: boolean,
    isRetried: boolean,
    isCircuitOpen: boolean,
    latencyMs: number
  ): ProviderMetricEntity {
    let metric = METRICS_MAP.get(providerId);

    if (!metric) {
      metric = {
        id: `met_${providerId}`,
        provider_id: providerId,
        total_requests: 0,
        successful_requests: 0,
        failed_requests: 0,
        timeout_requests: 0,
        retried_requests: 0,
        circuit_breaker_trips: 0,
        average_latency_ms: 0,
        last_calculated_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      METRICS_MAP.set(providerId, metric);
    }

    metric.total_requests++;
    if (isSuccess) metric.successful_requests++;
    else metric.failed_requests++;

    if (isTimeout) metric.timeout_requests++;
    if (isRetried) metric.retried_requests++;
    if (isCircuitOpen) metric.circuit_breaker_trips++;

    // Rolling average latency
    const prevAvg = metric.average_latency_ms;
    const count = metric.total_requests;
    metric.average_latency_ms = Math.round(prevAvg + (latencyMs - prevAvg) / count);
    metric.last_calculated_at = new Date().toISOString();
    metric.updated_at = new Date().toISOString();

    return metric;
  }

  /**
   * Returns metrics for all providers
   */
  public static getAllMetrics(): Map<string, ProviderMetricEntity> {
    return METRICS_MAP;
  }

  /**
   * Calculates overall health status from metrics and checks
   */
  public static calculateHealthStatus(providerId: string): HealthStatus {
    const metric = METRICS_MAP.get(providerId);
    if (!metric || metric.total_requests === 0) {
      return HealthStatus.HEALTHY; // Default optimistic until tested
    }

    const failureRate = metric.failed_requests / metric.total_requests;
    const timeoutRate = metric.timeout_requests / metric.total_requests;

    if (failureRate >= 0.5 || timeoutRate >= 0.4 || metric.circuit_breaker_trips > 5) {
      return HealthStatus.DOWN;
    } else if (failureRate >= 0.15 || timeoutRate >= 0.1 || metric.average_latency_ms > 3000) {
      return HealthStatus.DEGRADED;
    }

    return HealthStatus.HEALTHY;
  }
}
