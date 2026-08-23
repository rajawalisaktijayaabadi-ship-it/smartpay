import { PPOBCategoryEntity, PPOBCategoryStatus } from '../../types/ppob';
import { auditService } from '../audit/audit.service';

/**
 * PPOB Category Service
 * Handles configurable, hierarchical PPOB service categories
 */
export class PPOBCategoryService {
  private static categories: Map<string, PPOBCategoryEntity> = new Map();

  static {
    this.seedDefaultCategories();
  }

  private static seedDefaultCategories(): void {
    const defaultCategories: Array<Omit<PPOBCategoryEntity, 'created_at' | 'updated_at'>> = [
      {
        id: 'cat_pulsa',
        code: 'PULSA',
        name: 'Pulsa Reguler',
        description: 'Isi ulang pulsa prabayar seluruh operator Indonesia (Telkomsel, Indosat, XL, Tri, Smartfren)',
        icon: 'Smartphone',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 1,
        is_customer_visible: true,
        parent_id: null,
      },
      {
        id: 'cat_data',
        code: 'DATA',
        name: 'Paket Data & Internet',
        description: 'Paket kuota internet prabayar harian, mingguan, dan bulanan',
        icon: 'Wifi',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 2,
        is_customer_visible: true,
        parent_id: null,
      },
      {
        id: 'cat_pln',
        code: 'PLN',
        name: 'Listrik PLN',
        description: 'Token listrik prabayar dan pembayaran tagihan listrik pascabayar PLN',
        icon: 'Zap',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 3,
        is_customer_visible: true,
        parent_id: null,
      },
      {
        id: 'cat_pdam',
        code: 'PDAM',
        name: 'Air PDAM',
        description: 'Pembayaran tagihan air PDAM di lebih dari 100 kota & kabupaten',
        icon: 'Droplet',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 4,
        is_customer_visible: true,
        parent_id: null,
      },
      {
        id: 'cat_bpjs',
        code: 'BPJS',
        name: 'BPJS Kesehatan',
        description: 'Cek & bayar iuran jaminan kesehatan BPJS secara instan',
        icon: 'HeartPulse',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 5,
        is_customer_visible: true,
        parent_id: null,
      },
      {
        id: 'cat_internet',
        code: 'INTERNET',
        name: 'Internet & TV Kabel',
        description: 'IndiHome, FirstMedia, MyRepublic, Biznet, CBN, MNC Play',
        icon: 'Tv',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 6,
        is_customer_visible: true,
        parent_id: null,
      },
      {
        id: 'cat_multifinance',
        code: 'MULTIFINANCE',
        name: 'Angsuran Kredit / Multifinance',
        description: 'Cicilan kendaraan dan pinjaman (FIF, Adira, BAF, OTO, Mega Finance)',
        icon: 'CreditCard',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 7,
        is_customer_visible: true,
        parent_id: null,
      },
      {
        id: 'cat_voucher',
        code: 'VOUCHER',
        name: 'Voucher Belanja & Makanan',
        description: 'Voucher digital Alfamart, Indomaret, Grab, Gojek, MAP',
        icon: 'Ticket',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 8,
        is_customer_visible: true,
        parent_id: null,
      },
      {
        id: 'cat_game',
        code: 'GAME',
        name: 'Voucher Game',
        description: 'Top up Diamond Mobile Legends, Free Fire, PUBG, Steam Wallet, Genshin Impact',
        icon: 'Gamepad2',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 9,
        is_customer_visible: true,
        parent_id: null,
      },
      {
        id: 'cat_digital',
        code: 'DIGITAL',
        name: 'Layanan Digital & Streaming',
        description: 'Langganan Netflix, Spotify, Vidio, Disney+ Hotstar, YouTube Premium',
        icon: 'PlayCircle',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 10,
        is_customer_visible: true,
        parent_id: null,
      },
      {
        id: 'cat_other',
        code: 'OTHER',
        name: 'Lainnya',
        description: 'Pajak Daerah, PBB, E-Samsat, Donasi & Zakat',
        icon: 'MoreHorizontal',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 11,
        is_customer_visible: true,
        parent_id: null,
      },
    ];

    const now = new Date().toISOString();
    defaultCategories.forEach((cat) => {
      this.categories.set(cat.id, {
        ...cat,
        created_at: now,
        updated_at: now,
      });
    });
  }

  public static getCategories(includeDeleted = false): PPOBCategoryEntity[] {
    const list = Array.from(this.categories.values());
    return list
      .filter((c) => includeDeleted || !c.deleted_at)
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  public static getCustomerVisibleCategories(): PPOBCategoryEntity[] {
    return this.getCategories()
      .filter((c) => c.status === PPOBCategoryStatus.ACTIVE && c.is_customer_visible)
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  public static getCategoryById(id: string): PPOBCategoryEntity | null {
    const cat = this.categories.get(id);
    if (!cat || cat.deleted_at) return null;
    return cat;
  }

  public static getCategoryByCode(code: string): PPOBCategoryEntity | null {
    const cat = Array.from(this.categories.values()).find(
      (c) => c.code.toUpperCase() === code.toUpperCase() && !c.deleted_at
    );
    return cat || null;
  }

  public static getChildCategories(parentId: string): PPOBCategoryEntity[] {
    return this.getCategories().filter((c) => c.parent_id === parentId);
  }

  public static createCategory(
    data: Omit<PPOBCategoryEntity, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>,
    adminEmail = 'admin@ppob.local'
  ): PPOBCategoryEntity {
    const existing = this.getCategoryByCode(data.code);
    if (existing) {
      throw new Error(`Kategori dengan kode '${data.code}' sudah terdaftar.`);
    }

    const id = `cat_${data.code.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36)}`;
    const now = new Date().toISOString();

    const newCategory: PPOBCategoryEntity = {
      ...data,
      id,
      created_at: now,
      updated_at: now,
    };

    this.categories.set(id, newCategory);

    auditService.recordEvent({
      action: 'PPOB_CATEGORY_CREATED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_CATEGORY',
      resourceId: id,
      metadata: { code: data.code, name: data.name },
    });

    return newCategory;
  }

  public static updateCategory(
    id: string,
    updates: Partial<Omit<PPOBCategoryEntity, 'id' | 'created_at' | 'deleted_at'>>,
    adminEmail = 'admin@ppob.local'
  ): PPOBCategoryEntity {
    const existing = this.categories.get(id);
    if (!existing || existing.deleted_at) {
      throw new Error(`Kategori ID '${id}' tidak ditemukan.`);
    }

    const updated: PPOBCategoryEntity = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    this.categories.set(id, updated);

    auditService.recordEvent({
      action: 'PPOB_CATEGORY_UPDATED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_CATEGORY',
      resourceId: id,
      metadata: { updates },
    });

    return updated;
  }

  public static deleteCategory(id: string, adminEmail = 'admin@ppob.local'): boolean {
    const existing = this.categories.get(id);
    if (!existing || existing.deleted_at) {
      return false;
    }

    // Soft delete
    existing.deleted_at = new Date().toISOString();
    existing.status = PPOBCategoryStatus.INACTIVE;
    this.categories.set(id, existing);

    auditService.recordEvent({
      action: 'PPOB_CATEGORY_DELETED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_CATEGORY',
      resourceId: id,
      metadata: { code: existing.code, name: existing.name },
    });

    return true;
  }
}
