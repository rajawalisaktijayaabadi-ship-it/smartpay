import {
  MobileProductType,
  MobilePromotionEntity,
  MobilePromotionType,
  MobilePromotionUsageEntity,
} from '../../types/mobile';
import { auditService } from '../audit/audit.service';

export interface PromoValidationParams {
  code: string;
  userId: string;
  userRole?: string;
  operatorCode?: string;
  operatorId?: string;
  productSku: string;
  productType: MobileProductType;
  baseAmount: number;
}

export interface PromoApplicationResult {
  isValid: boolean;
  promotion?: MobilePromotionEntity;
  discountAmount: number;
  cashbackAmount: number;
  finalPayableAmount: number;
  rejectionReason?: string;
}

/**
 * MobilePromoEngine
 * Promotion, Discount, and Cashback evaluation engine.
 * Applies deterministic priority, quota tracking, user limit enforcement, and anti-negative balance guards.
 */
export class MobilePromoEngine {
  private static promotions: Map<string, MobilePromotionEntity> = new Map();
  private static usages: Map<string, MobilePromotionUsageEntity> = new Map();
  private static initialized = false;

  private static ensureInitialized() {
    if (this.initialized) return;
    this.initialized = true;

    // Seed Standard Telco Promotions
    const seedPromos: MobilePromotionEntity[] = [
      {
        id: 'prm_flash25',
        code: 'FLASH25',
        name: 'Diskon Kilat 25% Paket Data',
        description: 'Potongan 25% (Maksimal Rp10.000) untuk seluruh pembelian paket data Telkomsel & Indosat',
        type: MobilePromotionType.PERCENTAGE_DISCOUNT,
        discount_value: 25, // 25%
        max_discount_amount: 10000,
        min_purchase_amount: 25000,
        eligible_operators: ['TSEL', 'ISAT', 'op_tsel', 'op_isat'],
        eligible_product_types: [MobileProductType.DATA, MobileProductType.COMBO],
        start_date: new Date(Date.now() - 86400000 * 10).toISOString(),
        end_date: new Date(Date.now() + 86400000 * 30).toISOString(),
        quota_total: 1000,
        quota_used: 142,
        user_limit: 3,
        allow_stacking: false,
        priority: 10,
        is_active: true,
        status: 'ACTIVE',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'prm_hemat5k',
        code: 'HEMAT5K',
        name: 'Potongan Langsung Rp5.000',
        description: 'Potongan tetap Rp5.000 untuk transaksi minimal Rp50.000 semua operator',
        type: MobilePromotionType.FIXED_DISCOUNT,
        discount_value: 5000,
        min_purchase_amount: 50000,
        eligible_operators: ['*'],
        eligible_product_types: [MobileProductType.PULSA, MobileProductType.DATA, MobileProductType.COMBO],
        start_date: new Date(Date.now() - 86400000 * 5).toISOString(),
        end_date: new Date(Date.now() + 86400000 * 60).toISOString(),
        quota_total: 500,
        quota_used: 89,
        user_limit: 2,
        allow_stacking: false,
        priority: 8,
        is_active: true,
        status: 'ACTIVE',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'prm_cashback10',
        code: 'SUPERCB10',
        name: 'Cashback 10% Saldo Dompet',
        description: 'Cashback 10% (Maksimal Rp7.500) langsung masuk saldo setelah transaksi sukses',
        type: MobilePromotionType.CASHBACK,
        discount_value: 0,
        cashback_value: 10, // 10%
        max_cashback_amount: 7500,
        min_purchase_amount: 20000,
        eligible_operators: ['*'],
        eligible_product_types: [MobileProductType.PULSA, MobileProductType.DATA, MobileProductType.COMBO, MobileProductType.ROAMING],
        start_date: new Date(Date.now() - 86400000 * 5).toISOString(),
        end_date: new Date(Date.now() + 86400000 * 45).toISOString(),
        quota_total: 2000,
        quota_used: 310,
        user_limit: 5,
        allow_stacking: true,
        priority: 5,
        is_active: true,
        status: 'ACTIVE',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];

    seedPromos.forEach((p) => this.promotions.set(p.id, p));
  }

  public static getAllPromotions(): MobilePromotionEntity[] {
    this.ensureInitialized();
    return Array.from(this.promotions.values());
  }

  public static getActivePromotions(): MobilePromotionEntity[] {
    this.ensureInitialized();
    const now = new Date().getTime();
    return Array.from(this.promotions.values()).filter((p) => {
      const start = new Date(p.start_date).getTime();
      const end = new Date(p.end_date).getTime();
      return p.is_active && p.status === 'ACTIVE' && p.quota_used < p.quota_total && now >= start && now <= end;
    });
  }

  public static getPromotionByCode(code: string): MobilePromotionEntity | undefined {
    this.ensureInitialized();
    const clean = code.trim().toUpperCase();
    return Array.from(this.promotions.values()).find((p) => p.code.toUpperCase() === clean);
  }

  /**
   * Validates promo code and calculates exact discount and cashback
   */
  public static validateAndApplyPromo(params: PromoValidationParams): PromoApplicationResult {
    this.ensureInitialized();
    const promo = this.getPromotionByCode(params.code);

    if (!promo) {
      return {
        isValid: false,
        discountAmount: 0,
        cashbackAmount: 0,
        finalPayableAmount: params.baseAmount,
        rejectionReason: `Kode promo '${params.code}' tidak ditemukan.`,
      };
    }

    if (!promo.is_active || promo.status !== 'ACTIVE') {
      return {
        isValid: false,
        discountAmount: 0,
        cashbackAmount: 0,
        finalPayableAmount: params.baseAmount,
        rejectionReason: `Promo '${promo.code}' saat ini tidak aktif.`,
      };
    }

    const now = Date.now();
    if (now < new Date(promo.start_date).getTime()) {
      return {
        isValid: false,
        discountAmount: 0,
        cashbackAmount: 0,
        finalPayableAmount: params.baseAmount,
        rejectionReason: `Promo belum dimulai (Berlaku mulai ${new Date(promo.start_date).toLocaleDateString('id-ID')}).`,
      };
    }

    if (now > new Date(promo.end_date).getTime()) {
      return {
        isValid: false,
        discountAmount: 0,
        cashbackAmount: 0,
        finalPayableAmount: params.baseAmount,
        rejectionReason: 'Promo telah berakhir (Expired).',
      };
    }

    if (promo.quota_used >= promo.quota_total) {
      return {
        isValid: false,
        discountAmount: 0,
        cashbackAmount: 0,
        finalPayableAmount: params.baseAmount,
        rejectionReason: 'Kuota promo sudah habis.',
      };
    }

    if (params.baseAmount < promo.min_purchase_amount) {
      return {
        isValid: false,
        discountAmount: 0,
        cashbackAmount: 0,
        finalPayableAmount: params.baseAmount,
        rejectionReason: `Nominal transaksi minimal Rp${promo.min_purchase_amount.toLocaleString('id-ID')} untuk promo ini.`,
      };
    }

    // Check Operator Eligibility
    if (promo.eligible_operators && !promo.eligible_operators.includes('*')) {
      const opCode = (params.operatorCode || '').toUpperCase();
      const opId = (params.operatorId || '').toUpperCase();
      const matches = promo.eligible_operators.some((o) => {
        const uo = o.toUpperCase();
        return uo === opCode || uo === opId;
      });

      if (!matches) {
        return {
          isValid: false,
          discountAmount: 0,
          cashbackAmount: 0,
          finalPayableAmount: params.baseAmount,
          rejectionReason: `Promo ini tidak berlaku untuk operator yang dipilih.`,
        };
      }
    }

    // Check Product Type Eligibility
    if (promo.eligible_product_types && promo.eligible_product_types.length > 0) {
      if (!promo.eligible_product_types.includes(params.productType)) {
        return {
          isValid: false,
          discountAmount: 0,
          cashbackAmount: 0,
          finalPayableAmount: params.baseAmount,
          rejectionReason: `Promo ini hanya berlaku untuk jenis produk ${promo.eligible_product_types.join(', ')}.`,
        };
      }
    }

    // Check User Usage Limit
    const userUsages = Array.from(this.usages.values()).filter(
      (u) => u.promotion_id === promo.id && u.user_id === params.userId
    );
    if (userUsages.length >= promo.user_limit) {
      return {
        isValid: false,
        discountAmount: 0,
        cashbackAmount: 0,
        finalPayableAmount: params.baseAmount,
        rejectionReason: `Anda telah mencapai batas penggunaan maksimal (${promo.user_limit}x) untuk promo ini.`,
      };
    }

    // Calculate Discount
    let discount = 0;
    if (promo.type === MobilePromotionType.FIXED_DISCOUNT) {
      discount = promo.discount_value;
    } else if (promo.type === MobilePromotionType.PERCENTAGE_DISCOUNT) {
      discount = Math.round((params.baseAmount * promo.discount_value) / 100);
      if (promo.max_discount_amount) {
        discount = Math.min(discount, promo.max_discount_amount);
      }
    }

    // Ensure discount does not exceed base amount (prevents negative price)
    discount = Math.min(discount, params.baseAmount - 100); // leave min Rp100
    if (discount < 0) discount = 0;

    // Calculate Cashback
    let cashback = 0;
    if (promo.type === MobilePromotionType.CASHBACK && promo.cashback_value) {
      cashback = Math.round((params.baseAmount * promo.cashback_value) / 100);
      if (promo.max_cashback_amount) {
        cashback = Math.min(cashback, promo.max_cashback_amount);
      }
    }

    const finalPayable = Math.max(0, params.baseAmount - discount);

    return {
      isValid: true,
      promotion: promo,
      discountAmount: discount,
      cashbackAmount: cashback,
      finalPayableAmount: finalPayable,
    };
  }

  /**
   * Records promo usage upon transaction success
   */
  public static recordUsage(
    promotionId: string,
    userId: string,
    transactionId: string,
    discountAmount: number,
    cashbackAmount: number
  ): MobilePromotionUsageEntity {
    this.ensureInitialized();
    const promo = this.promotions.get(promotionId);
    if (promo) {
      promo.quota_used += 1;
      if (promo.quota_used >= promo.quota_total) {
        promo.status = 'DEPLETED';
      }
      this.promotions.set(promo.id, promo);
    }

    const id = `pru_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const usage: MobilePromotionUsageEntity = {
      id,
      promotion_id: promotionId,
      user_id: userId,
      transaction_id: transactionId,
      discount_amount: discountAmount,
      cashback_amount: cashbackAmount,
      used_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    this.usages.set(id, usage);

    auditService.recordEvent({
      action: 'PROMO_USED',
      actorEmail: userId,
      ipAddress: '127.0.0.1',
      resourceType: 'MOBILE_PROMO',
      resourceId: promotionId,
      metadata: { transactionId, discountAmount, cashbackAmount },
    });

    return usage;
  }

  // Admin CMS Methods
  public static createPromotion(
    data: Omit<MobilePromotionEntity, 'id' | 'created_at' | 'updated_at' | 'quota_used'>,
    actorEmail = 'admin@smartpay.id'
  ): MobilePromotionEntity {
    this.ensureInitialized();
    const id = `prm_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const now = new Date().toISOString();

    const entity: MobilePromotionEntity = {
      ...data,
      id,
      quota_used: 0,
      created_at: now,
      updated_at: now,
    };

    this.promotions.set(id, entity);

    auditService.recordEvent({
      action: 'PROMO_CREATED',
      actorEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'MOBILE_PROMO',
      resourceId: id,
      metadata: { code: entity.code, type: entity.type },
    });

    return entity;
  }

  public static updatePromotion(
    id: string,
    data: Partial<MobilePromotionEntity>,
    actorEmail = 'admin@smartpay.id'
  ): MobilePromotionEntity {
    this.ensureInitialized();
    const existing = this.promotions.get(id);
    if (!existing) throw new Error(`Promo ID '${id}' tidak ditemukan.`);

    const updated: MobilePromotionEntity = {
      ...existing,
      ...data,
      updated_at: new Date().toISOString(),
    };

    this.promotions.set(id, updated);

    auditService.recordEvent({
      action: 'PROMO_UPDATED',
      actorEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'MOBILE_PROMO',
      resourceId: id,
      metadata: data,
    });

    return updated;
  }
}
