import {
  PPOBProductEntity,
  PPOBProductStatus,
  PPOBProductType,
  ProductInputSchema,
  ProductOutputSchema,
} from '../../types/ppob';
import { auditService } from '../audit/audit.service';

/**
 * PPOB Product & SKU Service
 * Master product catalog, SKU uniqueness, input/output schemas
 */
export class PPOBProductService {
  private static products: Map<string, PPOBProductEntity> = new Map();

  static {
    this.seedDefaultProducts();
  }

  private static seedDefaultProducts(): void {
    const defaultProducts: Array<Omit<PPOBProductEntity, 'created_at' | 'updated_at'>> = [
      // PULSA TELKOMSEL
      {
        id: 'prod_tsel_10k',
        category_id: 'cat_pulsa',
        product_code: 'PULSA_TSEL_10K',
        sku: 'PLSA10000_TSEL',
        name: 'Telkomsel Reguler Rp 10.000',
        description: 'Pulsa reguler Telkomsel menambah masa aktif 15 hari',
        brand: 'Telkomsel',
        operator: 'TELKOMSEL',
        product_type: PPOBProductType.PREPAID,
        denomination: 10000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 1,
        input_schema: {
          fields: [
            {
              name: 'destination_number',
              label: 'Nomor Handphone',
              type: 'tel',
              placeholder: 'Contoh: 081234567890',
              regex: '^(\\+62|62|0)8[1-9][0-9]{7,10}$',
              required: true,
              helperText: 'Pastikan nomor Telkomsel aktif dan tidak dalam masa tenggang',
            },
          ],
        },
        output_schema: {
          fields: [
            { key: 'serial_number', label: 'Nomor Seri (SN)', type: 'code' },
            { key: 'destination_number', label: 'Nomor Tujuan', type: 'string' },
          ],
        },
      },
      {
        id: 'prod_tsel_25k',
        category_id: 'cat_pulsa',
        product_code: 'PULSA_TSEL_25K',
        sku: 'PLSA25000_TSEL',
        name: 'Telkomsel Reguler Rp 25.000',
        description: 'Pulsa reguler Telkomsel menambah masa aktif 30 hari',
        brand: 'Telkomsel',
        operator: 'TELKOMSEL',
        product_type: PPOBProductType.PREPAID,
        denomination: 25000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 2,
        input_schema: {
          fields: [
            {
              name: 'destination_number',
              label: 'Nomor Handphone',
              type: 'tel',
              placeholder: 'Contoh: 081234567890',
              regex: '^(\\+62|62|0)8[1-9][0-9]{7,10}$',
              required: true,
            },
          ],
        },
        output_schema: {
          fields: [
            { key: 'serial_number', label: 'Nomor Seri (SN)', type: 'code' },
            { key: 'destination_number', label: 'Nomor Tujuan', type: 'string' },
          ],
        },
      },
      {
        id: 'prod_tsel_50k',
        category_id: 'cat_pulsa',
        product_code: 'PULSA_TSEL_50K',
        sku: 'PLSA50000_TSEL',
        name: 'Telkomsel Reguler Rp 50.000',
        description: 'Pulsa reguler Telkomsel menambah masa aktif 45 hari',
        brand: 'Telkomsel',
        operator: 'TELKOMSEL',
        product_type: PPOBProductType.PREPAID,
        denomination: 50000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 3,
        input_schema: {
          fields: [
            {
              name: 'destination_number',
              label: 'Nomor Handphone',
              type: 'tel',
              placeholder: 'Contoh: 081234567890',
              required: true,
            },
          ],
        },
      },

      // PULSA INDOSAT
      {
        id: 'prod_isat_10k',
        category_id: 'cat_pulsa',
        product_code: 'PULSA_ISAT_10K',
        sku: 'PLSA10000_ISAT',
        name: 'Indosat Ooredoo Rp 10.000',
        description: 'Pulsa reguler Indosat IM3',
        brand: 'Indosat',
        operator: 'INDOSAT',
        product_type: PPOBProductType.PREPAID,
        denomination: 10000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 4,
        input_schema: {
          fields: [
            {
              name: 'destination_number',
              label: 'Nomor Indosat',
              type: 'tel',
              placeholder: '0857xxxxxxxx',
              required: true,
            },
          ],
        },
      },

      // DATA
      {
        id: 'prod_data_tsel_10gb',
        category_id: 'cat_data',
        product_code: 'DATA_TSEL_10GB_30D',
        sku: 'DATA10GB_TSEL_30D',
        name: 'Telkomsel OMG! Nonton 10GB 30 Hari',
        description: 'Kuota Utama 8GB + Kuota Nonton 2GB 24 Jam masa aktif 30 Hari',
        brand: 'Telkomsel',
        operator: 'TELKOMSEL',
        product_type: PPOBProductType.PREPAID,
        denomination: 10,
        unit: 'GB',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 1,
        input_schema: {
          fields: [
            {
              name: 'destination_number',
              label: 'Nomor Telkomsel',
              type: 'tel',
              placeholder: '0812xxxxxxxx',
              required: true,
            },
          ],
        },
      },

      // PLN TOKEN (PREPAID)
      {
        id: 'prod_pln_token_20k',
        category_id: 'cat_pln',
        product_code: 'PLN_TOKEN_20K',
        sku: 'PLN_TOKEN_20000',
        name: 'Token Listrik PLN Rp 20.000',
        description: 'Strum token prabayar PLN 20.000 untuk meteran prabayar',
        brand: 'PLN',
        operator: 'PLN',
        product_type: PPOBProductType.PREPAID,
        denomination: 20000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 1,
        input_schema: {
          fields: [
            {
              name: 'meter_number',
              label: 'Nomor Meter / ID Pelanggan PLN',
              type: 'string',
              placeholder: 'Contoh: 14234567890 (11-12 digit)',
              regex: '^[0-9]{11,12}$',
              required: true,
              helperText: 'Masukkan 11-12 digit IDPEL atau No Meter PLN Anda',
            },
          ],
        },
        output_schema: {
          fields: [
            { key: 'token', label: 'Stroom Token 20 Digit', type: 'code' },
            { key: 'customer_name', label: 'Nama Pelanggan', type: 'string' },
            { key: 'kwh', label: 'Jumlah Kwh Didapat', type: 'string' },
            { key: 'meter_number', label: 'Nomor Meter', type: 'string' },
          ],
        },
      },
      {
        id: 'prod_pln_token_50k',
        category_id: 'cat_pln',
        product_code: 'PLN_TOKEN_50K',
        sku: 'PLN_TOKEN_50000',
        name: 'Token Listrik PLN Rp 50.000',
        description: 'Strum token prabayar PLN 50.000 untuk meteran prabayar',
        brand: 'PLN',
        operator: 'PLN',
        product_type: PPOBProductType.PREPAID,
        denomination: 50000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 2,
        input_schema: {
          fields: [
            {
              name: 'meter_number',
              label: 'Nomor Meter / ID Pelanggan',
              type: 'string',
              placeholder: '11-12 digit nomor meter',
              required: true,
            },
          ],
        },
        output_schema: {
          fields: [
            { key: 'token', label: 'Stroom Token 20 Digit', type: 'code' },
            { key: 'customer_name', label: 'Nama Pelanggan', type: 'string' },
            { key: 'kwh', label: 'Jumlah Kwh Didapat', type: 'string' },
          ],
        },
      },
      {
        id: 'prod_pln_token_100k',
        category_id: 'cat_pln',
        product_code: 'PLN_TOKEN_100K',
        sku: 'PLN_TOKEN_100000',
        name: 'Token Listrik PLN Rp 100.000',
        description: 'Strum token prabayar PLN 100.000 untuk meteran prabayar',
        brand: 'PLN',
        operator: 'PLN',
        product_type: PPOBProductType.PREPAID,
        denomination: 100000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 3,
        input_schema: {
          fields: [
            {
              name: 'meter_number',
              label: 'Nomor Meter / ID Pelanggan',
              type: 'string',
              placeholder: '11-12 digit nomor meter',
              required: true,
            },
          ],
        },
      },
      {
        id: 'prod_pln_token_200k',
        category_id: 'cat_pln',
        product_code: 'PLN_TOKEN_200K',
        sku: 'PLN_TOKEN_200000',
        name: 'Token Listrik PLN Rp 200.000',
        description: 'Strum token prabayar PLN 200.000 untuk meteran prabayar',
        brand: 'PLN',
        operator: 'PLN',
        product_type: PPOBProductType.PREPAID,
        denomination: 200000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 4,
        input_schema: {
          fields: [
            {
              name: 'meter_number',
              label: 'Nomor Meter / ID Pelanggan',
              type: 'string',
              placeholder: '11-12 digit nomor meter',
              required: true,
            },
          ],
        },
      },
      {
        id: 'prod_pln_token_500k',
        category_id: 'cat_pln',
        product_code: 'PLN_TOKEN_500K',
        sku: 'PLN_TOKEN_500000',
        name: 'Token Listrik PLN Rp 500.000',
        description: 'Strum token prabayar PLN 500.000 untuk meteran prabayar',
        brand: 'PLN',
        operator: 'PLN',
        product_type: PPOBProductType.PREPAID,
        denomination: 500000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 5,
        input_schema: {
          fields: [
            {
              name: 'meter_number',
              label: 'Nomor Meter / ID Pelanggan',
              type: 'string',
              placeholder: '11-12 digit nomor meter',
              required: true,
            },
          ],
        },
      },
      {
        id: 'prod_pln_token_1000k',
        category_id: 'cat_pln',
        product_code: 'PLN_TOKEN_1000K',
        sku: 'PLN_TOKEN_1000000',
        name: 'Token Listrik PLN Rp 1.000.000',
        description: 'Strum token prabayar PLN 1.000.000 untuk meteran prabayar',
        brand: 'PLN',
        operator: 'PLN',
        product_type: PPOBProductType.PREPAID,
        denomination: 1000000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 6,
        input_schema: {
          fields: [
            {
              name: 'meter_number',
              label: 'Nomor Meter / ID Pelanggan',
              type: 'string',
              placeholder: '11-12 digit nomor meter',
              required: true,
            },
          ],
        },
      },

      // PLN PASCABAYAR (POSTPAID BILL)
      {
        id: 'prod_pln_postpaid',
        category_id: 'cat_pln',
        product_code: 'PLN_POSTPAID_BILL',
        sku: 'PLN_TAGIHAN_BULANAN',
        name: 'Tagihan Listrik PLN Pascabayar',
        description: 'Cek & bayar tagihan bulanan rekening listrik pascabayar seluruh Indonesia',
        brand: 'PLN',
        operator: 'PLN',
        product_type: PPOBProductType.POSTPAID,
        unit: 'BILL',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 10,
        input_schema: {
          fields: [
            {
              name: 'customer_number',
              label: 'ID Pelanggan Listrik',
              type: 'string',
              placeholder: 'Contoh: 542109876543',
              required: true,
              helperText: 'Nomor 12 digit rekening listrik terdaftar di meteran PLN',
            },
          ],
        },
        output_schema: {
          fields: [
            { key: 'customer_name', label: 'Nama Pelanggan', type: 'string' },
            { key: 'tariff_power', label: 'Tarif / Daya', type: 'string' },
            { key: 'period', label: 'Bulan / Periode', type: 'string' },
            { key: 'stand_meter', label: 'Stand Meter', type: 'string' },
          ],
        },
      },

      // PLN NON-TAGLIS (POSTPAID BILL / INVOICE)
      {
        id: 'prod_pln_nontaglis',
        category_id: 'cat_pln',
        product_code: 'PLN_NONTAGLIS_BILL',
        sku: 'PLN_NONTAGLIS',
        name: 'PLN Non-Taglis (Pasang Baru / Tambah Daya)',
        description: 'Pembayaran tagihan non-listrik PLN (penyambungan baru, ubah daya, ganti meteran)',
        brand: 'PLN',
        operator: 'PLN',
        product_type: PPOBProductType.POSTPAID,
        unit: 'BILL',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 11,
        input_schema: {
          fields: [
            {
              name: 'registration_number',
              label: 'Nomor Registrasi Non-Taglis',
              type: 'string',
              placeholder: '13 digit nomor registrasi',
              required: true,
              helperText: 'Nomor registrasi dari PLN Mobile atau loket PLN',
            },
          ],
        },
      },

      // PDAM (POSTPAID)
      {
        id: 'prod_pdam_sby',
        category_id: 'cat_pdam',
        product_code: 'PDAM_SURABAYA_SURYA_SEMBADA',
        sku: 'PDAM_KOTA_SURABAYA',
        name: 'PDAM Kota Surabaya (Surya Sembada)',
        description: 'Pembayaran tagihan air PDAM Kota Surabaya',
        brand: 'PDAM',
        operator: 'PDAM_SURABAYA',
        product_type: PPOBProductType.POSTPAID,
        unit: 'BILL',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 1,
        input_schema: {
          fields: [
            {
              name: 'customer_number',
              label: 'Nomor Pelanggan PDAM',
              type: 'string',
              placeholder: 'Contoh: 10293847',
              required: true,
            },
          ],
        },
      },

      // BPJS KESEHATAN (POSTPAID)
      {
        id: 'prod_bpjs_kesehatan',
        category_id: 'cat_bpjs',
        product_code: 'BPJS_KESEHATAN_IURAN',
        sku: 'BPJS_KESEHATAN_IURAN_KELUARGA',
        name: 'BPJS Kesehatan Mandiri',
        description: 'Bayar iuran bulanan BPJS Kesehatan keluarga',
        brand: 'BPJS',
        operator: 'BPJS_KESEHATAN',
        product_type: PPOBProductType.POSTPAID,
        unit: 'BILL',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 1,
        input_schema: {
          fields: [
            {
              name: 'customer_number',
              label: 'Nomor Virtual Account / Kartu BPJS',
              type: 'string',
              placeholder: 'Contoh: 8888801234567890',
              required: true,
            },
            {
              name: 'months_count',
              label: 'Jumlah Bulan Bayar',
              type: 'select',
              required: true,
              options: [
                { label: '1 Bulan', value: '1' },
                { label: '2 Bulan', value: '2' },
                { label: '3 Bulan', value: '3' },
                { label: '6 Bulan', value: '6' },
                { label: '12 Bulan (1 Tahun)', value: '12' },
              ],
            },
          ],
        },
      },

      // GAME VOUCHER
      {
        id: 'prod_mlbb_86d',
        category_id: 'cat_game',
        product_code: 'GAME_MLBB_86_DIAMONDS',
        sku: 'GAME_MLBB_86_DM',
        name: 'Mobile Legends: Bang Bang 86 Diamonds',
        description: 'Top up instan Diamond MLBB masuk 1-3 detik',
        brand: 'Moonton',
        operator: 'MOBILE_LEGENDS',
        product_type: PPOBProductType.PREPAID,
        denomination: 86,
        unit: 'DIAMOND',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 1,
        input_schema: {
          fields: [
            {
              name: 'user_id',
              label: 'User ID MLBB',
              type: 'string',
              placeholder: 'Contoh: 12345678',
              required: true,
            },
            {
              name: 'zone_id',
              label: 'Zone ID (Server)',
              type: 'string',
              placeholder: 'Contoh: 2024',
              required: true,
            },
          ],
        },
      },
    ];

    const now = new Date().toISOString();
    defaultProducts.forEach((prod) => {
      this.products.set(prod.id, {
        ...prod,
        created_at: now,
        updated_at: now,
      });
    });
  }

