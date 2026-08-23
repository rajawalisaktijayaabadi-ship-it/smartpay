import { paymentProviderRepository } from '../../repositories/payment-provider.repository';
import {
  PaymentMethodCategory,
  PaymentProvider,
  PaymentErrorCode,
  ProviderHealthStatus,
} from '../../types/payment-gateway';

export class PaymentRoutingService {
  /**
   * Select optimal payment provider based on method, amount, limits, priority & health status
   */
  static async selectProvider(params: {
    method: PaymentMethodCategory;
    amount: number;
    preferredProviderId?: string;
  }): Promise<PaymentProvider> {
    const { method, amount, preferredProviderId } = params;

    // 1. If explicit preferred provider given, check applicability
    if (preferredProviderId && preferredProviderId !== 'AUTO') {
      const provider = await paymentProviderRepository.findById(preferredProviderId);
      if (
        provider &&
        provider.status === 'ACTIVE' &&
        provider.supportedMethods.includes(method) &&
        provider.healthStatus !== ProviderHealthStatus.DOWN
      ) {
        this.validateLimits(provider, amount);
        return provider;
      }
    }

    // 2. Query all active providers supporting method
    const candidates = await paymentProviderRepository.findActiveByMethod(method);

    if (candidates.length === 0) {
      const error: any = new Error(
        `[PaymentRoutingService] No active payment provider available for payment method: ${method}`
      );
      error.code = PaymentErrorCode.PAYMENT_PROVIDER_UNAVAILABLE;
      error.status = 503;
      throw error;
    }

    // Filter by amount limits & healthy status first
    const compliant = candidates.filter((p) => {
      const withinMin = !p.limits.minAmount || amount >= p.limits.minAmount;
      const withinMax = !p.limits.maxAmount || amount <= p.limits.maxAmount;
      return withinMin && withinMax;
    });

    if (compliant.length === 0) {
      const error: any = new Error(
        `[PaymentRoutingService] Amount ${amount} is outside configured limits for method ${method}`
      );
      error.code = PaymentErrorCode.PROVIDER_LIMIT_EXCEEDED;
      error.status = 400;
      throw error;
    }

    // Sort compliant: Health status (HEALTHY > DEGRADED), then priority (1 = highest), then latency
    compliant.sort((a, b) => {
      if (a.healthStatus === ProviderHealthStatus.HEALTHY && b.healthStatus !== ProviderHealthStatus.HEALTHY) return -1;
      if (b.healthStatus === ProviderHealthStatus.HEALTHY && a.healthStatus !== ProviderHealthStatus.HEALTHY) return 1;
      if (a.priority !== b.priority) return a.priority - b.priority;
      return (a.latencyMs || 200) - (b.latencyMs || 200);
    });

    return compliant[0];
  }

  private static validateLimits(provider: PaymentProvider, amount: number): void {
    if (provider.limits.minAmount && amount < provider.limits.minAmount) {
      const error: any = new Error(
        `[PaymentRoutingService] Amount ${amount} is below provider min limit of ${provider.limits.minAmount}`
      );
      error.code = PaymentErrorCode.PROVIDER_LIMIT_EXCEEDED;
      error.status = 400;
      throw error;
    }
    if (provider.limits.maxAmount && amount > provider.limits.maxAmount) {
      const error: any = new Error(
        `[PaymentRoutingService] Amount ${amount} exceeds provider max limit of ${provider.limits.maxAmount}`
      );
      error.code = PaymentErrorCode.PROVIDER_LIMIT_EXCEEDED;
      error.status = 400;
      throw error;
    }
  }
}
