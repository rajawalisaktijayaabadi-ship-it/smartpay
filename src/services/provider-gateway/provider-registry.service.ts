import {
  ActivationStage,
  Environment,
  HealthStatus,
  PaymentProviderEntity,
  ProviderCapability,
  ProviderCapabilityEntity,
  ProviderEndpointEntity,
  ProviderLimitEntity,
  ProviderStatus,
  ProviderType,
} from '../../types/provider-gateway';
import { ProviderAdapter } from './adapters/provider.adapter.interface';
import { MidtransProviderAdapter } from './adapters/midtrans.provider.adapter';
import { XenditProviderAdapter } from './adapters/xendit.provider.adapter';
import { TriPayProviderAdapter } from './adapters/tripay.provider.adapter';
import { IakPpobProviderAdapter } from './adapters/iak-ppob.provider.adapter';
import { DigiflazzPpobProviderAdapter } from './adapters/digiflazz-ppob.provider.adapter';
import { VipPaymentProviderAdapter } from './adapters/vip-payment.provider.adapter';
import { GeneralRestProviderAdapter } from './adapters/general-rest.provider.adapter';
import { ProviderCircuitBreaker } from './provider-circuit-breaker.service';

/**
 * Enterprise Provider Registry
 * Master central repository for all payment, PPOB, utility, and digital providers.
 */
export class ProviderRegistry {
  private static providers = new Map<string, PaymentProviderEntity>();
  private static adapters = new Map<string, ProviderAdapter>();
  private static endpoints = new Map<string, ProviderEndpointEntity[]>();
  private static capabilities = new Map<string, ProviderCapabilityEntity[]>();
  private static limits = new Map<string, ProviderLimitEntity>();
  private static initialized = false;

