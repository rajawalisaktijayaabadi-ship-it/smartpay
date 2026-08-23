import {
  ConditionOperator,
  Environment,
  RoutingConditionField,
  RoutingRequest,
  RoutingRuleAction,
  RoutingRuleCondition,
  RoutingRuleEntity,
  RoutingStrategyType,
} from '../../types/payment-routing';
import { ProviderType } from '../../types/provider-gateway';
import { PaymentMethodCode } from '../../types/payment-method';
import { auditService } from '../audit/audit.service';

/**
 * Routing Rule Engine
 * Evaluates configurable business rules with condition logic and rule priority.
 */
export class RoutingRuleEngine {
  private static rules: Map<string, RoutingRuleEntity> = new Map();
  private static initialized = false;

  /**
   * Initializes default routing rules
   */
  public static initialize(): void {
    if (this.initialized) return;

    const defaultRules: RoutingRuleEntity[] = [
      // 1. High-value QRIS transactions routed to Midtrans with Priority 1
      {
        id: 'rule_qris_high_value',
        name: 'High-Value QRIS Priority Routing',
        description: 'Directs QRIS payments over IDR 500,000 to Midtrans for highest stability and instantaneous Settlement',
        status: 'ACTIVE',
        priority: 1,
        environment: 'ALL',
        service_type: ProviderType.PAYMENT,
        payment_method: PaymentMethodCode.QRIS,
        conditions: [
          {
            id: 'c_qris_pm',
            field: RoutingConditionField.PAYMENT_METHOD,
            operator: ConditionOperator.EQUALS,
            value: PaymentMethodCode.QRIS,
          },
          {
            id: 'c_qris_amt',
            field: RoutingConditionField.AMOUNT,
            operator: ConditionOperator.GREATER_THAN,
            value: 500000,
          },
        ],
        actions: [
          {
            actionType: 'PREFER_PROVIDER',
            providerId: 'prov_midtrans',
            providerCode: 'MIDTRANS',
            fallbackProviderIds: ['prov_xendit', 'prov_tripay'],
            customBonusScore: 25,
          },
        ],
        created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
        updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      },

      // 2. Enterprise Merchant Virtual Account Routing to Xendit
      {
        id: 'rule_enterprise_va',
        name: 'Enterprise VA VIP Routing',
        description: 'Directs Virtual Account requests for VIP & Enterprise merchants to Xendit direct banking channels',
        status: 'ACTIVE',
        priority: 2,
        environment: 'ALL',
        service_type: ProviderType.PAYMENT,
        payment_method: PaymentMethodCode.VIRTUAL_ACCOUNT,
        conditions: [
          {
            id: 'c_va_pm',
            field: RoutingConditionField.PAYMENT_METHOD,
            operator: ConditionOperator.EQUALS,
            value: PaymentMethodCode.VIRTUAL_ACCOUNT,
          },
          {
            id: 'c_va_seg',
            field: RoutingConditionField.CUSTOMER_SEGMENT,
            operator: ConditionOperator.IN,
            value: ['VIP', 'ENTERPRISE'],
          },
        ],
        actions: [
          {
            actionType: 'PREFER_PROVIDER',
            providerId: 'prov_xendit',
            providerCode: 'XENDIT',
            fallbackProviderIds: ['prov_midtrans', 'prov_tripay'],
            customBonusScore: 20,
          },
        ],
        created_at: new Date(Date.now() - 86400000 * 8).toISOString(),
        updated_at: new Date(Date.now() - 86400000 * 1).toISOString(),
      },

      // 3. PLN Postpaid & Prepaid routed to IAK with Digiflazz fallback
      {
        id: 'rule_ppob_pln',
        name: 'PLN Electricity Optimal Routing',
        description: 'Routes PLN prepaid token and postpaid bill payments to IAK, fallback to Digiflazz',
        status: 'ACTIVE',
        priority: 3,
        environment: 'ALL',
        service_type: ProviderType.PLN,
        conditions: [
          {
            id: 'c_pln_svc',
            field: RoutingConditionField.SERVICE_TYPE,
            operator: ConditionOperator.IN,
            value: [ProviderType.PLN, ProviderType.PPOB],
          },
        ],
        actions: [
          {
            actionType: 'PREFER_PROVIDER',
            providerId: 'prov_iak',
            providerCode: 'IAK',
            fallbackProviderIds: ['prov_digiflazz'],
            customBonusScore: 15,
          },
        ],
        created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
        updated_at: new Date(Date.now() - 86400000 * 1).toISOString(),
      },

      // 4. Gaming Voucher routing to VIP Payment Aggregator
      {
        id: 'rule_game_voucher',
        name: 'Gaming Top-up Direct Aggregator',
        description: 'Prioritizes VIP Payment for all gaming vouchers and digital game topups',
        status: 'ACTIVE',
        priority: 4,
        environment: 'ALL',
        service_type: ProviderType.GAME,
        conditions: [
          {
            id: 'c_game_svc',
            field: RoutingConditionField.SERVICE_TYPE,
            operator: ConditionOperator.EQUALS,
            value: ProviderType.GAME,
          },
        ],
        actions: [
          {
            actionType: 'PREFER_PROVIDER',
            providerId: 'prov_vip',
            providerCode: 'VIP_PAYMENT',
            fallbackProviderIds: ['prov_digiflazz', 'prov_iak'],
            customBonusScore: 20,
          },
        ],
        created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
        updated_at: new Date(Date.now() - 86400000 * 1).toISOString(),
      },

      // 5. Global Default Smart Cost & Latency Strategy
      {
        id: 'rule_global_smart_score',
        name: 'Global Smart Multi-Factor Balance',
        description: 'Fallback rule applying normalized smart scoring for general requests',
        status: 'ACTIVE',
        priority: 99,
        environment: 'ALL',
        conditions: [],
        actions: [
          {
            actionType: 'APPLY_STRATEGY',
            strategy: RoutingStrategyType.SMART_SCORE,
          },
        ],
        created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
        updated_at: new Date(Date.now() - 86400000 * 1).toISOString(),
      },
    ];

    for (const rule of defaultRules) {
      this.rules.set(rule.id, rule);
    }

    this.initialized = true;
  }

