import {
  CircuitBreakerState,
  Environment,
  HealthStatus,
  PaymentProviderEntity,
  ProviderCapability,
  ProviderStatus,
  ProviderType,
} from '../../types/provider-gateway';
import {
  ProductAvailabilityStatus,
  RoutingRequest,
} from '../../types/payment-routing';
import { ProviderRegistry } from '../provider-gateway/provider-registry.service';
import { ProviderCircuitBreaker } from '../provider-gateway/provider-circuit-breaker.service';
import { ProviderRateLimiter } from '../provider-gateway/provider-rate-limiter.service';
import { ProductAvailabilityService } from './product-availability.service';

/**
 * Detailed eligibility evaluation result for a provider
 */
export interface ProviderEligibilityResult {
  provider: PaymentProviderEntity;
  isEligible: boolean;
  rejectionReasons: string[];
}

/**
 * Payment Eligibility Engine
 * Performs strict pre-scoring filtering to eliminate non-compliant, down, or unsupported providers.
 */
export class PaymentEligibilityEngine {
  /**
   * Filters all registered providers against the request parameters and real-time operational constraints.
   */
  public static filterEligibleProviders(
    request: RoutingRequest,
    excludedProviderIds?: Set<string>
  ): {
    eligible: PaymentProviderEntity[];
    ineligible: ProviderEligibilityResult[];
  } {
    const allProviders = ProviderRegistry.getProviders();
    const eligible: PaymentProviderEntity[] = [];
    const ineligible: ProviderEligibilityResult[] = [];

    for (const provider of allProviders) {
      const reasons: string[] = [];

      // 1. Manual Exclusion check (Override or Rule)
      if (excludedProviderIds && excludedProviderIds.has(provider.id)) {
        reasons.push('EXCLUDED_BY_MANUAL_OVERRIDE_OR_RULE');
      }

      // 2. Operational Status Filter (INACTIVE, SUSPENDED, MAINTENANCE)
      if (provider.status === ProviderStatus.INACTIVE) {
        reasons.push('PROVIDER_INACTIVE');
      } else if (provider.status === ProviderStatus.SUSPENDED) {
        reasons.push('PROVIDER_SUSPENDED');
      } else if (provider.status === ProviderStatus.MAINTENANCE) {
        reasons.push('PROVIDER_IN_MAINTENANCE');
      }

      // 3. Health Status Filter (DOWN excluded completely)
      if (provider.health_status === HealthStatus.DOWN) {
        reasons.push('PROVIDER_HEALTH_DOWN');
      }

      // 4. Environment Check
      if (request.environment && provider.environment !== request.environment) {
        reasons.push(`ENVIRONMENT_MISMATCH (Req: ${request.environment}, Prov: ${provider.environment})`);
      }

      // 5. Service Type / Provider Type Compatibility
      if (request.serviceType && !this.isServiceTypeCompatible(provider.provider_type, request.serviceType)) {
        reasons.push(`SERVICE_TYPE_MISMATCH (Req: ${request.serviceType}, Prov: ${provider.provider_type})`);
      }

      // 6. Provider Capability Check
      if (request.requiredCapability) {
        const caps = ProviderRegistry.getCapabilities(provider.id);
        const hasCap = caps.includes(request.requiredCapability);
        if (!hasCap) {
          reasons.push(`CAPABILITY_UNSUPPORTED: ${request.requiredCapability}`);
        }
      }

      // 7. Circuit Breaker Open Check
      const cbStatus = ProviderCircuitBreaker.getStatus(provider.id, provider.environment);
      if (cbStatus.state === CircuitBreakerState.OPEN) {
        reasons.push('CIRCUIT_BREAKER_OPEN (Automatic outage protection triggered)');
      }

      // 8. Product Availability Check (Crucial for PPOB / digital SKUs)
      if (request.productId) {
        const prodStatus = ProductAvailabilityService.getProductStatus(request.productId, provider.id);
        if (prodStatus === ProductAvailabilityStatus.NOT_SUPPORTED) {
          reasons.push(`PRODUCT_NOT_SUPPORTED (${request.productId})`);
        } else if (prodStatus === ProductAvailabilityStatus.TEMPORARILY_UNAVAILABLE) {
          reasons.push(`PRODUCT_TEMPORARILY_UNAVAILABLE (${request.productId})`);
        } else if (prodStatus === ProductAvailabilityStatus.MAINTENANCE) {
          reasons.push(`PRODUCT_IN_MAINTENANCE (${request.productId})`);
        }
      }

      // 9. Transaction Amount Range Limit
      const limits = ProviderRegistry.getLimits(provider.id);
      if (limits) {
        if (request.amount < limits.min_amount) {
          reasons.push(`AMOUNT_BELOW_MIN_LIMIT (Min: ${limits.min_amount}, Req: ${request.amount})`);
        }
        if (limits.max_amount > 0 && request.amount > limits.max_amount) {
          reasons.push(`AMOUNT_EXCEEDS_MAX_LIMIT (Max: ${limits.max_amount}, Req: ${request.amount})`);
        }
      }

      // 10. Rate Limiting Check
      const rateLimitCheck = ProviderRateLimiter.checkLimit(provider.id, provider.environment);
      if (!rateLimitCheck.allowed) {
        reasons.push(`RATE_LIMIT_EXCEEDED (Current RPM: ${rateLimitCheck.currentRpm}/${rateLimitCheck.limitRpm})`);
      }

      // Conclusion
      if (reasons.length === 0) {
        eligible.push(provider);
      } else {
        ineligible.push({
          provider,
          isEligible: false,
          rejectionReasons: reasons,
        });
      }
    }

    return { eligible, ineligible };
  }

  /**
   * Checks compatibility between ProviderType and Request ServiceType
   */
  private static isServiceTypeCompatible(
    providerType: ProviderType,
    requestServiceType: ProviderType
  ): boolean {
    if (providerType === ProviderType.GENERAL) return true;
    if (providerType === requestServiceType) return true;

    // PPOB aggregators can handle PLN, Pulsa, Data, PDAM, BPJS, Voucher, Game
    if (
      providerType === ProviderType.PPOB &&
      [
        ProviderType.PLN,
        ProviderType.PULSA,
        ProviderType.DATA,
        ProviderType.PDAM,
        ProviderType.BPJS,
        ProviderType.INTERNET,
        ProviderType.TV,
        ProviderType.MULTIFINANCE,
        ProviderType.VOUCHER,
        ProviderType.GAME,
      ].includes(requestServiceType)
    ) {
      return true;
    }

    // Payment aggregators can handle PAYMENT requests
    if (providerType === ProviderType.PAYMENT && requestServiceType === ProviderType.PAYMENT) {
      return true;
    }

    return false;
  }
}
