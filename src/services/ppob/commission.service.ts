import {
  CommissionScope,
  CommissionType,
  PPOBCommissionRuleEntity,
} from '../../types/ppob';
import { UserRole } from '../../constants/roles';
import { auditService } from '../audit/audit.service';

/**
 * PPOB Commission Service
 * Governs downline, reseller, agent, and merchant commission calculations
 */
export class PPOBCommissionService {
  private static rules: Map<string, PPOBCommissionRuleEntity> = new Map();

  static {
    this.seedDefaultCommissionRules();
  }

  private static seedDefaultCommissionRules(): void {
    const now = new Date().toISOString();

    const sampleRules: Array<Omit<PPOBCommissionRuleEntity, 'created_at' | 'updated_at'>> = [
      // Reseller Downline Fixed Commission (Rp 200 per trx)
      {
        id: 'com_reseller_default',
        scope: CommissionScope.RESELLER,
        type: CommissionType.FIXED,
        value: 200,
        priority: 20,
        status: 'ACTIVE',
        effective_from: now,
      },
      // Agent Direct Commission (Rp 150 per trx)
      {
        id: 'com_agent_default',
        scope: CommissionScope.AGENT,
        type: CommissionType.FIXED,
        value: 150,
        priority: 20,
        status: 'ACTIVE',
        effective_from: now,
      },
      // Affiliate Commission (1% on game vouchers)
      {
        id: 'com_game_affiliate',
        scope: CommissionScope.CATEGORY,
        category_id: 'cat_game',
        type: CommissionType.PERCENTAGE,
        value: 1.0, // 1%
        priority: 30,
        status: 'ACTIVE',
        effective_from: now,
      },
    ];

    sampleRules.forEach((r) => {
      this.rules.set(r.id, {
        ...r,
        created_at: now,
        updated_at: now,
      });
    });
  }

  public static getRules(): PPOBCommissionRuleEntity[] {
    return Array.from(this.rules.values()).sort((a, b) => b.priority - a.priority);
  }

  public static getRuleById(id: string): PPOBCommissionRuleEntity | null {
    return this.rules.get(id) || null;
  }

  public static createRule(
    data: Omit<PPOBCommissionRuleEntity, 'id' | 'created_at' | 'updated_at'>,
    adminEmail = 'admin@ppob.local'
  ): PPOBCommissionRuleEntity {
    const id = `com_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newRule: PPOBCommissionRuleEntity = {
      ...data,
      id,
      created_at: now,
      updated_at: now,
    };

    this.rules.set(id, newRule);

    auditService.recordEvent({
      action: 'COMMISSION_CHANGED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_COMMISSION_RULE',
      resourceId: id,
      metadata: { scope: data.scope, type: data.type, value: data.value },
    });

    return newRule;
  }

  public static updateRule(
    id: string,
    updates: Partial<Omit<PPOBCommissionRuleEntity, 'id' | 'created_at'>>,
    adminEmail = 'admin@ppob.local'
  ): PPOBCommissionRuleEntity {
    const existing = this.rules.get(id);
    if (!existing) throw new Error(`Commission Rule ID '${id}' tidak ditemukan.`);

    const updated: PPOBCommissionRuleEntity = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    this.rules.set(id, updated);

    auditService.recordEvent({
      action: 'COMMISSION_CHANGED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_COMMISSION_RULE',
      resourceId: id,
      metadata: { updates },
    });

    return updated;
  }

  public static deleteRule(id: string, adminEmail = 'admin@ppob.local'): boolean {
    const existing = this.rules.get(id);
    if (!existing) return false;

    this.rules.delete(id);

    auditService.recordEvent({
      action: 'COMMISSION_CHANGED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'PPOB_COMMISSION_RULE',
      resourceId: id,
      metadata: { action: 'DELETED', previousValue: existing.value },
    });

    return true;
  }

  /**
   * Resolves total applicable commission for a transaction
   */
  public static resolveCommission(params: {
    productId: string;
    categoryId?: string;
    role?: UserRole;
    resellerId?: string;
    agentId?: string;
    sellingPrice: number;
  }): { commissionAmount: number; appliedRule: PPOBCommissionRuleEntity | null } {
    const activeRules = this.getRules().filter((r) => r.status === 'ACTIVE');

    if (params.resellerId || params.role === UserRole.RESELLER) {
      const resellerRule = activeRules.find((r) => r.scope === CommissionScope.RESELLER);
      if (resellerRule) {
        return {
          commissionAmount: this.calculateValue(resellerRule, params.sellingPrice),
          appliedRule: resellerRule,
        };
      }
    }

    if (params.agentId) {
      const agentRule = activeRules.find((r) => r.scope === CommissionScope.AGENT);
      if (agentRule) {
        return {
          commissionAmount: this.calculateValue(agentRule, params.sellingPrice),
          appliedRule: agentRule,
        };
      }
    }

    // Category / Global
    if (params.categoryId) {
      const catRule = activeRules.find(
        (r) => r.scope === CommissionScope.CATEGORY && r.category_id === params.categoryId
      );
      if (catRule) {
        return {
          commissionAmount: this.calculateValue(catRule, params.sellingPrice),
          appliedRule: catRule,
        };
      }
    }

    return { commissionAmount: 0, appliedRule: null };
  }

  private static calculateValue(rule: PPOBCommissionRuleEntity, sellingPrice: number): number {
    if (rule.type === CommissionType.FIXED) {
      return rule.value;
    }
    if (rule.type === CommissionType.PERCENTAGE) {
      return Math.round((sellingPrice * rule.value) / 100);
    }
    return rule.value;
  }
}