  /**
   * Retrieves all rules sorted by priority (1 = highest precedence)
   */
  public static getAllRules(): RoutingRuleEntity[] {
    this.initialize();
    return Array.from(this.rules.values()).sort((a, b) => a.priority - b.priority);
  }

  /**
   * Retrieves rule by ID
   */
  public static getRuleById(id: string): RoutingRuleEntity | undefined {
    this.initialize();
    return this.rules.get(id);
  }

  /**
   * Creates a new Routing Rule with validation and audit log
   */
  public static createRule(
    rule: Omit<RoutingRuleEntity, 'id' | 'created_at' | 'updated_at'>,
    adminEmail = 'system@gateway.local'
  ): RoutingRuleEntity {
    this.initialize();
    const id = `rule_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const newRule: RoutingRuleEntity = {
      ...rule,
      id,
      created_at: now,
      updated_at: now,
    };

    this.rules.set(id, newRule);

    auditService.recordEvent({
      action: 'ROUTING_RULE_CREATED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'ROUTING_RULE',
      resourceId: id,
      metadata: {
        name: newRule.name,
        priority: newRule.priority,
        actions: newRule.actions,
      },
    });

    return newRule;
  }

  /**
   * Updates an existing Routing Rule
   */
  public static updateRule(
    id: string,
    updates: Partial<Omit<RoutingRuleEntity, 'id' | 'created_at'>>,
    adminEmail = 'system@gateway.local'
  ): RoutingRuleEntity {
    this.initialize();
    const existing = this.rules.get(id);
    if (!existing) {
      throw new Error(`Routing rule ${id} not found`);
    }

    const updated: RoutingRuleEntity = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    this.rules.set(id, updated);

    auditService.recordEvent({
      action: 'ROUTING_RULE_UPDATED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'ROUTING_RULE',
      resourceId: id,
      metadata: { updates },
    });

    return updated;
  }

  /**
   * Toggles rule active/inactive status
   */
  public static toggleRuleStatus(id: string, adminEmail = 'system@gateway.local'): RoutingRuleEntity {
    this.initialize();
    const rule = this.rules.get(id);
    if (!rule) {
      throw new Error(`Routing rule ${id} not found`);
    }

    const newStatus = rule.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    rule.status = newStatus;
    rule.updated_at = new Date().toISOString();

    auditService.recordEvent({
      action: newStatus === 'ACTIVE' ? 'ROUTING_RULE_ENABLED' : 'ROUTING_RULE_DISABLED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'ROUTING_RULE',
      resourceId: id,
      metadata: { newStatus },
    });

    return rule;
  }

  /**
   * Deletes a routing rule
   */
  public static deleteRule(id: string, adminEmail = 'system@gateway.local'): boolean {
    this.initialize();
    const existing = this.rules.get(id);
    if (!existing) return false;

    this.rules.delete(id);

    auditService.recordEvent({
      action: 'ROUTING_RULE_DELETED',
      actorEmail: adminEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'ROUTING_RULE',
      resourceId: id,
      metadata: { deletedRuleName: existing.name },
    });

    return true;
  }

  /**
   * Evaluates all active routing rules for a given request
   * Returns matching rules ordered by precedence
   */
  public static evaluateRules(request: RoutingRequest): {
    matchedRules: RoutingRuleEntity[];
    primaryRule?: RoutingRuleEntity;
    appliedActions: RoutingRuleAction[];
  } {
    this.initialize();
    const activeRules = this.getAllRules().filter((r) => r.status === 'ACTIVE');
    const matchedRules: RoutingRuleEntity[] = [];

    for (const rule of activeRules) {
      // Check environment match
      if (
        rule.environment !== 'ALL' &&
        request.environment &&
        rule.environment !== request.environment
      ) {
        continue;
      }

      // Check service type shorthand match if specified on rule header
      if (
        rule.service_type &&
        rule.service_type !== 'ALL' &&
        request.serviceType &&
        rule.service_type !== request.serviceType
      ) {
        continue;
      }

      // Check payment method shorthand match if specified on rule header
      if (
        rule.payment_method &&
        rule.payment_method !== 'ALL' &&
        request.paymentMethod &&
        rule.payment_method !== request.paymentMethod
      ) {
        continue;
      }

      // Check merchant ID shorthand match if specified on rule header
      if (rule.merchant_id && request.merchantId && rule.merchant_id !== request.merchantId) {
        continue;
      }

      // Evaluate granular condition blocks (ALL conditions in a rule must match: AND logic)
      const conditionsMatch = this.evaluateConditionSet(rule.conditions, request);
      if (conditionsMatch) {
        matchedRules.push(rule);
      }
    }

    // Collect all applied actions from highest priority rule
    const primaryRule = matchedRules.length > 0 ? matchedRules[0] : undefined;
    const appliedActions: RoutingRuleAction[] = primaryRule ? primaryRule.actions : [];

    return {
      matchedRules,
      primaryRule,
      appliedActions,
    };
  }

  /**
   * Helper to evaluate a set of conditions against a request (AND logic)
   */
  private static evaluateConditionSet(
    conditions: RoutingRuleCondition[],
    request: RoutingRequest
  ): boolean {
    if (!conditions || conditions.length === 0) return true;

    for (const cond of conditions) {
      const isMatch = this.evaluateSingleCondition(cond, request);
      if (!isMatch) return false;
    }

    return true;
  }

  /**
   * Evaluates a single condition operator against request fields
   */
  public static evaluateSingleCondition(
    condition: RoutingRuleCondition,
    request: RoutingRequest
  ): boolean {
    const requestValue = this.extractFieldValue(condition.field, request);
    const targetValue = condition.value;

    switch (condition.operator) {
      case ConditionOperator.EQUALS:
        return String(requestValue).toUpperCase() === String(targetValue).toUpperCase();

      case ConditionOperator.NOT_EQUALS:
        return String(requestValue).toUpperCase() !== String(targetValue).toUpperCase();

      case ConditionOperator.CONTAINS:
        return String(requestValue).toLowerCase().includes(String(targetValue).toLowerCase());

      case ConditionOperator.GREATER_THAN:
        return Number(requestValue) > Number(targetValue);

      case ConditionOperator.LESS_THAN:
        return Number(requestValue) < Number(targetValue);

      case ConditionOperator.BETWEEN:
        return (
          Number(requestValue) >= Number(targetValue) &&
          Number(requestValue) <= Number(condition.secondValue ?? targetValue)
        );

      case ConditionOperator.IN:
        if (Array.isArray(targetValue)) {
          return targetValue.map((v) => String(v).toUpperCase()).includes(String(requestValue).toUpperCase());
        }
        return String(targetValue).toUpperCase().split(',').map((s) => s.trim()).includes(String(requestValue).toUpperCase());

      case ConditionOperator.NOT_IN:
        if (Array.isArray(targetValue)) {
          return !targetValue.map((v) => String(v).toUpperCase()).includes(String(requestValue).toUpperCase());
        }
        return !String(targetValue).toUpperCase().split(',').map((s) => s.trim()).includes(String(requestValue).toUpperCase());

      default:
        return false;
    }
  }

  /**
   * Extracts the relevant request value for a condition field
   */
  private static extractFieldValue(field: RoutingConditionField, req: RoutingRequest): any {
    switch (field) {
      case RoutingConditionField.PAYMENT_METHOD:
        return req.paymentMethod || '';
      case RoutingConditionField.SERVICE_TYPE:
        return req.serviceType || '';
      case RoutingConditionField.PRODUCT_ID:
        return req.productId || '';
      case RoutingConditionField.MERCHANT_ID:
        return req.merchantId || '';
      case RoutingConditionField.AMOUNT:
        return req.amount || 0;
      case RoutingConditionField.CURRENCY:
        return req.currency || 'IDR';
      case RoutingConditionField.ENVIRONMENT:
        return req.environment || Environment.SANDBOX;
      case RoutingConditionField.CUSTOMER_SEGMENT:
        return req.customerSegment || 'REGULAR';
      case RoutingConditionField.REGION:
        return req.region || 'ID-JK';
      case RoutingConditionField.TIME: {
        const now = new Date();
        return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      }
      case RoutingConditionField.DAY_OF_WEEK: {
        const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
        return days[new Date().getDay()];
      }
      default:
        return '';
    }
  }
}