  public static getProducts(includeDeleted = false): PPOBProductEntity[] {
    return Array.from(this.products.values())
      .filter((p) => includeDeleted || !p.deleted_at)
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  public static getProductById(id: string): PPOBProductEntity | null {
    const p = this.products.get(id);
    if (!p || p.deleted_at) return null;
    return p;
  }

  public static getProductBySku(sku: string): PPOBProductEntity | null {
    const p = Array.from(this.products.values()).find(
      (item) => item.sku.toUpperCase() === sku.toUpperCase() && !item.deleted_at
    );
    return p || null;
  }

  public static getProductByCode(code: string): PPOBProductEntity | null {
    const p = Array.from(this.products.values()).find(
      (item) => item.product_code.toUpperCase() === code.toUpperCase() && !item.deleted_at
    );
    return p || null;
  }

  public static getProductsByCategory(categoryId: string): PPOBProductEntity[] {
    return this.getProducts().filter(
      (p) => p.category_id === categoryId && p.status === PPOBProductStatus.ACTIVE
    );
  }

  public static getCustomerVisibleProducts(filters?: {
    categoryId?: string;
    brand?: string;
    operator?: string;
    search?: string;
    productType?: PPOBProductType;
  }): PPOBProductEntity[] {
    let list = this.getProducts().filter(
      (p) => p.customer_visible && p.status === PPOBProductStatus.ACTIVE
    );

    if (filters?.categoryId) {
      list = list.filter((p) => p.category_id === filters.categoryId);
    }
    if (filters?.brand) {
      list = list.filter((p) => p.brand.toLowerCase() === filters.brand?.toLowerCase());
    }
    if (filters?.operator) {
      list = list.filter((p) => p.operator?.toLowerCase() === filters.operator?.toLowerCase());
    }
    if (filters?.productType) {
      list = list.filter((p) => p.product_type === filters.productType);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.operator && p.operator.toLowerCase().includes(q))
      );
    }

