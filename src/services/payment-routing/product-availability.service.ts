import {
  ProductAvailabilityStatus,
  ProviderProductMapping,
} from '../../types/payment-routing';

/**
 * Product Availability Service
 * Tracks real-time upstream product availability for PPOB, Digital Vouchers, and Payment Channels.
 */
export class ProductAvailabilityService {
  private static productMappings = new Map<string, ProviderProductMapping[]>();
  private static initialized = false;

  public static initialize(): void {
    if (this.initialized) return;

    const defaultMappings: ProviderProductMapping[] = [
      // PLN Prepaid Token (IAK available, Digiflazz available, VIP not supported)
      {
        productId: 'prod_pln_prepaid',
        productName: 'PLN Prepaid Electricity Token',
        providerId: 'prov_iak',
        providerCode: 'IAK',
        status: ProductAvailabilityStatus.AVAILABLE,
        baseCost: 20000,
        lastChecked: new Date().toISOString(),
      },
      {
        productId: 'prod_pln_prepaid',
        productName: 'PLN Prepaid Electricity Token',
        providerId: 'prov_digiflazz',
        providerCode: 'DIGIFLAZZ',
        status: ProductAvailabilityStatus.AVAILABLE,
        baseCost: 20150,
        lastChecked: new Date().toISOString(),
      },
      {
        productId: 'prod_pln_prepaid',
        productName: 'PLN Prepaid Electricity Token',
        providerId: 'prov_vip',
        providerCode: 'VIP_PAYMENT',
        status: ProductAvailabilityStatus.NOT_SUPPORTED,
        baseCost: 0,
        lastChecked: new Date().toISOString(),
      },

      // Telkomsel Pulsa 50k (IAK available, Digiflazz available)
      {
        productId: 'prod_tsel_50k',
        productName: 'Telkomsel Pulsa 50,000',
        providerId: 'prov_iak',
        providerCode: 'IAK',
        status: ProductAvailabilityStatus.AVAILABLE,
        baseCost: 49800,
        lastChecked: new Date().toISOString(),
      },
      {
        productId: 'prod_tsel_50k',
        productName: 'Telkomsel Pulsa 50,000',
        providerId: 'prov_digiflazz',
        providerCode: 'DIGIFLAZZ',
        status: ProductAvailabilityStatus.AVAILABLE,
        baseCost: 49750,
        lastChecked: new Date().toISOString(),
      },

      // Mobile Legends Diamonds (VIP Payment available, Digiflazz available, IAK not supported)
      {
        productId: 'prod_mlbb_86d',
        productName: 'Mobile Legends 86 Diamonds',
        providerId: 'prov_vip',
        providerCode: 'VIP_PAYMENT',
        status: ProductAvailabilityStatus.AVAILABLE,
        baseCost: 19500,
        lastChecked: new Date().toISOString(),
      },
      {
        productId: 'prod_mlbb_86d',
        productName: 'Mobile Legends 86 Diamonds',
        providerId: 'prov_digiflazz',
        providerCode: 'DIGIFLAZZ',
        status: ProductAvailabilityStatus.AVAILABLE,
        baseCost: 19800,
        lastChecked: new Date().toISOString(),
      },
      {
        productId: 'prod_mlbb_86d',
        productName: 'Mobile Legends 86 Diamonds',
        providerId: 'prov_midtrans',
        providerCode: 'MIDTRANS',
        status: ProductAvailabilityStatus.NOT_SUPPORTED,
        baseCost: 0,
        lastChecked: new Date().toISOString(),
      },

      // Generic QRIS Payment Channel (Midtrans, Xendit, TriPay)
      {
        productId: 'prod_chan_qris',
        productName: 'QRIS Dynamic QR Channel',
        providerId: 'prov_midtrans',
        providerCode: 'MIDTRANS',
        status: ProductAvailabilityStatus.AVAILABLE,
        baseCost: 0.007, // 0.7% MDR
        lastChecked: new Date().toISOString(),
      },
      {
        productId: 'prod_chan_qris',
        productName: 'QRIS Dynamic QR Channel',
        providerId: 'prov_xendit',
        providerCode: 'XENDIT',
        status: ProductAvailabilityStatus.AVAILABLE,
        baseCost: 0.007,
        lastChecked: new Date().toISOString(),
      },
      {
        productId: 'prod_chan_qris',
        productName: 'QRIS Dynamic QR Channel',
        providerId: 'prov_tripay',
        providerCode: 'TRIPAY',
        status: ProductAvailabilityStatus.AVAILABLE,
        baseCost: 0.0065, // 0.65% MDR
        lastChecked: new Date().toISOString(),
      },
    ];

    for (const mapping of defaultMappings) {
      const list = this.productMappings.get(mapping.productId) || [];
      list.push(mapping);
      this.productMappings.set(mapping.productId, list);
    }

    this.initialized = true;
  }

  /**
   * Retrieves product status for a given product and provider
   */
  public static getProductStatus(
    productId: string,
    providerId: string
  ): ProductAvailabilityStatus {
    this.initialize();
    const mappings = this.productMappings.get(productId);
    if (!mappings) {
      // If no specific product mapping is registered, assume available for generic service providers
      return ProductAvailabilityStatus.AVAILABLE;
    }

    const match = mappings.find((m) => m.providerId === providerId);
    if (!match) {
      return ProductAvailabilityStatus.NOT_SUPPORTED;
    }

    return match.status;
  }

  /**
   * Sets or updates product status for upstream simulation/incident
   */
  public static setProductStatus(
    productId: string,
    providerId: string,
    status: ProductAvailabilityStatus
  ): void {
    this.initialize();
    let mappings = this.productMappings.get(productId) || [];
    const match = mappings.find((m) => m.providerId === providerId);
    if (match) {
      match.status = status;
      match.lastChecked = new Date().toISOString();
    } else {
      mappings.push({
        productId,
        productName: productId,
        providerId,
        providerCode: providerId,
        status,
        baseCost: 0,
        lastChecked: new Date().toISOString(),
      });
      this.productMappings.set(productId, mappings);
    }
  }

  /**
   * Gets all mappings for a product ID
   */
  public static getMappingsForProduct(productId: string): ProviderProductMapping[] {
    this.initialize();
    return this.productMappings.get(productId) || [];
  }
}
