import {
  PaymentMethodCode,
  PaymentMethodContext,
  ProviderRoutingDecision,
  PaymentMethodProviderMapping,
  PaymentMethodStatus,
} from '../../types/payment-method';
import { paymentMethodProviderRepository } from '../../repositories/payment-method-provider.repository';

export class SmartPaymentRouter {
  /**
   * Route to the optimal payment provider for a given method context
   */
  public static async selectProvider(context: PaymentMethodContext): Promise<ProviderRoutingDecision> {
    const mappings = await paymentMethodProviderRepository.findByPaymentMethodCode(context.paymentMethodCode);

    // Filter active mappings
    let candidates = mappings.filter((m) => m.status === PaymentMethodStatus.ACTIVE);

    if (candidates.length === 0) {
      throw new Error(`[SmartPaymentRouter] No active providers mapped for method ${context.paymentMethodCode}`);
    }

    // Filter by amount limits
    candidates = candidates.filter((m) => {
      const min = m.minAmount || 0;
      const max = m.maxAmount || Infinity;
      return context.amount >= min && context.amount <= max;
    });

    if (candidates.length === 0) {
      throw new Error(
        `[SmartPaymentRouter] Nominal Rp ${context.amount.toLocaleString('id-ID')} berada di luar batas provider yang tersedia`
      );
    }

    // Filter by specific channel if requested (e.g. BCA for VA, or GOPAY for EWALLET)
    if (context.channel) {
      const channelFiltered = candidates.filter((m) => {
        const supported = m.routingConfiguration?.supportedChannels;
        if (!supported || supported.length === 0) return true;
        return supported.some((c) => c.toUpperCase() === context.channel?.toUpperCase());
      });

      if (channelFiltered.length > 0) {
        candidates = channelFiltered;
      }
    }

    // Calculate smart composite score for each candidate provider
    const scoredCandidates = candidates.map((mapping) => {
      const score = this.calculateCompositeScore(mapping, context);
      return { mapping, score };
    });

    // Sort by score descending (highest score first)
    scoredCandidates.sort((a, b) => b.score - a.score);

    const primary = scoredCandidates[0].mapping;
    const failoverList = scoredCandidates.slice(1).map((s) => s.mapping.providerCode);

    return {
      selectedProviderId: primary.providerId,
      selectedProviderCode: primary.providerCode,
      routingScore: Math.round(scoredCandidates[0].score),
      failoverProviders: failoverList,
      reason: `Selected via smart score ${Math.round(scoredCandidates[0].score)} (Priority: ${primary.priority}, Health: ${primary.healthScore}%, SR: ${primary.successRate}%, Latency: ${primary.latencyMs}ms)`,
    };
  }

  /**
   * Rule-based composite scoring formula
   * Higher score = better provider
   */
  private static calculateCompositeScore(mapping: PaymentMethodProviderMapping, context: PaymentMethodContext): number {
    // 1. Base score from priority (1 = 100 pts, 2 = 80 pts, 3 = 60 pts, etc.)
    const priorityScore = Math.max(0, 100 - (mapping.priority - 1) * 20);

    // 2. Health & Success Rate (Weight: 40%)
    const healthFactor = (mapping.healthScore || 95) * 0.2;
    const successRateFactor = (mapping.successRate || 98) * 0.2;

    // 3. Latency penalty (Lower is better, e.g. 100ms = 0 penalty, 1000ms = -15 pts)
    const latencyPenalty = Math.min(20, Math.max(0, ((mapping.latencyMs || 150) - 100) / 50));

    // 4. Configured Weight (0-100)
    const configuredWeight = (mapping.routingConfiguration?.weight || 50) * 0.2;

    const totalScore = priorityScore * 0.3 + healthFactor + successRateFactor + configuredWeight - latencyPenalty;
    return Math.max(1, Math.min(100, totalScore));
  }
}
