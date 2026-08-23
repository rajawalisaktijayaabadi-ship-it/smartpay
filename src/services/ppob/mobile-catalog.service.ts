import {
  MobileDataMetadata,
  MobilePackageCategory,
  MobileProductType,
} from '../../types/mobile';
import {
  PPOBProductEntity,
  PPOBProductStatus,
  PPOBProductType,
} from '../../types/ppob';
import { PPOBProductService } from './product.service';
import { MobileOperatorService } from './mobile-operator.service';
import { auditService } from '../audit/audit.service';

export interface MobileCatalogFilter {
  operatorId?: string;
  operatorCode?: string;
  productType?: MobileProductType;
  packageCategory?: MobilePackageCategory;
  minPrice?: number;
  maxPrice?: number;
  minValidityDays?: number;
  maxValidityDays?: number;
  searchQuery?: string;
  isPromoOnly?: boolean;
  isRecommendedOnly?: boolean;
  sortBy?:
    | 'PRICE_ASC'
    | 'PRICE_DESC'
    | 'QUOTA_DESC'
    | 'VALIDITY_DESC'
    | 'POPULARITY_DESC'
    | 'RECOMMENDED'
    | 'SORT_ORDER';
}

export interface EnrichedMobileProduct extends PPOBProductEntity {
  mobile_type: MobileProductType;
  mobile_metadata: MobileDataMetadata;
  selling_price_estimate: number;
}

/**
 * MobileCatalogService
 * Rich catalog engine for Pulsa, Data, Combo, Voice, SMS, Roaming.
 * Provides multi-facet filtering, full-text & keyword search, component combo modeling, and rich sorting.
 */
export class MobileCatalogService {
  private static initialized = false;

