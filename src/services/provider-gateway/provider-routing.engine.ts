import {
  Environment,
  HealthStatus,
  PaymentProviderEntity,
  ProviderCapability,
  ProviderRouteDecision,
  ProviderType,
  RoutingStrategy,
} from '../../types/provider-gateway';
import { ProviderRegistry } from './provider-registry.service';
import { ProviderCircuitBreaker } from './provider-circuit-breaker.service';
import { ProviderHealthService } from './provider-health.service';

export interface RouteRequest {
  serviceType: ProviderType;
  requiredCapability?: ProviderCapability;
  amount?: number;
  currency?: string;
  environment?: Environment;
  strategy?: RoutingStrategy;
  merchantId?: string;
}

export class ProviderRoutingEngine {
  /**
   * Evaluates available providers and decides the primary and fallback routing path
   */
  public static selectRoute(req: RouteRequest): ProviderRouteDecision {
    ProviderRegistry.initialize();

    const env = req.environment || Environment.SANDBOX;
    const strategy = req.strategy || RoutingStrategy.HEALTH_BASED;

    // 1. Fetch eligible candidates
    const allProviders = ProviderRegistry.getProviders({ environment: env });

    const candidates = allProviders.filter((prov) => {
      // Must match service type or be GENERAL
      const typeMatches =
        prov.provider_type === req.serviceType ||
        prov.provider_type === ProviderType.GENERAL ||
        (req.serviceType === ProviderType.PULSA && prov.provider_type === ProviderType.PPOB) ||
        (req.serviceType === ProviderType.PLN && prov.provider_type === ProviderType.PPOB) ||
        (req.serviceType === ProviderType.GAME && prov.provider_type === ProviderType.PPOB);

      if (!typeMatches) return false;

      // Must be active and fully deployed
      if (prov.status !== 'ACTIVE' || prov.activation_stage !== 'ACTIVE') return false;

      // Must not be in scheduled maintenance
      if (prov.maintenance_window?.is_in_maintenance) return false;

      // Circuit Breaker must not be OPEN
      const cb = ProviderCircuitBreaker.getStatus(prov.id, env);
      if (cb.state === 'OPEN') return false;

      // Check Capability
      if (req.requiredCapability) {
        const caps = ProviderRegistry.getCapabilities(prov.id);
        if (!caps.includes(req.requiredCapability)) {
          return false;
        }
      }

      // Check Limits if amount provided
      if (req.amount !== undefined && req.amount > 0) {
        const limits = ProviderRegistry.getLimits(prov.id);
        if (limits) {
          if (req.amount < limits.min_amount || req.amount > limits.max_amount) {
            return false;
          }
          if (limits.current_daily_usage + req.amount > limits.daily_limit) {
            return false;
          }
        }
      }

      return true;
    });

    if (candidates.length === 0) {
      throw new Error(
        `No available provider found for ServiceType: ${req.serviceType}${
          req.requiredCapability ? ` with capability ${req.requiredCapability}` : ''
        }`
      );
    }

    // 2. Score Candidates
    const metricsMap = ProviderHealthService.getAllMetrics();

    const scoredCandidates = candidates.map((prov) => {
      let score = 100;
      const metric = metricsMap.get(prov.id);

      // Health Penalty
      if (prov.health_status === HealthStatus.DOWN) score -= 90;
      else if (prov.health_status === HealthStatus.DEGRADED) score -= 35;

      // Priority Bonus (Priority 1 gets +30, Priority 2 gets +20, etc.)
      const priorityBonus = Math.max(0, 40 - prov.priority * 10);
      score += priorityBonus;

      // Success Rate Bonus
      if (metric && metric.total_requests > 5) {
        const successRate = metric.successful_requests / metric.total_requests;
        score += successRate * 25;

        // Latency Penalty
        if (metric.average_latency_ms > 2000) {
          score -= 15;
        }
      } else {
        score += 20; // Default optimistic bonus for low sample
      }

      return { provider: prov, score: Math.max(1, Math.round(score)) };
    });

    // 3. Apply Strategy Sorting
    let selectedProvider: PaymentProviderEntity;
    let fallbackProviders: PaymentProviderEntity[] = [];
    let routingReason = '';

    switch (strategy) {
      case RoutingStrategy.WEIGHTED: {
        // Probabilistic selection based on weight
        const totalWeight = candidates.reduce((sum, c) => sum + (c.weight || 50), 0);
        let random = Math.random() * totalWeight;
        let picked = candidates[0];

        for (const cand of candidates) {
          random -= cand.weight || 50;
          if (random <= 0) {
            picked = cand;
            break;
          }
        }
        selectedProvider = picked;
        fallbackProviders = candidates.filter((c) => c.id !== picked.id);
        routingReason = `Weighted routing selected ${selectedProvider.provider_name} (${selectedProvider.weight}% weight)`;
        break;
      }

      case RoutingStrategy.PRIORITY: {
        scoredCandidates.sort((a, b) => a.provider.priority - b.provider.priority);
        selectedProvider = scoredCandidates[0].provider;
        fallbackProviders = scoredCandidates.slice(1).map((s) => s.provider);
        routingReason = `Priority-based selection: Rank #${selectedProvider.priority} chosen`;
        break;
      }

      case RoutingStrategy.LOWEST_LATENCY: {
        scoredCandidates.sort((a, b) => {
          const latA = metricsMap.get(a.provider.id)?.average_latency_ms || 100;
          const latB = metricsMap.get(b.provider.id)?.average_latency_ms || 100;
          return latA - latB;
        });
        selectedProvider = scoredCandidates[0].provider;
        fallbackProviders = scoredCandidates.slice(1).map((s) => s.provider);
        routingReason = `Lowest latency routing selected ${selectedProvider.provider_name}`;
        break;
      }

      case RoutingStrategy.LEAST_FAILURE: {
        scoredCandidates.sort((a, b) => {
          const failA = metricsMap.get(a.provider.id)?.failed_requests || 0;
          const failB = metricsMap.get(b.provider.id)?.failed_requests || 0;
          return failA - failB;
        });
        selectedProvider = scoredCandidates[0].provider;
        fallbackProviders = scoredCandidates.slice(1).map((s) => s.provider);
        routingReason = `Least failure routing selected ${selectedProvider.provider_name}`;
        break;
      }

      case RoutingStrategy.HEALTH_BASED:
      default: {
        scoredCandidates.sort((a, b) => b.score - a.score);
        selectedProvider = scoredCandidates[0].provider;
        fallbackProviders = scoredCandidates.slice(1).map((s) => s.provider);
        routingReason = `Health-based composite score (${scoredCandidates[0].score}/100) chose ${selectedProvider.provider_name}`;
        break;
      }
    }

    return {
      selectedProvider,
      fallbackProviders,
      routingStrategyUsed: strategy,
      routingReason,
      score: scoredCandidates.find((s) => s.provider.id === selectedProvider.id)?.score || 95,
    };
  }
}
