import {
  Environment,
  OverrideMode,
  RoutingOverrideEntity,
  RoutingRequest,
} from '../../types/payment-routing';
import { auditService } from '../audit/audit.service';
import { ProviderRegistry } from '../provider-gateway/provider-registry.service';

/**
 * Payment Routing Override Service
 * Allows authorized administrators and operations engineers to apply time-bound
 * manual overrides (FORCE, EXCLUDE, PREFER) for emergency incident response,
 * maintenance, or commercial partner steering.
 */
export class PaymentRoutingOverrideService {
  private static overrides: Map<string, RoutingOverrideEntity> = new Map();
  private static initialized = false;

  public static initialize(): void {
    if (this.initialized) return;

    // Seed realistic sample overrides (e.g., active or historical)
    const seedOverrides: RoutingOverrideEntity[] = [
      {
        id: 'ovr_seed_sample_1',
        provider_id: 'prov_tripay',
        provider_code: 'TRIPAY',
        environment: 'ALL',
        mode: OverrideMode.PREFER_PROVIDER,
        start_at: new Date(Date.now() - 3600000).toISOString(),
        end_at: new Date(Date.now() + 86400000 * 2).toISOString(), // 2 days left
        reason: 'Temporary promotional fee discount agreement with TriPay aggregator',
        created_by: 'ops-lead@gateway.local',
        status: 'ACTIVE',
        created_at: new Date(Date.now() - 3600000).toISOString(),
        updated_at: new Date(Date.now() - 3600000).toISOString(),
      },
    ];

    for (const ovr of seedOverrides) {
      this.overrides.set(ovr.id, ovr);
    }

    this.initialized = true;
  }

  /**
   * Retrieves all overrides with automated status expiration checks
   */
  public static getAllOverrides(): RoutingOverrideEntity[] {
    this.initialize();
    const now = new Date().toISOString();

    // Auto-update expired items
    for (const ovr of this.overrides.values()) {
      if (ovr.status === 'ACTIVE' && ovr.end_at < now) {
        ovr.status = 'EXPIRED';
        ovr.updated_at = now;
      }
    }

    return Array.from(this.overrides.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  /**
   * Gets active overrides that apply to the current moment
   */
  public static getActiveOverrides(): RoutingOverrideEntity[] {
    const all = this.getAllOverrides();
    const now = new Date().toISOString();
    return all.filter(
      (ovr) => ovr.status === 'ACTIVE' && ovr.start_at <= now && ovr.end_at >= now
    );
  }

  /**
   * Creates a new time-bound manual override
   */
  public static createOverride(
    override: Omit<RoutingOverrideEntity, 'id' | 'created_at' | 'updated_at' | 'status'>,
    adminEmail = 'operations@gateway.local'
  ): RoutingOverrideEntity {
    this.initialize();
    const id = `ovr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    // Ensure provider code is populated
    let providerCode = override.provider_code;
    if (!providerCode) {
      const prov = ProviderRegistry.getProvider(override.provider_id);
      providerCode = prov ? prov.provider_code : 'UNKNOWN';
    }

    const newOverride: RoutingOverrideEntity = {
      ...override,
      provider_code: providerCode,
      id,
      status: 'ACTIVE',
      created_at: now,
      updated_at: now,
    };

    this.overrides.set(id, newOverride);

    // Audit log
    auditService.recordEvent({
      action: 'PROVIDER_OVERRIDE_CREATED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'ROUTING_OVERRIDE',
      resourceId: id,
      metadata: {
        provider_id: newOverride.provider_id,
        provider_code: newOverride.provider_code,
        mode: newOverride.mode,
        start_at: newOverride.start_at,
        end_at: newOverride.end_at,
        reason: newOverride.reason,
      },
    });

    return newOverride;
  }

  /**
   * Revokes an active override immediately
   */
  public static revokeOverride(id: string, adminEmail = 'operations@gateway.local'): RoutingOverrideEntity {
    this.initialize();
    const ovr = this.overrides.get(id);
    if (!ovr) {
      throw new Error(`Override ${id} not found`);
    }

    ovr.status = 'REVOKED';
    ovr.updated_at = new Date().toISOString();

    auditService.recordEvent({
      action: 'PROVIDER_OVERRIDE_REMOVED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'ROUTING_OVERRIDE',
      resourceId: id,
      metadata: {
        provider_id: ovr.provider_id,
        mode: ovr.mode,
        revoked_at: ovr.updated_at,
      },
    });

    return ovr;
  }

  /**
   * Emergency Disable: Instantly creates an EXCLUDE_PROVIDER override
   */
  public static emergencyDisableProvider(
    providerId: string,
    reason: string,
    durationHours = 24,
    adminEmail = 'security-ops@gateway.local'
  ): RoutingOverrideEntity {
    const prov = ProviderRegistry.getProvider(providerId);
    const now = new Date();
    const end = new Date(now.getTime() + durationHours * 3600000);

    return this.createOverride(
      {
        provider_id: providerId,
        provider_code: prov ? prov.provider_code : providerId,
        environment: 'ALL',
        mode: OverrideMode.EXCLUDE_PROVIDER,
        start_at: now.toISOString(),
        end_at: end.toISOString(),
        reason: `[EMERGENCY OUTAGE/SECURITY] ${reason}`,
        created_by: adminEmail,
      },
      adminEmail
    );
  }

  /**
   * Evaluates active overrides against a routing request
   */
  public static evaluateOverridesForRequest(request: RoutingRequest): {
    forcedProviderId?: string;
    excludedProviderIds: Set<string>;
    preferredProviderBonus: Map<string, number>;
    matchedOverrides: RoutingOverrideEntity[];
  } {
    const active = this.getActiveOverrides();
    let forcedProviderId: string | undefined;
    const excludedProviderIds = new Set<string>();
    const preferredProviderBonus = new Map<string, number>();
    const matchedOverrides: RoutingOverrideEntity[] = [];

    for (const ovr of active) {
      // Check environment match
      if (
        ovr.environment !== 'ALL' &&
        request.environment &&
        ovr.environment !== request.environment
      ) {
        continue;
      }

      // Check service type match
      if (
        ovr.service_type &&
        ovr.service_type !== 'ALL' &&
        request.serviceType &&
        ovr.service_type !== request.serviceType
      ) {
        continue;
      }

      // Check payment method match
      if (
        ovr.payment_method &&
        ovr.payment_method !== 'ALL' &&
        request.paymentMethod &&
        ovr.payment_method !== request.paymentMethod
      ) {
        continue;
      }

      // Check product match
      if (ovr.product_id && request.productId && ovr.product_id !== request.productId) {
        continue;
      }

      // Check merchant match
      if (ovr.merchant_id && request.merchantId && ovr.merchant_id !== request.merchantId) {
        continue;
      }

      matchedOverrides.push(ovr);

      if (ovr.mode === OverrideMode.FORCE_PROVIDER) {
        forcedProviderId = ovr.provider_id;
      } else if (ovr.mode === OverrideMode.EXCLUDE_PROVIDER) {
        excludedProviderIds.add(ovr.provider_id);
      } else if (ovr.mode === OverrideMode.PREFER_PROVIDER) {
        preferredProviderBonus.set(ovr.provider_id, (preferredProviderBonus.get(ovr.provider_id) || 0) + 30);
      }
    }

    return {
      forcedProviderId,
      excludedProviderIds,
      preferredProviderBonus,
      matchedOverrides,
    };
  }
}
