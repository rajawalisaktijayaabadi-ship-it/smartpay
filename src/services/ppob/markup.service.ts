import { MarkupScope, MarkupType, PPOBMarkupEntity } from '../../types/ppob';
import { UserRole } from '../../constants/roles';
import { auditService } from '../audit/audit.service';

/**
 * PPOB Markup Service
 * Configurable, multi-tiered markup engine with deterministic resolution precedence:
 * PRODUCT -> MERCHANT -> ROLE -> CATEGORY -> GLOBAL
 */
export class PPOBMarkupService {
  private static markups: Map<string, PPOBMarkupEntity> = new Map();

  static {
    this.seedDefaultMarkups();
  }

  private static seedDefaultMarkups(): void {
    const now = new Date().toISOString();

    const sampleMarkups: Array<Omit<PPOBMarkupEntity, 'created_at' | 'updated_at'>> = [
      // Global Fallback Markup (Rp 1.000)
      {
        id: 'mrk_global_default',
        scope: MarkupScope.GLOBAL,
        type: MarkupType.FIXED,
        value: 1000,
        priority: 10,
        status: 'ACTIVE',
        effective_from: now,
      },
      // Category Markup for Pulsa (Rp 1.250 for standard customer)
      {
        id: 'mrk_cat_pulsa',
        scope: MarkupScope.CATEGORY,
        category_id: 'cat_pulsa',
        type: MarkupType.FIXED,
        value: 1250,
        priority: 20,
        status: 'ACTIVE',
        effective_from: now,
      },
      // Category Markup for PLN Token (Rp 1.450)
      {
        id: 'mrk_cat_pln',
        scope: MarkupScope.CATEGORY,
        category_id: 'cat_pln',
        type: MarkupType.FIXED,
        value: 1450,
        priority: 20,
        status: 'ACTIVE',
        effective_from: now,
      },
      // Category Markup for Game Voucher (5% percentage margin)
      {
        id: 'mrk_cat_game',
        scope: MarkupScope.CATEGORY,
        category_id: 'cat_game',
        type: MarkupType.PERCENTAGE,
        value: 5.0, // 5%
        priority: 25,
        status: 'ACTIVE',
        effective_from: now,
      },
      // Role Markup for Resellers (Rp 350 margin - cheaper wholesale pricing)
      {
        id: 'mrk_role_reseller',
        scope: MarkupScope.ROLE,
        role: UserRole.RESELLER,
        type: MarkupType.FIXED,
        value: 350,
        priority: 40,
        status: 'ACTIVE',
        effective_from: now,
      },
      // Role Markup for Merchants (Rp 450 margin)
      {
        id: 'mrk_role_merchant',
        scope: MarkupScope.ROLE,
        role: UserRole.MERCHANT,
        type: MarkupType.FIXED,
        value: 450,
        priority: 40,
        status: 'ACTIVE',
        effective_from: now,
      },
      // Product Specific Markup (Telkomsel 10K = Rp 1.150)
      {
        id: 'mrk_prod_tsel10k',
        scope: MarkupScope.PRODUCT,
        product_id: 'prod_tsel_10k',
        type: MarkupType.FIXED,
        value: 1150,
        priority: 50,
        status: 'ACTIVE',
        effective_from: now,
      },
    ];

    sampleMarkups.forEach((m) => {
      this.markups.set(m.id, {
        ...m,
        created_at: now,
        updated_at: now,
      });
    });
  }

  public static getMarkups(): PPOBMarkupEntity[] {
    return Array.from(this.markups.values()).sort((a, b) => b.priority - a.priority);
  }

  public static getMarkupById(id: string): PPOBMarkupEntity | null {
    return this.markups.get(id) || null;
  }