  /**
   * Initializes default seed providers
   */
  public static initialize(): void {
    if (this.initialized) return;

    // 1. Midtrans
    const midtrans: PaymentProviderEntity = {
      id: 'prov_midtrans',
      provider_code: 'MIDTRANS',
      provider_name: 'Midtrans Payment Gateway',
      provider_type: ProviderType.PAYMENT,
      description: 'GoTo Financial enterprise payment gateway supporting Snap, QRIS, Virtual Accounts & Cards',
      status: ProviderStatus.ACTIVE,
      environment: Environment.SANDBOX,
      base_url: 'https://api.sandbox.midtrans.com/v2',
      api_version: 'v2.0',
      priority: 1,
      weight: 80,
      timeout_ms: 10000,
      retry_policy: {
        max_attempts: 3,
        initial_delay_ms: 500,
        max_delay_ms: 3000,
        backoff_strategy: 'EXPONENTIAL',
        jitter: true,
      },
      circuit_breaker_policy: {
        failure_threshold: 5,
        success_threshold: 2,
        open_duration_ms: 30000,
        half_open_max_requests: 3,
        rolling_window_ms: 60000,
      },
      health_status: HealthStatus.HEALTHY,
      last_health_check: new Date().toISOString(),
      activation_stage: 'ACTIVE',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.register(midtrans, new MidtransProviderAdapter());

    // 2. Xendit
    const xendit: PaymentProviderEntity = {
      id: 'prov_xendit',
      provider_code: 'XENDIT',
      provider_name: 'Xendit Gateway',
      provider_type: ProviderType.PAYMENT,
      description: 'Regional payment infrastructure for invoices, QRIS, E-Wallets and Retail',
      status: ProviderStatus.ACTIVE,
      environment: Environment.SANDBOX,
      base_url: 'https://api.xendit.co',
      api_version: 'v1.0',
      priority: 2,
      weight: 60,
      timeout_ms: 8000,
      retry_policy: {
        max_attempts: 3,
        initial_delay_ms: 600,
        max_delay_ms: 3000,
        backoff_strategy: 'EXPONENTIAL',
        jitter: true,
      },
      circuit_breaker_policy: {
        failure_threshold: 5,
        success_threshold: 2,
        open_duration_ms: 30000,
        half_open_max_requests: 3,
        rolling_window_ms: 60000,
      },
      health_status: HealthStatus.HEALTHY,
      last_health_check: new Date().toISOString(),
      activation_stage: 'ACTIVE',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.register(xendit, new XenditProviderAdapter());

    // 3. TriPay
    const tripay: PaymentProviderEntity = {
      id: 'prov_tripay',
      provider_code: 'TRIPAY',
      provider_name: 'TriPay Indonesia',
      provider_type: ProviderType.PAYMENT,
      description: 'Competitive fee payment aggregator for automated QRIS & Virtual Accounts',
      status: ProviderStatus.ACTIVE,
      environment: Environment.SANDBOX,
      base_url: 'https://tripay.co.id/api-sandbox',
      api_version: 'v1.2',
      priority: 3,
      weight: 40,
      timeout_ms: 10000,
      retry_policy: {
        max_attempts: 2,
        initial_delay_ms: 500,
        max_delay_ms: 2000,
        backoff_strategy: 'LINEAR',
        jitter: true,
      },
      circuit_breaker_policy: {
        failure_threshold: 5,
        success_threshold: 2,
        open_duration_ms: 30000,
        half_open_max_requests: 3,
        rolling_window_ms: 60000,
      },
      health_status: HealthStatus.HEALTHY,
      last_health_check: new Date().toISOString(),
      activation_stage: 'ACTIVE',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.register(tripay, new TriPayProviderAdapter());

    // 4. IAK PPOB
    const iak: PaymentProviderEntity = {
      id: 'prov_iak_ppob',
      provider_code: 'IAK_PPOB',
      provider_name: 'IAK Postpaid & Prepaid',
      provider_type: ProviderType.PPOB,
      description: 'Comprehensive PPOB API for Pulsa, Data, PLN, PDAM, BPJS, Internet & TV',
      status: ProviderStatus.ACTIVE,
      environment: Environment.SANDBOX,
      base_url: 'https://testpostpaid.mobilepulsa.net/api/v1',
      api_version: 'v1.0',
      priority: 1,
      weight: 90,
      timeout_ms: 15000,
      retry_policy: {
        max_attempts: 3,
        initial_delay_ms: 800,
        max_delay_ms: 4000,
        backoff_strategy: 'EXPONENTIAL',
        jitter: true,
      },
      circuit_breaker_policy: {
        failure_threshold: 4,
        success_threshold: 2,
        open_duration_ms: 45000,
        half_open_max_requests: 2,
        rolling_window_ms: 60000,
      },
      health_status: HealthStatus.HEALTHY,
      last_health_check: new Date().toISOString(),
      activation_stage: 'ACTIVE',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.register(iak, new IakPpobProviderAdapter());

    // 5. Digiflazz PPOB
    const digiflazz: PaymentProviderEntity = {
      id: 'prov_digiflazz_ppob',
      provider_code: 'DIGIFLAZZ_PPOB',
      provider_name: 'Digiflazz Digital Hub',
      provider_type: ProviderType.PPOB,
      description: 'Fast H2H digital aggregation for Pulsa, PLN tokens, Game vouchers and Multifinance',
      status: ProviderStatus.ACTIVE,
      environment: Environment.SANDBOX,
      base_url: 'https://api.digiflazz.com/v1',
      api_version: 'v1.0',
      priority: 2,
      weight: 70,
      timeout_ms: 12000,
      retry_policy: {
        max_attempts: 3,
        initial_delay_ms: 700,
        max_delay_ms: 3500,
        backoff_strategy: 'EXPONENTIAL',
        jitter: true,
      },
      circuit_breaker_policy: {
        failure_threshold: 5,
        success_threshold: 2,
        open_duration_ms: 30000,
        half_open_max_requests: 3,
        rolling_window_ms: 60000,
      },
      health_status: HealthStatus.HEALTHY,
      last_health_check: new Date().toISOString(),
      activation_stage: 'ACTIVE',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.register(digiflazz, new DigiflazzPpobProviderAdapter());

    // 6. VIP Payment
    const vip: PaymentProviderEntity = {
      id: 'prov_vip_payment',
      provider_code: 'VIP_PAYMENT',
      provider_name: 'VIP Reseller Digital',
      provider_type: ProviderType.GAME,
      description: 'Real-time game top-up, steam wallet, and entertainment streaming vouchers',
      status: ProviderStatus.ACTIVE,
      environment: Environment.SANDBOX,
      base_url: 'https://vip-reseller.co.id/api/v2',
      api_version: 'v2.0',
      priority: 1,
      weight: 85,
      timeout_ms: 10000,
      retry_policy: {
        max_attempts: 2,
        initial_delay_ms: 500,
        max_delay_ms: 2000,
        backoff_strategy: 'FIXED',
        jitter: false,
      },
      circuit_breaker_policy: {
        failure_threshold: 5,
        success_threshold: 2,
        open_duration_ms: 30000,
        half_open_max_requests: 3,
        rolling_window_ms: 60000,
      },
      health_status: HealthStatus.HEALTHY,
      last_health_check: new Date().toISOString(),
      activation_stage: 'ACTIVE',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.register(vip, new VipPaymentProviderAdapter());

    // Seed limits
    this.limits.set('prov_midtrans', {
      id: 'lim_midtrans',
      provider_id: 'prov_midtrans',
      min_amount: 1000,
      max_amount: 100000000,
      daily_limit: 500000000,
      monthly_limit: 10000000000,
      transaction_limit: 10000,
      rate_limit_per_minute: 180,
      current_daily_usage: 12500000,
      current_monthly_usage: 145000000,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    this.limits.set('prov_iak_ppob', {
      id: 'lim_iak',
      provider_id: 'prov_iak_ppob',
      min_amount: 1000,
      max_amount: 25000000,
      daily_limit: 100000000,
      monthly_limit: 2000000000,
      transaction_limit: 5000,
      rate_limit_per_minute: 120,
      current_daily_usage: 8450000,
      current_monthly_usage: 89000000,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    this.initialized = true;
  }

  /**
   * Registers a provider entity and its adapter
   */
  public static register(
    provider: PaymentProviderEntity,
    adapter: ProviderAdapter,
    endpoints: ProviderEndpointEntity[] = [],
    capabilities: ProviderCapabilityEntity[] = [],
    limits?: ProviderLimitEntity
  ): void {
    this.providers.set(provider.id, provider);
    this.adapters.set(provider.provider_code.toUpperCase(), adapter);

    if (endpoints.length > 0) {
      this.endpoints.set(provider.id, endpoints);
    }
    if (capabilities.length > 0) {
      this.capabilities.set(provider.id, capabilities);
    }
    if (limits) {
      this.limits.set(provider.id, limits);
    }
  }

  /**
   * Unregisters a provider
   */
  public static unregister(providerCodeOrId: string): boolean {
    let foundId: string | null = null;
    let foundCode: string | null = null;

    for (const [id, prov] of this.providers.entries()) {
      if (id === providerCodeOrId || prov.provider_code.toUpperCase() === providerCodeOrId.toUpperCase()) {
        foundId = id;
        foundCode = prov.provider_code.toUpperCase();
        break;
      }
    }

    if (foundId && foundCode) {
      this.providers.delete(foundId);
      this.adapters.delete(foundCode);
      this.endpoints.delete(foundId);
      this.capabilities.delete(foundId);
      this.limits.delete(foundId);
      return true;
    }
    return false;
  }

  /**
   * Retrieves a single provider by ID or Code
   */
  public static getProvider(idOrCode: string): PaymentProviderEntity | null {
    this.initialize();
    for (const [id, prov] of this.providers.entries()) {
      if (id === idOrCode || prov.provider_code.toUpperCase() === idOrCode.toUpperCase()) {
        return prov;
      }
    }
    return null;
  }

  public static getProviderById(id: string): PaymentProviderEntity | null {
    return this.getProvider(id);
  }

  /**
   * Retrieves adapter by provider code
   */
  public static getAdapter(providerCode: string): ProviderAdapter | null {
    this.initialize();
    return this.adapters.get(providerCode.toUpperCase()) || null;
  }

  /**
   * Retrieves all providers matching optional filters
   */
  public static getProviders(filter?: {
    type?: ProviderType;
    environment?: Environment;
    status?: ProviderStatus;
    health?: HealthStatus;
  }): PaymentProviderEntity[] {
    this.initialize();
    let list = Array.from(this.providers.values()).filter((p) => !p.deleted_at);

    if (filter?.type) {
      list = list.filter((p) => p.provider_type === filter.type);
    }
    if (filter?.environment) {
      list = list.filter((p) => p.environment === filter.environment);
    }
    if (filter?.status) {
      list = list.filter((p) => p.status === filter.status);
    }
    if (filter?.health) {
      list = list.filter((p) => p.health_status === filter.health);
    }

    return list.sort((a, b) => a.priority - b.priority);
  }

  public static getAllProviders(): PaymentProviderEntity[] {
    return this.getProviders();
  }

  /**
   * Asserts availability for dynamic routing
   */
  public static isAvailable(idOrCode: string, env?: Environment): boolean {
    const prov = this.getProvider(idOrCode);
    if (!prov) return false;
    if (prov.status !== ProviderStatus.ACTIVE) return false;
    if (prov.activation_stage !== 'ACTIVE') return false;
    if (prov.maintenance_window?.is_in_maintenance) return false;
    if (env && prov.environment !== env) return false;

    // Check circuit breaker status
    const cb = ProviderCircuitBreaker.getStatus(prov.id, prov.environment);
    if (cb.state === 'OPEN') return false;

    return true;
  }

  /**
   * Gets capabilities for a provider
   */
  public static getCapabilities(providerId: string): ProviderCapability[] {
    this.initialize();
    const prov = this.providers.get(providerId);
    if (!prov) return [];

    const adapter = this.adapters.get(prov.provider_code.toUpperCase());
    if (adapter) {
      return adapter.supportedCapabilities;
    }
    return [];
  }

  /**
   * Gets provider limits
   */
  public static getLimits(providerId: string): ProviderLimitEntity | null {
    this.initialize();
    return this.limits.get(providerId) || null;
  }

  /**
   * Updates provider configuration
   */
  public static updateProvider(
    providerId: string,
    updates: Partial<PaymentProviderEntity>
  ): PaymentProviderEntity {
    this.initialize();
    const existing = this.providers.get(providerId);
    if (!existing) {
      throw new Error(`Provider with ID ${providerId} not found`);
    }

    const updated: PaymentProviderEntity = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    this.providers.set(providerId, updated);
    return updated;
  }

  /**
   * Updates provider priority
   */
  public static updateProviderPriority(providerId: string, newPriority: number): PaymentProviderEntity {
    return this.updateProvider(providerId, { priority: newPriority });
  }

  /**
   * Toggles maintenance mode
   */
  public static toggleMaintenance(
    providerId: string,
    isInMaintenance: boolean,
    reason?: string
  ): PaymentProviderEntity {
    return this.updateProvider(providerId, {
      status: isInMaintenance ? ProviderStatus.MAINTENANCE : ProviderStatus.ACTIVE,
      maintenance_window: {
        is_in_maintenance: isInMaintenance,
        start_time: isInMaintenance ? new Date().toISOString() : undefined,
        reason: reason || 'Scheduled system maintenance',
      },
    });
  }

  /**
   * Updates production activation stage (Draft -> Testing -> Ready -> Approval -> Active)
   */
  public static updateActivationStage(
    providerId: string,
    stage: ActivationStage
  ): PaymentProviderEntity {
    const isNowActive = stage === 'ACTIVE';
    return this.updateProvider(providerId, {
      activation_stage: stage,
      status: isNowActive ? ProviderStatus.ACTIVE : ProviderStatus.INACTIVE,
    });
  }
}
