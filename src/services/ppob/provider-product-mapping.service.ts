import {
  ProviderProductEntity,
  ProviderProductPriceEntity,
  ProviderProductPriceStatus,
  ProviderProductStatus,
  PPOBAvailabilityStatus,
} from '../../types/ppob';
import { Environment } from '../../types/provider-gateway';
import { auditService } from '../audit/audit.service';

/**
 * Provider Product Mapping Service
 * Bridges Internal Products to multiple upstream Provider Products (Digiflazz, IAK, VIP Payment, etc.)
 * Maintains historical immutable provider price snapshots with effective date ranges.
 */
export class ProviderProductMappingService {
  private static mappings: Map<string, ProviderProductEntity> = new Map();
  private static prices: Map<string, ProviderProductPriceEntity> = new Map();

  static {
    this.seedDefaultMappings();
  }

  private static seedDefaultMappings(): void {
    const now = new Date().toISOString();

    const sampleMappings: Array<{
      id: string;
      provider_id: string; // e.g. prov_digiflazz, prov_iak, prov_vip
      product_id: string;
      provider_product_code: string;
      provider_sku: string;
      provider_name: string;
      status: ProviderProductStatus;
      availability_status: PPOBAvailabilityStatus;
      priority: number;
      sandboxPrice: number;
      productionPrice: number;
    }> = [
      // Telkomsel 10K -> Digiflazz (Primary), IAK (Backup)
      {
        id: 'map_tsel10k_digi',
        provider_id: 'prov_digiflazz',
        product_id: 'prod_tsel_10k',
        provider_product_code: 'hitelkomsel10000',
        provider_sku: 'DF_TSEL_10K',
        provider_name: 'Digiflazz H2H Telkomsel 10K Promo',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 1,
        sandboxPrice: 9850,
        productionPrice: 9850,
      },
      {
        id: 'map_tsel10k_iak',
        provider_id: 'prov_iak',
        product_id: 'prod_tsel_10k',
        provider_product_code: 'htelkomsel10k',
        provider_sku: 'IAK_TSEL_10K',
        provider_name: 'IAK Prepaid Telkomsel 10.000',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 2,
        sandboxPrice: 9875,
        productionPrice: 9875,
      },

      // Telkomsel 25K -> Digiflazz & IAK
      {
        id: 'map_tsel25k_digi',
        provider_id: 'prov_digiflazz',
        product_id: 'prod_tsel_25k',
        provider_product_code: 'htelkomsel25000',
        provider_sku: 'DF_TSEL_25K',
        provider_name: 'Digiflazz H2H Telkomsel 25K',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 1,
        sandboxPrice: 24700,
        productionPrice: 24700,
      },
      {
        id: 'map_tsel25k_iak',
        provider_id: 'prov_iak',
        product_id: 'prod_tsel_25k',
        provider_product_code: 'htelkomsel25k',
        provider_sku: 'IAK_TSEL_25K',
        provider_name: 'IAK Telkomsel 25.000',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 2,
        sandboxPrice: 24750,
        productionPrice: 24750,
      },

      // Telkomsel 50K -> Digiflazz & IAK
      {
        id: 'map_tsel50k_digi',
        provider_id: 'prov_digiflazz',
        product_id: 'prod_tsel_50k',
        provider_product_code: 'htelkomsel50000',
        provider_sku: 'DF_TSEL_50K',
        provider_name: 'Digiflazz Telkomsel 50.000',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 1,
        sandboxPrice: 49300,
        productionPrice: 49300,
      },

      // Indosat 10K -> IAK & Digiflazz
      {
        id: 'map_isat10k_iak',
        provider_id: 'prov_iak',
        product_id: 'prod_isat_10k',
        provider_product_code: 'hindosat10k',
        provider_sku: 'IAK_ISAT_10K',
        provider_name: 'IAK Indosat Reguler 10K',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 1,
        sandboxPrice: 9900,
        productionPrice: 9900,
      },
      {
        id: 'map_isat10k_digi',
        provider_id: 'prov_digiflazz',
        product_id: 'prod_isat_10k',
        provider_product_code: 'hi_indosat_10000',
        provider_sku: 'DF_ISAT_10K',
        provider_name: 'Digiflazz Indosat 10K',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 2,
        sandboxPrice: 9950,
        productionPrice: 9950,
      },

      // PLN Token 20K -> Digiflazz & IAK
      {
        id: 'map_pln20k_digi',
        provider_id: 'prov_digiflazz',
        product_id: 'prod_pln_token_20k',
        provider_product_code: 'pln20000',
        provider_sku: 'DF_PLN_20K',
        provider_name: 'Digiflazz PLN Token 20.000',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 1,
        sandboxPrice: 20050,
        productionPrice: 20050,
      },
      {
        id: 'map_pln20k_iak',
        provider_id: 'prov_iak',
        product_id: 'prod_pln_token_20k',
        provider_product_code: 'pln20k',
        provider_sku: 'IAK_PLN_20K',
        provider_name: 'IAK PLN Token 20.000',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 2,
        sandboxPrice: 20075,
        productionPrice: 20075,
      },

      // PLN Token 50K
      {
        id: 'map_pln50k_digi',
        provider_id: 'prov_digiflazz',
        product_id: 'prod_pln_token_50k',
        provider_product_code: 'pln50000',
        provider_sku: 'DF_PLN_50K',
        provider_name: 'Digiflazz PLN Token 50.000',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 1,
        sandboxPrice: 50050,
        productionPrice: 50050,
      },

      // PLN Postpaid Bill
      {
        id: 'map_pln_postpaid_iak',
        provider_id: 'prov_iak',
        product_id: 'prod_pln_postpaid',
        provider_product_code: 'pln_postpaid_inquiry',
        provider_sku: 'IAK_PLN_PASCA',
        provider_name: 'IAK PLN Pascabayar Host-to-Host',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 1,
        sandboxPrice: 0, // dynamic based on bill
        productionPrice: 0,
      },

      // PDAM Surabaya
      {
        id: 'map_pdam_sby_iak',
        provider_id: 'prov_iak',
        product_id: 'prod_pdam_sby',
        provider_product_code: 'pdam_surabaya',
        provider_sku: 'IAK_PDAM_SBY',
        provider_name: 'IAK PDAM Kota Surabaya',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 1,
        sandboxPrice: 0,
        productionPrice: 0,
      },

      // BPJS Kesehatan
      {
        id: 'map_bpjs_iak',
        provider_id: 'prov_iak',
        product_id: 'prod_bpjs_kesehatan',
        provider_product_code: 'bpjs_kesehatan',
        provider_sku: 'IAK_BPJS_KS',
        provider_name: 'IAK BPJS Kesehatan Mandiri',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 1,
        sandboxPrice: 0,
        productionPrice: 0,
      },

      // MLBB 86 Diamonds -> VIP Payment & Digiflazz
      {
        id: 'map_mlbb86_vip',
        provider_id: 'prov_vip',
        product_id: 'prod_mlbb_86d',
        provider_product_code: 'mlbb_86',
        provider_sku: 'VIP_MLBB_86',
        provider_name: 'VIP Payment MLBB 86 Diamonds Instan',
        status: ProviderProductStatus.ACTIVE,
        availability_status: PPOBAvailabilityStatus.AVAILABLE,
        priority: 1,
        sandboxPrice: 18500,
        productionPrice: 18500,
      },
    ];

    sampleMappings.forEach((m) => {
      this.mappings.set(m.id, {
        id: m.id,
        provider_id: m.provider_id,
        product_id: m.product_id,
        provider_product_code: m.provider_product_code,
        provider_sku: m.provider_sku,
        provider_name: m.provider_name,
        status: m.status,
        availability_status: m.availability_status,
        priority: m.priority,
        created_at: now,
        updated_at: now,
      });

      // Seed Sandbox Price
      const prcIdSandbox = `prc_${m.id}_sbx`;
      this.prices.set(prcIdSandbox, {
        id: prcIdSandbox,
        provider_product_id: m.id,
        environment: Environment.SANDBOX,
        buy_price: m.sandboxPrice,
        currency: 'IDR',
        effective_from: now,
        status: ProviderProductPriceStatus.ACTIVE,
        source: 'INITIAL_SEED',
        created_at: now,
        updated_at: now,
      });

      // Seed Production Price
      const prcIdProd = `prc_${m.id}_prod`;
      this.prices.set(prcIdProd, {
        id: prcIdProd,
        provider_product_id: m.id,
        environment: Environment.PRODUCTION,
        buy_price: m.productionPrice,
        currency: 'IDR',
        effective_from: now,
        status: ProviderProductPriceStatus.ACTIVE,
        source: 'INITIAL_SEED',
        created_at: now,
        updated_at: now,
      });
    });
  }