  public static createMarkup(
    data: Omit<PPOBMarkupEntity, 'id' | 'created_at' | 'updated_at'>,
    adminEmail = 'admin@ppob.local'
  ): PPOBMarkupEntity {
    const id = `mrk_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newMarkup: PPOBMarkupEntity = {
      ...data,
      id,
      created_at: now,
      updated_at: now,
    };

    this.markups.set(id, newMarkup);

    auditService.recordEvent({
      action: 'MARKUP_CHANGED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_MARKUP',
      resourceId: id,
      metadata: { scope: data.scope, type: data.type, value: data.value },
    });

    return newMarkup;
  }

  public static updateMarkup(
    id: string,
    updates: Partial<Omit<PPOBMarkupEntity, 'id' | 'created_at'>>,
    adminEmail = 'admin@ppob.local'
  ): PPOBMarkupEntity {
    const existing = this.markups.get(id);
    if (!existing) throw new Error(`Markup ID '${id}' tidak ditemukan.`);

    const updated: PPOBMarkupEntity = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    this.markups.set(id, updated);

    auditService.recordEvent({
      action: 'MARKUP_CHANGED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_MARKUP',
      resourceId: id,
      metadata: { updates },
    });

    return updated;
  }

  public static deleteMarkup(id: string, adminEmail = 'admin@ppob.local'): boolean {
    const existing = this.markups.get(id);
    if (!existing) return false;

    this.markups.delete(id);

    auditService.recordEvent({
      action: 'MARKUP_CHANGED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_MARKUP',
      resourceId: id,
      metadata: { action: 'DELETED', previousValue: existing.value },
    });

    return true;
  }

  /**
   * Deterministic Markup Resolution Precedence:
   * 1. Product Scope (Highest specific match)
   * 2. Merchant Scope
   * 3. Role Scope (e.g. RESELLER, MERCHANT wholesale rates)
   * 4. Category Scope
   * 5. Global Scope (Fallback)
   */
  public static resolveMarkup(params: {
    productId: string;
    categoryId?: string;
    role?: UserRole;
    merchantId?: string;
    basePrice: number;
  }): { markupAmount: number; appliedRule: PPOBMarkupEntity | null } {
    const activeRules = this.getMarkups().filter((m) => m.status === 'ACTIVE');

    // 1. Check Product Specific
    const productRule = activeRules.find(
      (m) => m.scope === MarkupScope.PRODUCT && m.product_id === params.productId
    );
    if (productRule) {
      return {
        markupAmount: this.calculateValue(productRule, params.basePrice),
        appliedRule: productRule,
      };
    }

    // 2. Check Merchant Specific
    if (params.merchantId) {
      const merchantRule = activeRules.find(
        (m) => m.scope === MarkupScope.MERCHANT && m.scope_id === params.merchantId
      );
      if (merchantRule) {
        return {
          markupAmount: this.calculateValue(merchantRule, params.basePrice),
          appliedRule: merchantRule,
        };
      }
    }

    // 3. Check Role Specific
    if (params.role) {
      const roleRule = activeRules.find(
        (m) => m.scope === MarkupScope.ROLE && m.role === params.role
      );
      if (roleRule) {
        return {
          markupAmount: this.calculateValue(roleRule, params.basePrice),
          appliedRule: roleRule,
        };
      }
    }

    // 4. Check Category Specific
    if (params.categoryId) {
      const categoryRule = activeRules.find(
        (m) => m.scope === MarkupScope.CATEGORY && m.category_id === params.categoryId
      );
      if (categoryRule) {
        return {
          markupAmount: this.calculateValue(categoryRule, params.basePrice),
          appliedRule: categoryRule,
        };
      }
    }

    // 5. Global Fallback
    const globalRule = activeRules.find((m) => m.scope === MarkupScope.GLOBAL);
    if (globalRule) {
      return {
        markupAmount: this.calculateValue(globalRule, params.basePrice),
        appliedRule: globalRule,
      };
    }

    return { markupAmount: 1000, appliedRule: null };
  }

  private static calculateValue(rule: PPOBMarkupEntity, basePrice: number): number {
    let result = 0;
    if (rule.type === MarkupType.FIXED) {
      result = rule.value;
    } else if (rule.type === MarkupType.PERCENTAGE) {
      result = Math.round((basePrice * rule.value) / 100);
    } else if (rule.type === MarkupType.TIERED) {
      // Tiered by base price brackets
      if (basePrice <= 25000) result = rule.value;
      else if (basePrice <= 100000) result = rule.value * 1.5;
      else result = rule.value * 2;
    }

    // Bounds checking
    if (rule.minimum_amount && result < rule.minimum_amount) {
      result = rule.minimum_amount;
    }
    if (rule.maximum_amount && result > rule.maximum_amount) {
      result = rule.maximum_amount;
    }

    return Math.max(0, result);
  }
}
