import {
  PPOBAvailabilityStatus,
  PPOBProductEntity,
  PPOBProductStatus,
  ProviderProductStatus,
} from '../../types/ppob';
import { Environment, ProviderStatus } from '../../types/provider-gateway';
import { ProviderProductMappingService } from './provider-product-mapping.service';
import { ProviderRegistry } from '../provider-gateway/provider-registry.service';
import { ProviderCircuitBreaker } from '../provider-gateway/provider-circuit-breaker.service';
import { CircuitBreakerState } from '../../types/provider-gateway';
import { auditService } from '../audit/audit.service';

interface CachedAvailability {
  status: PPOBAvailabilityStatus;
  checkedAt: number;
  availableProviderCount: number;
  totalMappedProviders: number;
  details: string;
}

/**
 * PPOB Availability Service
 * Aggregates multi-provider health, maintenance, stock states, and circuit breaker status with intelligent caching (TTL)
 */
export class PPOBAvailabilityService {
  private static cache: Map<string, CachedAvailability> = new Map();
  private static TTL_MS = 60 * 1000; // 60 seconds TTL

  /**
   * Evaluates overall product availability across all mapped upstream providers
   */
  public static checkProductAvailability(
    product: PPOBProductEntity,
    environment: Environment = Environment.SANDBOX,
    forceRefresh = false
  ): {
    status: PPOBAvailabilityStatus;
    isAvailable: boolean;
    availableProviderCount: number;
    totalMappedProviders: number;
    details: string;
  } {
    const cacheKey = `${product.id}_${environment}`;
    const cached = this.cache.get(cacheKey);
    const now = Date.now();

    if (!forceRefresh && cached && now - cached.checkedAt < this.TTL_MS) {
      return {
        status: cached.status,
        isAvailable: cached.status === PPOBAvailabilityStatus.AVAILABLE,
        availableProviderCount: cached.availableProviderCount,
        totalMappedProviders: cached.totalMappedProviders,
        details: cached.details,
      };
    }

    // 1. Check Product Master Status
    if (product.status === PPOBProductStatus.MAINTENANCE) {
      const res = {
        status: PPOBAvailabilityStatus.MAINTENANCE,
        isAvailable: false,
        availableProviderCount: 0,
        totalMappedProviders: 0,
        details: 'Produk sedang dalam jadwal pemeliharaan sistem (Maintenance)',
      };
      this.cache.set(cacheKey, { ...res, checkedAt: now });
      return res;
    }

    if (product.status === PPOBProductStatus.INACTIVE || product.status === PPOBProductStatus.ARCHIVED) {
      const res = {
        status: PPOBAvailabilityStatus.UNAVAILABLE,
        isAvailable: false,
        availableProviderCount: 0,
        totalMappedProviders: 0,
        details: 'Produk dinonaktifkan oleh administrator',
      };
      this.cache.set(cacheKey, { ...res, checkedAt: now });
      return res;
    }

    // 2. Query Mapped Upstream Providers
    const mappings = ProviderProductMappingService.getMappingsByProductId(product.id);
    if (mappings.length === 0) {
      const res = {
        status: PPOBAvailabilityStatus.PROVIDER_UNAVAILABLE,
        isAvailable: false,
        availableProviderCount: 0,
        totalMappedProviders: 0,
        details: 'Belum ada provider gateway yang dipetakan ke produk ini',
      };
      this.cache.set(cacheKey, { ...res, checkedAt: now });
      return res;
    }

    let availableCount = 0;
    const providerStatuses: string[] = [];

    for (const mapping of mappings) {
      if (mapping.status !== ProviderProductStatus.ACTIVE) {
        providerStatuses.push(`${mapping.provider_sku}: Inactive`);
        continue;
      }

      if (mapping.availability_status !== PPOBAvailabilityStatus.AVAILABLE) {
        providerStatuses.push(`${mapping.provider_sku}: ${mapping.availability_status}`);
        continue;
      }

      // Check Provider Circuit Breaker
      const cbState = ProviderCircuitBreaker.getState(mapping.provider_id, environment);
      if (cbState === CircuitBreakerState.OPEN) {
        providerStatuses.push(`${mapping.provider_sku}: Circuit Breaker OPEN`);
        continue;
      }

      // Check Provider Entity
      const prov = ProviderRegistry.getProviderById(mapping.provider_id);
      if (prov && prov.status !== ProviderStatus.ACTIVE) {
        providerStatuses.push(`${mapping.provider_sku}: Provider Disabled`);
        continue;
      }

      availableCount++;
    }

    let finalStatus: PPOBAvailabilityStatus = PPOBAvailabilityStatus.AVAILABLE;
    let details = `${availableCount} dari ${mappings.length} provider upstream siap melayani transaksi`;

    if (availableCount === 0) {
      finalStatus = PPOBAvailabilityStatus.PROVIDER_UNAVAILABLE;
      details = `Semua ${mappings.length} provider upstream sedang gangguan: [${providerStatuses.join(', ')}]`;
    }

    const evaluated = {
      status: finalStatus,
      isAvailable: finalStatus === PPOBAvailabilityStatus.AVAILABLE,
      availableProviderCount: availableCount,
      totalMappedProviders: mappings.length,
      details,
    };

    this.cache.set(cacheKey, { ...evaluated, checkedAt: now });
    return evaluated;
  }

  /**
   * Updates availability status of a specific provider mapping manually or via webhook
   */
  public static setMappingAvailability(
    mappingId: string,
    status: PPOBAvailabilityStatus,
    adminEmail = 'system@ppob.local'
  ): void {
    const mapping = ProviderProductMappingService.getMappingById(mappingId);
    if (!mapping) return;

    ProviderProductMappingService.updateMapping(mappingId, {
      availability_status: status,
    }, adminEmail);

    // Invalidate cache
    this.cache.delete(`${mapping.product_id}_${Environment.SANDBOX}`);
    this.cache.delete(`${mapping.product_id}_${Environment.PRODUCTION}`);

    auditService.recordEvent({
      action: 'PRODUCT_AVAILABILITY_CHANGED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PROVIDER_PRODUCT',
      resourceId: mappingId,
      metadata: { newStatus: status, productId: mapping.product_id },
    });
  }

  public static clearCache(): void {
    this.cache.clear();
  }
}
