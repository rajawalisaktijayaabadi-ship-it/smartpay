import {
  RoutingAttemptEntity,
  RoutingDecisionEntity,
  RoutingOverrideEntity,
  RoutingRequest,
  RoutingRuleEntity,
  SmartScoreWeightConfig,
} from '../types/payment-routing';
import { PaymentProviderEntity } from '../types/provider-gateway';
import { ProviderRegistry } from './provider-gateway/provider-registry.service';
import { RoutingRuleEngine } from './payment-routing/routing-rule.engine';
import { PaymentRoutingOverrideService } from './payment-routing/payment-routing-override.service';
import { ProviderScoringEngine } from './payment-routing/provider-scoring.engine';
import { FailoverEngine } from './payment-routing/failover.engine';
import { PaymentRoutingEngine } from './payment-routing/payment-routing.engine';
import {
  PaymentRoutingSimulatorService,
  RoutingSimulationResult,
} from './payment-routing/payment-routing-simulator.service';
import {
  PaymentRoutingTestSuiteService,
  TestSuiteSummary,
} from './payment-routing/payment-routing-test-suite.service';

/**
 * Payment Routing API Service
 * Central REST / CMS facade integrating all routing, scoring, failover, and rule management capabilities.
 */
export class PaymentRoutingApiService {
  /**
   * Initializes all child engines
   */
  public static initialize(): void {
    ProviderRegistry.initialize();
    RoutingRuleEngine.initialize();
    PaymentRoutingOverrideService.initialize();
    PaymentRoutingEngine.initialize();
  }

  // -------------------------------------------------------------
  // Provider Registry & Health Inquiries
  // -------------------------------------------------------------

  public static getProviders(): PaymentProviderEntity[] {
    this.initialize();
    return ProviderRegistry.getAllProviders();
  }

  // -------------------------------------------------------------
  // Routing Rules Management (CRUD)
  // -------------------------------------------------------------

  public static getRules(): RoutingRuleEntity[] {
    this.initialize();
    return RoutingRuleEngine.getAllRules();
  }

  public static createRule(
    rule: Omit<RoutingRuleEntity, 'id' | 'created_at' | 'updated_at'>,
    adminEmail?: string
  ): RoutingRuleEntity {
    this.initialize();
    return RoutingRuleEngine.createRule(rule, adminEmail);
  }

  public static updateRule(
    id: string,
    updates: Partial<Omit<RoutingRuleEntity, 'id' | 'created_at'>>,
    adminEmail?: string
  ): RoutingRuleEntity {
    this.initialize();
    return RoutingRuleEngine.updateRule(id, updates, adminEmail);
  }

  public static toggleRule(id: string, adminEmail?: string): RoutingRuleEntity {
    this.initialize();
    return RoutingRuleEngine.toggleRuleStatus(id, adminEmail);
  }

  public static deleteRule(id: string, adminEmail?: string): boolean {
    this.initialize();
    return RoutingRuleEngine.deleteRule(id, adminEmail);
  }

  // -------------------------------------------------------------
  // Manual Overrides Management
  // -------------------------------------------------------------

  public static getOverrides(): RoutingOverrideEntity[] {
    this.initialize();
    return PaymentRoutingOverrideService.getAllOverrides();
  }

  public static createOverride(
    override: Omit<RoutingOverrideEntity, 'id' | 'created_at' | 'updated_at' | 'status'>,
    adminEmail?: string
  ): RoutingOverrideEntity {
    this.initialize();
    return PaymentRoutingOverrideService.createOverride(override, adminEmail);
  }

  public static revokeOverride(id: string, adminEmail?: string): RoutingOverrideEntity {
    this.initialize();
    return PaymentRoutingOverrideService.revokeOverride(id, adminEmail);
  }

  public static emergencyDisable(
    providerId: string,
    reason: string,
    durationHours?: number,
    adminEmail?: string
  ): RoutingOverrideEntity {
    this.initialize();
    return PaymentRoutingOverrideService.emergencyDisableProvider(
      providerId,
      reason,
      durationHours,
      adminEmail
    );
  }

  // -------------------------------------------------------------
  // Scoring Weights Configuration
  // -------------------------------------------------------------

  public static getScoreWeights(): SmartScoreWeightConfig {
    return ProviderScoringEngine.getWeights();
  }

  public static updateScoreWeights(weights: Partial<SmartScoreWeightConfig>): SmartScoreWeightConfig {
    return ProviderScoringEngine.updateWeights(weights);
  }

  // -------------------------------------------------------------
  // Decisions & Failover History
  // -------------------------------------------------------------

  public static getDecisions(): RoutingDecisionEntity[] {
    this.initialize();
    return PaymentRoutingEngine.getAllDecisions();
  }

  public static getDecisionByTxId(txId: string): RoutingDecisionEntity | undefined {
    this.initialize();
    return PaymentRoutingEngine.getDecisionByTxId(txId);
  }

  public static getAttemptsByTxId(txId: string): RoutingAttemptEntity[] {
    this.initialize();
    return FailoverEngine.getAttemptsByTransactionId(txId);
  }

  public static getAllAttempts(): RoutingAttemptEntity[] {
    this.initialize();
    return FailoverEngine.getAllAttempts();
  }

  public static getFailoverMetrics() {
    this.initialize();
    return FailoverEngine.getFailoverMetrics();
  }

  // -------------------------------------------------------------
  // Simulator & Test Suite
  // -------------------------------------------------------------

  public static simulateRouting(request: Partial<RoutingRequest>): RoutingSimulationResult {
    this.initialize();
    return PaymentRoutingSimulatorService.simulate(request);
  }

  public static async runTestSuite(): Promise<TestSuiteSummary> {
    this.initialize();
    return PaymentRoutingTestSuiteService.runAllTests();
  }

  // -------------------------------------------------------------
  // Live Payment Execution Pipeline
  // -------------------------------------------------------------

  public static async executePaymentWithFailover<T>(
    request: RoutingRequest,
    executionFn: (provider: PaymentProviderEntity, idempotencyKey: string) => Promise<T>
  ) {
    this.initialize();
    return PaymentRoutingEngine.executeWithFailover(request, executionFn);
  }
}
