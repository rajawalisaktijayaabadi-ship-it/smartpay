import { paymentProviderRepository } from '../../repositories/payment-provider.repository';
import { ProviderHealthStatus } from '../../types/payment-gateway';

export class ProviderHealthService {
  /**
   * Record telemetry response and update health status
   */
  static async recordTelemetry(params: {
    providerId: string;
    latencyMs: number;
    isSuccess: boolean;
    isTimeout?: boolean;
  }): Promise<void> {
    const { providerId, latencyMs, isSuccess, isTimeout } = params;
    const provider = await paymentProviderRepository.findById(providerId);
    if (!provider) return;

    // Moving average update for latency & success rate
    const currentLatency = provider.latencyMs || 150;
    const newLatency = Math.round((currentLatency * 4 + latencyMs) / 5);

    const currentSuccessRate = provider.successRate || 99;
    const newSuccessRate = isSuccess
      ? Math.min(100, (currentSuccessRate * 9 + 100) / 10)
      : Math.max(0, (currentSuccessRate * 9 + 0) / 10);

    let healthStatus = provider.healthStatus;
    if (isTimeout || newSuccessRate < 80) {
      healthStatus = ProviderHealthStatus.DEGRADED;
    } else if (newSuccessRate < 50) {
      healthStatus = ProviderHealthStatus.DOWN;
    } else {
      healthStatus = ProviderHealthStatus.HEALTHY;
    }

    await paymentProviderRepository.update(provider.id, {
      latencyMs: newLatency,
      successRate: Number(newSuccessRate.toFixed(1)),
      healthStatus,
    });
  }
}