  public static ensureInitialized() {
    if (this.initialized) return;
    this.initialized = true;

    // Seed Telco specific catalog into PPOB Product Master
    const seedCatalog: {
      category_id: string;
      product_code: string;
      name: string;
      description: string;
      brand: string;
      operator: string;
      sku: string;
      denomination?: number;
      mobile_type: MobileProductType;
      metadata: MobileDataMetadata;
      buy_price: number;
    }[] = [
      // Telkomsel Pulsa
      {
        category_id: 'cat_pulsa',
        product_code: 'TPULSA5',
        name: 'Telkomsel Pulsa 5.000',
        description: 'Pulsa reguler Telkomsel Rp5.000 (Masa aktif +7 hari)',
        brand: 'Telkomsel',
        operator: 'TSEL',
        sku: 'TSEL-PULSA-5K',
        denomination: 5000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 7, popular_score: 85, purchase_count: 320, is_recommended: false },
        buy_price: 5250,
      },
      {
        category_id: 'cat_pulsa',
        product_code: 'TPULSA10',
        name: 'Telkomsel Pulsa 10.000',
        description: 'Pulsa reguler Telkomsel Rp10.000 (Masa aktif +15 hari)',
        brand: 'Telkomsel',
        operator: 'TSEL',
        sku: 'TSEL-PULSA-10K',
        denomination: 10000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 15, popular_score: 95, purchase_count: 850, is_recommended: true },
        buy_price: 10200,
      },
      {
        category_id: 'cat_pulsa',
        product_code: 'TPULSA20',
        name: 'Telkomsel Pulsa 20.000',
        description: 'Pulsa reguler Telkomsel Rp20.000 (Masa aktif +30 hari)',
        brand: 'Telkomsel',
        operator: 'TSEL',
        sku: 'TSEL-PULSA-20K',
        denomination: 20000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 30, popular_score: 90, purchase_count: 620, is_recommended: false },
        buy_price: 20100,
      },
      {
        category_id: 'cat_pulsa',
        product_code: 'TPULSA50',
        name: 'Telkomsel Pulsa 50.000',
        description: 'Pulsa reguler Telkomsel Rp50.000 (Masa aktif +45 hari)',
        brand: 'Telkomsel',
        operator: 'TSEL',
        sku: 'TSEL-PULSA-50K',
        denomination: 50000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 45, popular_score: 92, purchase_count: 510, is_recommended: true },
        buy_price: 49800,
      },
      {
        category_id: 'cat_pulsa',
        product_code: 'TPULSA100',
        name: 'Telkomsel Pulsa 100.000',
        description: 'Pulsa reguler Telkomsel Rp100.000 (Masa aktif +60 hari)',
        brand: 'Telkomsel',
        operator: 'TSEL',
        sku: 'TSEL-PULSA-100K',
        denomination: 100000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 60, popular_score: 88, purchase_count: 430, is_recommended: false },
        buy_price: 98500,
      },

      // Telkomsel Data Packages
      {
        category_id: 'cat_data',
        product_code: 'TDATA4GB',
        name: 'Telkomsel MAXstream 4GB 30 Hari',
        description: 'Kuota Utama 1GB + MAXstream 3GB untuk Disney+ & Prime Video',
        brand: 'Telkomsel',
        operator: 'TSEL',
        sku: 'TSEL-DATA-4GB-30D',
        mobile_type: MobileProductType.DATA,
        metadata: {
          quota: '4GB',
          quota_bytes: 4 * 1024 * 1024 * 1024,
          validity_days: 30,
          package_category: MobilePackageCategory.STREAMING,
          benefits: ['1GB Kuota Semua Jaringan', '3GB Kuota Streaming HD', 'Langganan MAXstream 30 Hari'],
          terms: ['Berlaku 24 Jam di semua jaringan 2G/3G/4G/5G'],
          popular_score: 80,
          purchase_count: 210,
        },
        buy_price: 24000,
      },
      {
        category_id: 'cat_data',
        product_code: 'TDATA10GB',
        name: 'Telkomsel Flash Unlimited 10GB + Apps',
        description: 'Kuota Utama 10GB 24 Jam + Bebas Akses WhatsApp & Gojek 30 Hari',
        brand: 'Telkomsel',
        operator: 'TSEL',
        sku: 'TSEL-DATA-10GB-30D',
        mobile_type: MobileProductType.DATA,
        metadata: {
          quota: '10GB',
          quota_bytes: 10 * 1024 * 1024 * 1024,
          validity_days: 30,
          package_category: MobilePackageCategory.MONTHLY,
          benefits: ['10GB Kuota Utama 24 Jam', 'Bonus Akses Chat Unlimited', 'FUP Speed 128Kbps'],
          terms: ['Masa aktif 30 hari sejak aktivasi'],
          popular_score: 98,
          purchase_count: 1420,
          is_recommended: true,
          is_promo: true,
          promo_tag: 'BEST SELLER',
        },
        buy_price: 49000,
      },
      {
        category_id: 'cat_data',
        product_code: 'TDATA25GB',
        name: 'Telkomsel Internet Sakti 25GB',
        description: '25GB Kuota Nasional 24 Jam + 5GB Kuota Nonton (30 Hari)',
        brand: 'Telkomsel',
        operator: 'TSEL',
        sku: 'TSEL-DATA-25GB-30D',
        mobile_type: MobileProductType.DATA,
        metadata: {
          quota: '25GB',
          quota_bytes: 25 * 1024 * 1024 * 1024,
          validity_days: 30,
          package_category: MobilePackageCategory.MONTHLY,
          benefits: ['25GB Kuota Semua Jaringan', '5GB Kuota Video Streaming', 'Bebas nelpon sesama 100 menit'],
          popular_score: 96,
          purchase_count: 980,
          is_recommended: true,
        },
        buy_price: 78000,
      },

      // Telkomsel Combo Package
      {
        category_id: 'cat_data',
        product_code: 'TCOMBO15GB',
        name: 'Telkomsel Combo Sakti 15GB + 150 Menit + 100 SMS',
        description: 'Paket lengkap 15GB Internet + 150 Menit Nelpon + 100 SMS ke semua operator',
        brand: 'Telkomsel',
        operator: 'TSEL',
        sku: 'TSEL-COMBO-15GB-30D',
        mobile_type: MobileProductType.COMBO,
        metadata: {
          quota: '15GB',
          quota_bytes: 15 * 1024 * 1024 * 1024,
          validity_days: 30,
          package_category: MobilePackageCategory.COMBO,
          components: [
            { type: 'INTERNET', quotaValue: '15GB', description: 'Kuota Utama 24 Jam Semua Jaringan' },
            { type: 'VOICE', quotaValue: '150 Menit', description: 'Nelpon ke Seluruh Operator Indonesia' },
            { type: 'SMS', quotaValue: '100 SMS', description: 'SMS ke Seluruh Operator Indonesia' },
            { type: 'STREAMING', quotaValue: '2GB', description: 'Bonus MAXstream & Disney+ Hotstar' },
          ],
          benefits: ['15GB Internet 24 Jam', '150 Menit All-Operator', '100 SMS', 'Masa aktif 30 Hari'],
          popular_score: 94,
          purchase_count: 730,
          is_recommended: true,
          is_promo: true,
          promo_tag: 'SUPER HEMAT',
        },
        buy_price: 65000,
      },

      // Indosat Pulsa & Data
      {
        category_id: 'cat_pulsa',
        product_code: 'IPULSA10',
        name: 'Indosat Pulsa 10.000',
        description: 'Pulsa reguler Indosat IM3 Rp10.000',
        brand: 'Indosat',
        operator: 'ISAT',
        sku: 'ISAT-PULSA-10K',
        denomination: 10000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 15, popular_score: 87, purchase_count: 520 },
        buy_price: 10150,
      },
      {
        category_id: 'cat_pulsa',
        product_code: 'IPULSA25',
        name: 'Indosat Pulsa 25.000',
        description: 'Pulsa reguler Indosat IM3 Rp25.000',
        brand: 'Indosat',
        operator: 'ISAT',
        sku: 'ISAT-PULSA-25K',
        denomination: 25000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 30, popular_score: 89, purchase_count: 410 },
        buy_price: 24900,
      },
      {
        category_id: 'cat_pulsa',
        product_code: 'IPULSA50',
        name: 'Indosat Pulsa 50.000',
        description: 'Pulsa reguler Indosat IM3 Rp50.000',
        brand: 'Indosat',
        operator: 'ISAT',
        sku: 'ISAT-PULSA-50K',
        denomination: 50000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 45, popular_score: 91, purchase_count: 480 },
        buy_price: 49500,
      },
      {
        category_id: 'cat_data',
        product_code: 'IDATA15GB',
        name: 'Indosat Freedom Internet 15GB 30 Hari',
        description: '15GB Kuota Utama 100% 24 Jam dengan Pulsa Safe',
        brand: 'Indosat',
        operator: 'ISAT',
        sku: 'ISAT-DATA-15GB-30D',
        mobile_type: MobileProductType.DATA,
        metadata: {
          quota: '15GB',
          quota_bytes: 15 * 1024 * 1024 * 1024,
          validity_days: 30,
          package_category: MobilePackageCategory.MONTHLY,
          benefits: ['15GB Kuota Utama 24 Jam', 'Fitur Pulsa Safe', 'Aman tanpa kuota terbagi'],
          popular_score: 93,
          purchase_count: 670,
          is_recommended: true,
          is_promo: true,
          promo_tag: 'PULSA SAFE',
        },
        buy_price: 48000,
      },
      {
        category_id: 'cat_data',
        product_code: 'ICOMBO20GB',
        name: 'Indosat Freedom Combo 20GB + Nelpon 5000 Menit',
        description: '20GB Kuota + 5000 Menit Nelpon sesama IM3 & Tri + 30 Menit Operator Lain',
        brand: 'Indosat',
        operator: 'ISAT',
        sku: 'ISAT-COMBO-20GB-30D',
        mobile_type: MobileProductType.COMBO,
        metadata: {
          quota: '20GB',
          quota_bytes: 20 * 1024 * 1024 * 1024,
          validity_days: 30,
          package_category: MobilePackageCategory.COMBO,
          components: [
            { type: 'INTERNET', quotaValue: '20GB', description: 'Kuota Utama 24 Jam' },
            { type: 'VOICE', quotaValue: '5000 Menit', description: 'Nelpon Sepuasnya ke IM3 & Tri' },
            { type: 'CALL_ALL_OPERATOR', quotaValue: '30 Menit', description: 'Nelpon ke Operator Lain' },
          ],
          popular_score: 90,
          purchase_count: 420,
        },
        buy_price: 62000,
      },

      // XL Pulsa & Data
      {
        category_id: 'cat_pulsa',
        product_code: 'XLPULSA10',
        name: 'XL Pulsa 10.000',
        description: 'Pulsa reguler XL Axiata Rp10.000',
        brand: 'XL Axiata',
        operator: 'XL',
        sku: 'XL-PULSA-10K',
        denomination: 10000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 15, popular_score: 86, purchase_count: 390 },
        buy_price: 10200,
      },
      {
        category_id: 'cat_pulsa',
        product_code: 'XLPULSA50',
        name: 'XL Pulsa 50.000',
        description: 'Pulsa reguler XL Axiata Rp50.000',
        brand: 'XL Axiata',
        operator: 'XL',
        sku: 'XL-PULSA-50K',
        denomination: 50000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 45, popular_score: 90, purchase_count: 530 },
        buy_price: 49600,
      },
      {
        category_id: 'cat_data',
        product_code: 'XLDATAXTRA30GB',
        name: 'XL Xtra Combo Flex 30GB + Unlimited WA/YT',
        description: '30GB Kuota Utama + Unlimited YouTube & WhatsApp (30 Hari)',
        brand: 'XL Axiata',
        operator: 'XL',
        sku: 'XL-DATA-XTRA-30GB-30D',
        mobile_type: MobileProductType.DATA,
        metadata: {
          quota: '30GB',
          quota_bytes: 30 * 1024 * 1024 * 1024,
          validity_days: 30,
          package_category: MobilePackageCategory.MONTHLY,
          benefits: ['30GB Kuota Utama Semua Jaringan', 'Unlimited YouTube HD', 'Bonus Vidio Platinum 30 Hari'],
          popular_score: 97,
          purchase_count: 1100,
          is_recommended: true,
          is_promo: true,
          promo_tag: 'FLEX COMBO',
        },
        buy_price: 79000,
      },

      // Tri (3) Data & Unlimited
      {
        category_id: 'cat_pulsa',
        product_code: 'TRIPULSA10',
        name: 'Tri Pulsa 10.000',
        description: 'Pulsa reguler Tri Indonesia Rp10.000',
        brand: 'Tri',
        operator: 'TRI',
        sku: 'TRI-PULSA-10K',
        denomination: 10000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 15, popular_score: 84, purchase_count: 280 },
        buy_price: 10100,
      },
      {
        category_id: 'cat_data',
        product_code: 'TRIDATAALWAYS33GB',
        name: 'Tri AlwaysOn (AON) 33GB Mengikuti Masa Aktif SIM',
        description: '33GB Kuota Akumulasi Aktif Selamanya mengikuti masa aktif kartu',
        brand: 'Tri',
        operator: 'TRI',
        sku: 'TRI-DATA-AON-33GB',
        mobile_type: MobileProductType.DATA,
        metadata: {
          quota: '33GB',
          quota_bytes: 33 * 1024 * 1024 * 1024,
          validity_days: 365,
          package_category: MobilePackageCategory.UNLIMITED,
          benefits: ['33GB Kuota AlwaysOn', 'Masa aktif kuota selamanya', 'Bebas nelpon sesama Tri'],
          popular_score: 95,
          purchase_count: 890,
          is_recommended: true,
          promo_tag: 'ACTIVE SELAMANYA',
        },
        buy_price: 85000,
      },

      // Smartfren Unlimited
      {
        category_id: 'cat_pulsa',
        product_code: 'SMARTPULSA20',
        name: 'Smartfren Pulsa 20.000',
        description: 'Pulsa reguler Smartfren Rp20.000',
        brand: 'Smartfren',
        operator: 'SMART',
        sku: 'SMART-PULSA-20K',
        denomination: 20000,
        mobile_type: MobileProductType.PULSA,
        metadata: { validity_days: 30, popular_score: 82, purchase_count: 190 },
        buy_price: 20050,
      },
      {
        category_id: 'cat_data',
        product_code: 'SMARTUNLIMITEDNONSTOP',
        name: 'Smartfren Unlimited Nonstop 45GB (FUP 1.5GB/Hari)',
        description: 'Akses internet tanpa henti 30 hari di jaringan 4G/5G Nasional',
        brand: 'Smartfren',
        operator: 'SMART',
        sku: 'SMART-DATA-UNL-45GB',
        mobile_type: MobileProductType.DATA,
        metadata: {
          quota: '45GB',
          quota_bytes: 45 * 1024 * 1024 * 1024,
          validity_days: 30,
          package_category: MobilePackageCategory.UNLIMITED,
          benefits: ['FUP Harian 1.5GB/Hari', 'Kecepatan Full Speed 4G/5G', 'Nelpon Gratis ke Semua Smartfren'],
          popular_score: 89,
          purchase_count: 380,
          is_recommended: true,
        },
        buy_price: 68000,
      },

      // Roaming Package
      {
        category_id: 'cat_data',
        product_code: 'TSELROAMINGASIA7D',
        name: 'Telkomsel RoaMAX Asia-Australia 10GB (7 Hari)',
        description: 'Paket Roaming 10GB berlaku di Singapura, Malaysia, Thailand, Jepang, Korsel, Australia',
        brand: 'Telkomsel',
        operator: 'TSEL',
        sku: 'TSEL-ROAM-ASIA-10GB-7D',
        mobile_type: MobileProductType.ROAMING,
        metadata: {
          quota: '10GB',
          quota_bytes: 10 * 1024 * 1024 * 1024,
          validity_days: 7,
          package_category: MobilePackageCategory.ROAMING,
          benefits: ['10GB Kuota Internet di 15 Negara Asia & Australia', 'Tanpa perlu ganti kartu SIM', 'Auto Connect Operator Lokal'],
          popular_score: 78,
          purchase_count: 120,
        },
        buy_price: 145000,
      },
    ];

    seedCatalog.forEach((p) => {
      // Check if already in PPOB Product Service
      const existing = PPOBProductService.getProductBySku(p.sku);
      if (!existing) {
        PPOBProductService.createProduct({
          category_id: p.category_id,
          product_code: p.product_code,
          name: p.name,
          description: p.description,
          brand: p.brand,
          operator: p.operator,
          sku: p.sku,
          product_type: PPOBProductType.PREPAID,
          denomination: p.denomination,
          status: PPOBProductStatus.ACTIVE,
          customer_visible: true,
          merchant_visible: true,
          reseller_visible: true,
          sort_order: 1,
          input_schema: {
            fields: [
              {
                name: 'phone_number',
                label: 'Nomor Handphone',
                type: 'tel',
                placeholder: '081234567890',
                regex: '^(\\+62|62|0)8[1-9][0-9]{6,11}$',
                required: true,
              },
            ],
          },
          output_schema: {
            fields: [
              { key: 'serial_number', label: 'Serial Number (SN)', type: 'string' },
              { key: 'phone_number', label: 'Nomor Tujuan', type: 'string' },
              { key: 'status', label: 'Status Transaksi', type: 'code' },
            ],
          },
          metadata: {
            mobile_type: p.mobile_type,
            ...p.metadata,
            buy_price: p.buy_price,
          },
        });
      }
    });
  }

  /**
   * Retrieves and filters enriched mobile products with price estimates and meta
   */
  public static getProducts(filter: MobileCatalogFilter = {}): EnrichedMobileProduct[] {
    this.ensureInitialized();
    const allProducts = PPOBProductService.getProducts();

    // Map into Enriched Products
    let enriched: EnrichedMobileProduct[] = allProducts
      .filter((p) => p.category_id === 'cat_pulsa' || p.category_id === 'cat_data' || p.operator)
      .map((p) => {
        const meta = (p.metadata || {}) as MobileDataMetadata & { mobile_type?: MobileProductType; buy_price?: number };
        const mobileType = meta.mobile_type || (p.category_id === 'cat_pulsa' ? MobileProductType.PULSA : MobileProductType.DATA);
        const buyPrice = meta.buy_price || p.denomination || 10000;
        const markup = 1500; // estimated selling margin
        const sellingEstimate = buyPrice + markup;

        return {
          ...p,
          mobile_type: mobileType,
          mobile_metadata: meta,
          selling_price_estimate: sellingEstimate,
        };
      });

    // 1. Operator Filter (by ID or Code)
    if (filter.operatorId || filter.operatorCode) {
      const op = filter.operatorId
        ? MobileOperatorService.getOperatorById(filter.operatorId)
        : MobileOperatorService.getOperatorByCode(filter.operatorCode!);

      if (op) {
        enriched = enriched.filter((p) => {
          const pOp = (p.operator || '').toUpperCase();
          const pBrand = (p.brand || '').toUpperCase();
          const opCode = op.code.toUpperCase();
          const opName = op.name.toUpperCase();
          const opShort = op.short_name.toUpperCase();

          return (
            pOp === opCode ||
            pBrand.includes(opCode) ||
            pBrand.includes(opShort) ||
            opName.includes(pBrand)
          );
        });
      }
    }

    // 2. Product Type Filter
    if (filter.productType) {
      enriched = enriched.filter((p) => p.mobile_type === filter.productType);
    }

    // 3. Package Category Filter (Daily, Weekly, Monthly, Unlimited, Streaming, etc.)
    if (filter.packageCategory) {
      enriched = enriched.filter(
        (p) => p.mobile_metadata?.package_category === filter.packageCategory
      );
    }

    // 4. Price Boundaries
    if (filter.minPrice !== undefined) {
      enriched = enriched.filter((p) => p.selling_price_estimate >= filter.minPrice!);
    }
    if (filter.maxPrice !== undefined) {
      enriched = enriched.filter((p) => p.selling_price_estimate <= filter.maxPrice!);
    }

    // 5. Validity Days Filter
    if (filter.minValidityDays !== undefined) {
      enriched = enriched.filter(
        (p) => (p.mobile_metadata?.validity_days || 0) >= filter.minValidityDays!
      );
    }
    if (filter.maxValidityDays !== undefined) {
      enriched = enriched.filter(
        (p) => (p.mobile_metadata?.validity_days || 0) <= filter.maxValidityDays!
      );
    }

    // 6. Flags
    if (filter.isPromoOnly) {
      enriched = enriched.filter((p) => p.mobile_metadata?.is_promo);
    }
    if (filter.isRecommendedOnly) {
      enriched = enriched.filter((p) => p.mobile_metadata?.is_recommended);
    }

    // 7. Full-text Search (e.g. "10GB", "30 hari", "Combo", "Unlimited", "Telkomsel")
    if (filter.searchQuery && filter.searchQuery.trim() !== '') {
      const q = filter.searchQuery.toLowerCase().trim();
      enriched = enriched.filter((p) => {
        const nameMatch = p.name.toLowerCase().includes(q);
        const descMatch = (p.description || '').toLowerCase().includes(q);
        const quotaMatch = (p.mobile_metadata?.quota || '').toLowerCase().includes(q);
        const tagMatch = (p.mobile_metadata?.promo_tag || '').toLowerCase().includes(q);
        const brandMatch = (p.brand || '').toLowerCase().includes(q);
        const componentMatch = (p.mobile_metadata?.components || []).some(
          (c) => c.quotaValue.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
        );

        // Days match: e.g. "30 hari"
        const daysMatch = q.includes('hari') && p.mobile_metadata?.validity_days
          ? q.includes(String(p.mobile_metadata.validity_days))
          : false;

        return nameMatch || descMatch || quotaMatch || tagMatch || brandMatch || componentMatch || daysMatch;
      });
    }

    // 8. Sorting
    if (filter.sortBy) {
      switch (filter.sortBy) {
        case 'PRICE_ASC':
          enriched.sort((a, b) => a.selling_price_estimate - b.selling_price_estimate);
          break;
        case 'PRICE_DESC':
          enriched.sort((a, b) => b.selling_price_estimate - a.selling_price_estimate);
          break;
        case 'QUOTA_DESC':
          enriched.sort(
            (a, b) =>
              (b.mobile_metadata?.quota_bytes || b.denomination || 0) -
              (a.mobile_metadata?.quota_bytes || a.denomination || 0)
          );
          break;
        case 'VALIDITY_DESC':
          enriched.sort(
            (a, b) =>
              (b.mobile_metadata?.validity_days || 0) - (a.mobile_metadata?.validity_days || 0)
          );
          break;
        case 'POPULARITY_DESC':
          enriched.sort(
            (a, b) =>
              (b.mobile_metadata?.popular_score || 0) - (a.mobile_metadata?.popular_score || 0)
          );
          break;
        case 'RECOMMENDED':
          enriched.sort((a, b) => {
            if (a.mobile_metadata?.is_recommended && !b.mobile_metadata?.is_recommended) return -1;
            if (!a.mobile_metadata?.is_recommended && b.mobile_metadata?.is_recommended) return 1;
            return (b.mobile_metadata?.popular_score || 0) - (a.mobile_metadata?.popular_score || 0);
          });
          break;
        case 'SORT_ORDER':
        default:
          enriched.sort((a, b) => a.sort_order - b.sort_order);
          break;
      }
    }

    return enriched;
  }

  /**
   * Retrieves single product by SKU
   */
  public static getProductBySku(sku: string): EnrichedMobileProduct | undefined {
    const products = this.getProducts();
    return products.find((p) => p.sku === sku);
  }
}
