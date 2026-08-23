import {
  Environment,
  ProviderScoreBreakdown,
  RoutingRequest,
  RoutingStrategyType,
} from '../../types/payment-routing';
import { ProviderType } from '../../types/provider-gateway';
import { PaymentMethodCode } from '../../types/payment-method';
import { PaymentRoutingEngine } from './payment-routing.engine';
import { RoutingRuleEngine } from './routing-rule.engine';
import { PaymentRoutingOverrideService } from './payment-routing-override.service';

/**
 * Detailed simulation output structure for the CMS
 */
export interface RoutingSimulationResult {
  request: RoutingRequest;
  selectedProvider?: ProviderScoreBreakdown;
  fallbackChain: ProviderScoreBreakdown[];
  ineligibleProviders: ProviderScoreBreakdown[];
  allCandidates: ProviderScoreBreakdown[];
  matchedRules: {
    ruleId: string;
    ruleName: string;
    priority: number;
    description: string;
  }[];
  activeOverrides: {
    overrideId: string;
    providerCode: string;
    mode: string;
    reason: string;
  }[];
  explanation: {
    headline: string;
    highlights: string[];
    scoreSummary: string;
    comparison: {
      providerCode: string;
      score: number;
      latency: string;
      successRate: string;
      cost: string;
      availability: string;
      status: 'SELECTED' | 'FALLBACK' | 'EXCLUDED';
    }[];
  };
  simulatedAt: string;
}

/**
 * Payment Routing Simulator Service
 * Interactive what-if tool for operations & administrators to simulate,
 * benchmark, and inspect dynamic routing choices before production routing.
 */
export class PaymentRoutingSimulatorService {
  /**
   * Runs an end-to-end routing simulation
   */
  public static simulate(request: Partial<RoutingRequest>): RoutingSimulationResult {
    const fullRequest: RoutingRequest = {
      transactionId: `sim_${Date.now()}`,
      serviceType: request.serviceType || ProviderType.PAYMENT,
      paymentMethod: request.paymentMethod || PaymentMethodCode.QRIS,
      productId: request.productId,
      amount: request.amount || 150000,
      currency: request.currency || 'IDR',
      merchantId: request.merchantId,
      customerId: request.customerId || 'cust_sim_user_1',
      customerSegment: request.customerSegment || 'REGULAR',
      environment: request.environment || Environment.SANDBOX,
      strategy: request.strategy || RoutingStrategyType.SMART_SCORE,
      isFinancialOperation: request.isFinancialOperation ?? true,
    };

    // 1. Run Ranking Pipeline
    const ranking = PaymentRoutingEngine.rankProviders(fullRequest);

    // 2. Extract Matched Rules & Overrides for transparency
    const ruleEval = RoutingRuleEngine.evaluateRules(fullRequest);
    const overrideEval = PaymentRoutingOverrideService.evaluateOverridesForRequest(fullRequest);

    const matchedRules = ruleEval.matchedRules.map((r) => ({
      ruleId: r.id,
      ruleName: r.name,
      priority: r.priority,
      description: r.description,
    }));

    const activeOverrides = overrideEval.matchedOverrides.map((o) => ({
      overrideId: o.id,
      providerCode: o.provider_code,
      mode: o.mode,
      reason: o.reason,
    }));

    // 3. Build Natural Language Explanation
    const selected = ranking.selected;
    const highlights: string[] = [];

    if (selected) {
      highlights.push(`✓ High composite Smart Score: ${selected.totalScore}/100`);
      highlights.push(`✓ Sub-second P95 Latency: ${selected.rawMetrics.p95LatencyMs}ms`);
      highlights.push(`✓ Excellent Success Rate: ${(selected.rawMetrics.successRate * 100).toFixed(1)}%`);
      highlights.push(`✓ Real-time Health Status: ${selected.rawMetrics.healthStatus}`);
      highlights.push(`✓ Product Catalog Availability: ${selected.rawMetrics.productStatus}`);
      if (selected.breakdown.ruleBonusScore > 0) {
        highlights.push(`✓ Matching Priority Business Rule (+${selected.breakdown.ruleBonusScore} bonus points)`);
      }
    }

    const comparison = [
      ...ranking.ranked.map((p, idx) => ({
        providerCode: p.providerCode,
        score: p.totalScore,
        latency: `${p.rawMetrics.p95LatencyMs}ms`,
        successRate: `${(p.rawMetrics.successRate * 100).toFixed(1)}%`,
        cost: p.rawMetrics.costIdr < 1 ? `${(p.rawMetrics.costIdr * 100).toFixed(2)}%` : `Rp ${p.rawMetrics.costIdr.toLocaleString('id-ID')}`,
        availability: p.rawMetrics.productStatus,
        status: idx === 0 ? ('SELECTED' as const) : ('FALLBACK' as const),
      })),
      ...ranking.ineligible.map((p) => ({
        providerCode: p.providerCode,
        score: 0,
        latency: 'N/A',
        successRate: 'N/A',
        cost: 'N/A',
        availability: p.rejectionReasons[0] || 'EXCLUDED',
        status: 'EXCLUDED' as const,
      })),
    ];

    const headline = selected
      ? `Primary Route Selected: ${selected.providerName} (${selected.providerCode})`
      : 'Routing Inconclusive: No eligible providers found.';

    const scoreSummary = selected
      ? `${selected.providerCode} scored highest across Success Rate (${selected.breakdown.successScore}pts), Response Speed (${selected.breakdown.responseScore}pts), Health (${selected.breakdown.healthScore}pts), and Priority (${selected.breakdown.priorityScore}pts).`
      : 'All candidate providers failed eligibility constraints.';

    return {
      request: fullRequest,
      selectedProvider: selected,
      fallbackChain: ranking.fallbackList,
      ineligibleProviders: ranking.ineligible,
      allCandidates: [...ranking.ranked, ...ranking.ineligible],
      matchedRules,
      activeOverrides,
      explanation: {
        headline,
        highlights,
        scoreSummary,
        comparison,
      },
      simulatedAt: new Date().toISOString(),
    };
  }
}