    return list;
  }

  public static createProduct(
    data: Omit<PPOBProductEntity, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>,
    adminEmail = 'admin@ppob.local'
  ): PPOBProductEntity {
    // Validate SKU uniqueness
    if (this.getProductBySku(data.sku)) {
      throw new Error(`SKU '${data.sku}' sudah digunakan pada produk lain.`);
    }
    if (this.getProductByCode(data.product_code)) {
      throw new Error(`Product code '${data.product_code}' sudah terdaftar.`);
    }

    const id = `prod_${data.sku.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36)}`;
    const now = new Date().toISOString();

    const newProduct: PPOBProductEntity = {
      ...data,
      id,
      created_at: now,
      updated_at: now,
    };

    this.products.set(id, newProduct);

    auditService.recordEvent({
      action: 'PPOB_PRODUCT_CREATED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_PRODUCT',
      resourceId: id,
      metadata: { sku: data.sku, name: data.name, categoryId: data.category_id },
    });

    return newProduct;
  }

  public static updateProduct(
    id: string,
    updates: Partial<Omit<PPOBProductEntity, 'id' | 'created_at' | 'deleted_at'>>,
    adminEmail = 'admin@ppob.local'
  ): PPOBProductEntity {
    const existing = this.products.get(id);
    if (!existing || existing.deleted_at) {
      throw new Error(`Produk ID '${id}' tidak ditemukan.`);
    }

    // If updating SKU, check uniqueness
    if (updates.sku && updates.sku !== existing.sku) {
      const match = this.getProductBySku(updates.sku);
      if (match && match.id !== id) {
        throw new Error(`SKU '${updates.sku}' sudah digunakan oleh produk lain.`);
      }
    }

    const updated: PPOBProductEntity = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    this.products.set(id, updated);

    auditService.recordEvent({
      action: 'PPOB_PRODUCT_UPDATED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_PRODUCT',
      resourceId: id,
      metadata: { updates },
    });

    return updated;
  }

  public static deleteProduct(id: string, adminEmail = 'admin@ppob.local'): boolean {
    const existing = this.products.get(id);
    if (!existing || existing.deleted_at) return false;

    // Soft delete
    existing.deleted_at = new Date().toISOString();
    existing.status = PPOBProductStatus.ARCHIVED;
    this.products.set(id, existing);

    auditService.recordEvent({
      action: 'PPOB_PRODUCT_ARCHIVED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_PRODUCT',
      resourceId: id,
      metadata: { sku: existing.sku, name: existing.name },
    });

    return true;
  }
}