  public static getMappings(includeDeleted = false): ProviderProductEntity[] {
    return Array.from(this.mappings.values())
      .filter((m) => includeDeleted || !m.deleted_at)
      .sort((a, b) => a.priority - b.priority);
  }

  public static getMappingById(id: string): ProviderProductEntity | null {
    const m = this.mappings.get(id);
    if (!m || m.deleted_at) return null;
    return m;
  }

  public static getMappingsByProductId(productId: string): ProviderProductEntity[] {
    return this.getMappings().filter((m) => m.product_id === productId);
  }

  public static getMappingsByProviderId(providerId: string): ProviderProductEntity[] {
    return this.getMappings().filter((m) => m.provider_id === providerId);
  }

  public static mapProduct(
    data: Omit<ProviderProductEntity, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>,
    initialPrice?: { buyPrice: number; environment?: Environment },
    adminEmail = 'admin@ppob.local'
  ): ProviderProductEntity {
    const id = `map_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newMapping: ProviderProductEntity = {
      ...data,
      id,
      created_at: now,
      updated_at: now,
    };

    this.mappings.set(id, newMapping);

    if (initialPrice && initialPrice.buyPrice !== undefined) {
      this.updateProviderPrice(
        id,
        initialPrice.buyPrice,
        initialPrice.environment || Environment.SANDBOX,
        'INITIAL_MAPPING',
        adminEmail
      );
    }

    auditService.recordEvent({
      action: 'PROVIDER_PRODUCT_MAPPED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PROVIDER_PRODUCT',
      resourceId: id,
      metadata: {
        productId: data.product_id,
        providerId: data.provider_id,
        providerSku: data.provider_sku,
      },
    });

    return newMapping;
  }

  public static updateMapping(
    id: string,
    updates: Partial<Omit<ProviderProductEntity, 'id' | 'created_at' | 'deleted_at'>>,
    adminEmail = 'admin@ppob.local'
  ): ProviderProductEntity {
    const existing = this.mappings.get(id);
    if (!existing || existing.deleted_at) {
      throw new Error(`Mapping ID '${id}' tidak ditemukan.`);
    }

    const updated: ProviderProductEntity = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    this.mappings.set(id, updated);

    auditService.recordEvent({
      action: 'PROVIDER_PRODUCT_UPDATED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PROVIDER_PRODUCT',
      resourceId: id,
      metadata: { updates },
    });

    return updated;
  }

  public static unmapProduct(id: string, adminEmail = 'admin@ppob.local'): boolean {
    const existing = this.mappings.get(id);
    if (!existing || existing.deleted_at) return false;

    existing.deleted_at = new Date().toISOString();
    existing.status = ProviderProductStatus.INACTIVE;
    this.mappings.set(id, existing);

    auditService.recordEvent({
      action: 'PROVIDER_PRODUCT_UNMAPPED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PROVIDER_PRODUCT',
      resourceId: id,
      metadata: { productId: existing.product_id, providerId: existing.provider_id },
    });

    return true;
  }

  /**
   * Price History & Management:
   * Sets new price and marks previous active price as superseded with effective_until
   */
  public static updateProviderPrice(
    providerProductId: string,
    newBuyPrice: number,
    environment: Environment = Environment.SANDBOX,
    source = 'MANUAL_ADMIN_UPDATE',
    adminEmail = 'admin@ppob.local'
  ): ProviderProductPriceEntity {
    const now = new Date().toISOString();

    // Expire previous active price for same provider product & environment
    const allPrices = Array.from(this.prices.values());
    for (const prc of allPrices) {
      if (
        prc.provider_product_id === providerProductId &&
        prc.environment === environment &&
        prc.status === ProviderProductPriceStatus.ACTIVE
      ) {
        prc.status = ProviderProductPriceStatus.SUPERSEDED;
        prc.effective_until = now;
        prc.updated_at = now;
      }
    }

    const priceId = `prc_${providerProductId}_${Date.now().toString(36)}`;
    const newPrice: ProviderProductPriceEntity = {
      id: priceId,
      provider_product_id: providerProductId,
      environment,
      buy_price: newBuyPrice,
      currency: 'IDR',
      effective_from: now,
      effective_until: null,
      status: ProviderProductPriceStatus.ACTIVE,
      source,
      created_at: now,
      updated_at: now,
    };

    this.prices.set(priceId, newPrice);

    auditService.recordEvent({
      action: 'PROVIDER_PRICE_CHANGED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PROVIDER_PRODUCT_PRICE',
      resourceId: priceId,
      metadata: {
        providerProductId,
        environment,
        newBuyPrice,
        source,
      },
    });

    return newPrice;
  }

  public static getEffectiveProviderPrice(
    providerProductId: string,
    environment: Environment = Environment.SANDBOX
  ): ProviderProductPriceEntity | null {
    const prices = Array.from(this.prices.values()).filter(
      (p) =>
        p.provider_product_id === providerProductId &&
        p.environment === environment &&
        p.status === ProviderProductPriceStatus.ACTIVE
    );

    if (prices.length === 0) return null;
    // Return latest
    return prices.sort(
      (a, b) => new Date(b.effective_from).getTime() - new Date(a.effective_from).getTime()
    )[0];
  }

  public static getPriceHistory(providerProductId: string): ProviderProductPriceEntity[] {
    return Array.from(this.prices.values())
      .filter((p) => p.provider_product_id === providerProductId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  /**
   * Retrieves the lowest or primary provider price available for a product
   */
  public static getBestProviderPrice(
    productId: string,
    environment: Environment = Environment.SANDBOX
  ): { mapping: ProviderProductEntity; price: ProviderProductPriceEntity } | null {
    const mappings = this.getMappingsByProductId(productId).filter(
      (m) =>
        m.status === ProviderProductStatus.ACTIVE &&
        m.availability_status === PPOBAvailabilityStatus.AVAILABLE
    );

    if (mappings.length === 0) return null;

    let bestPair: { mapping: ProviderProductEntity; price: ProviderProductPriceEntity } | null =
      null;

    for (const m of mappings) {
      const prc = this.getEffectiveProviderPrice(m.id, environment);
      if (prc) {
        if (!bestPair || prc.buy_price < bestPair.price.buy_price) {
          bestPair = { mapping: m, price: prc };
        }
      }
    }

    return bestPair;
  }
}
