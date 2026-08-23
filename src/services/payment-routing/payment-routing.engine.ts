import {
  FailoverEvaluationResult,
  FinancialInquiryStatus,
  ProviderScoreBreakdown,
  RoutingAttemptEntity,
  RoutingDecisionEntity,
  RoutingExecutionResult,
  RoutingRequest,
  RoutingStrategyType,
} from '../../types/payment-routing';
import {
  NormalizedErrorCode,
  NormalizedProviderStatus,
  PaymentProviderEntity,
} from '../../types/provider-gateway';
import { ProviderRegistry } from '../provider-gateway/provider-registry.service';
import { PaymentEligibilityEngine } from './payment-eligibility.engine';
import { RoutingRuleEngine } from './routing-rule.engine';
import { PaymentRoutingOverrideService } from './payment-routing-override.service';
import { ProviderScoringEngine } from './provider-scoring.engine';
import { FailoverEngine } from './failover.engine';
import { auditService } from '../audit/audit.service';

/**
 * Payment Routing Engine
 * Primary gateway orchestrator that evaluates eligibility, rules, scoring, and
 * executes transactions with safe failover and financial inquiry verification.
 */
export class PaymentRoutingEngine {
  private static decisions: Map<string, RoutingDecisionEntity> = new Map();
  private static initialized = false;

  public static initialize(): void {
    if (this.initialized) return;
    RoutingRuleEngine.initialize();
    PaymentRoutingOverrideService.initialize();
    this.initialized = true;
  }

  /**
   * Evaluates all providers and returns ranked candidates with full score breakdowns
   */
  public static rankProviders(request: RoutingRequest): {
    ranked: ProviderScoreBreakdown[];
    selected: ProviderScoreBreakdown | undefined;
    fallbackList: ProviderScoreBreakdown[];
    ineligible: ProviderScoreBreakdown[];
    matchedRuleName?: string;
    decisionReason: string;
  } {
    this.initialize();

    // 1. Evaluate Active Overrides (Force, Exclude, Prefer)
    const overrideEvaluation = PaymentRoutingOverrideService.evaluateOverridesForRequest(request);

    // 2. Filter Eligible Providers
    const { eligible, ineligible } = PaymentEligibilityEngine.filterEligibleProviders(
      request,
      overrideEvaluation.excludedProviderIds
    );

    // 3. Evaluate Routing Rules
    const ruleEvaluation = RoutingRuleEngine.evaluateRules(request);
    let rulePreferredProviderId: string | undefined;
    let ruleBonus = 0;
    let ruleStrategy: RoutingStrategyType | undefined;

    for (const action of ruleEvaluation.appliedActions) {
      if (action.actionType === 'PREFER_PROVIDER') {
        rulePreferredProviderId = action.providerId;
        ruleBonus = action.customBonusScore || 20;
      } else if (action.actionType === 'FORCE_PROVIDER') {
        rulePreferredProviderId = action.providerId;
      } else if (action.actionType === 'APPLY_STRATEGY') {
        ruleStrategy = action.strategy;
      }
    }

    // 4. Score all Eligible Providers
    const scoredEligible: ProviderScoreBreakdown[] = eligible.map((provider) => {
      const isForced = overrideEvaluation.forcedProviderId === provider.id;
      const isRulePreferred = rulePreferredProviderId === provider.id;
      const overrideBonus = overrideEvaluation.preferredProviderBonus.get(provider.id) || 0;

      return ProviderScoringEngine.scoreProvider(provider, request, {
        isForced,
        ruleBonus: isRulePreferred ? ruleBonus : 0,
        overrideBonus,
        customStrategy: ruleStrategy || request.strategy,
      });
    });

    // 5. Rank Eligible Providers by Total Score (Descending)
    scoredEligible.sort((a, b) => b.totalScore - a.totalScore);
    scoredEligible.forEach((p, idx) => {
      p.rank = idx + 1;
    });

    // 6. Map Ineligible Providers into ProviderScoreBreakdown structures for transparency
    const ineligibleBreakdowns: ProviderScoreBreakdown[] = ineligible.map((inelig) => {
      return {
        providerId: inelig.provider.id,
        providerCode: inelig.provider.provider_code,
        providerName: inelig.provider.provider_name,
        totalScore: 0,
        rank: 999,
        isEligible: false,
        rejectionReasons: inelig.rejectionReasons,
        breakdown: {
          priorityScore: 0,
          successScore: 0,
          responseScore: 0,
          costScore: 0,
          availabilityScore: 0,
          healthScore: 0,
          ruleBonusScore: 0,
        },
        rawMetrics: {
          latencyMs: 0,
          p95LatencyMs: 0,
          successRate: 0,
          costIdr: 0,
          healthStatus: inelig.provider.health_status,
          productStatus: inelig.provider.status as any,
          circuitState: 'UNKNOWN',
        },
        reasons: inelig.rejectionReasons,
      };
    });

    const selected = scoredEligible[0];
    const fallbackList = scoredEligible.slice(1);

    // Formulate Clear Decision Reason
    let decisionReason = '';
    if (!selected) {
      decisionReason = 'No eligible providers available for this request criteria.';
    } else if (overrideEvaluation.forcedProviderId === selected.providerId) {
      decisionReason = `Provider ${selected.providerCode} forcefully selected due to active Admin Manual Override.`;
    } else if (ruleEvaluation.primaryRule && rulePreferredProviderId === selected.providerId) {
      decisionReason = `Selected ${selected.providerCode} matching Priority Rule #${ruleEvaluation.primaryRule.priority} ('${ruleEvaluation.primaryRule.name}') with highest composite score (${selected.totalScore}).`;
    } else {
      decisionReason = `Provider ${selected.providerCode} ranked #1 with composite Smart Score of ${selected.totalScore} (P95 Latency: ${selected.rawMetrics.p95LatencyMs}ms, Success Rate: ${(selected.rawMetrics.successRate * 100).toFixed(1)}%).`;
    }

    return {
      ranked: scoredEligible,
      selected,
      fallbackList,
      ineligible: ineligibleBreakdowns,
      matchedRuleName: ruleEvaluation.primaryRule?.name,
      decisionReason,
    };
  }

  /**
   * Selects the single best provider for a request and creates a Routing Decision record
   */
  public static selectProvider(request: RoutingRequest): {
    decision: RoutingDecisionEntity;
    selectedProvider: PaymentProviderEntity;
  } {
    const ranking = this.rankProviders(request);

    if (!ranking.selected) {
      throw new Error(`Routing failed: No eligible providers available for ${request.serviceType}`);
    }

    const provEntity = ProviderRegistry.getProviderById(ranking.selected.providerId);
    if (!provEntity) {
      throw new Error(`Provider entity not found for ID ${ranking.selected.providerId}`);
    }

    const decisionId = `dec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const decision: RoutingDecisionEntity = {
      id: decisionId,
      transaction_id: request.transactionId,
      selected_provider_id: ranking.selected.providerId,
      selected_provider_code: ranking.selected.providerCode,
      candidate_providers: ranking.ranked.map((r) => r.providerId),
      fallback_providers: ranking.fallbackList.map((r) => r.providerId),
      routing_rule_name: ranking.matchedRuleName,
      routing_strategy: request.strategy || RoutingStrategyType.SMART_SCORE,
      score: ranking.selected.totalScore,
      decision_reason: ranking.decisionReason,
      score_breakdowns: [...ranking.ranked, ...ranking.ineligible],
      is_failover: false,
      failover_attempts: 1,
      execution_status: 'PENDING',
      created_at: now,
      updated_at: now,
    };

    this.decisions.set(decisionId, decision);

    return { decision, selectedProvider: provEntity };
  }

  /**
   * Evaluates a single specific provider for the given request
   */
  public static evaluateProvider(
    request: RoutingRequest,
    providerId: string
  ): ProviderScoreBreakdown | undefined {
    const ranking = this.rankProviders(request);
    return (
      ranking.ranked.find((p) => p.providerId === providerId) ||
      ranking.ineligible.find((p) => p.providerId === providerId)
    );
  }

  /**
   * Checks if an attempt can fail over to the next candidate provider
   */
  public static async canFailover(
    decision: RoutingDecisionEntity,
    attempt: RoutingAttemptEntity,
    totalAttempts: number,
    isFinancial = true
  ): Promise<FailoverEvaluationResult> {
    return FailoverEngine.evaluateFailover(decision, attempt, totalAttempts, isFinancial);
  }

  /**
   * Returns fallback provider IDs for a decision
   */
  public static getFallbackProviders(decision: RoutingDecisionEntity): string[] {
    return decision.fallback_providers;
  }

  /**
   * Executes a transaction with full end-to-end failover resilience and financial verification.
   */
  public static async executeWithFailover<T = any>(
    request: RoutingRequest,
    executeFn: (provider: PaymentProviderEntity, idempotencyKey: string) => Promise<T>
  ): Promise<RoutingExecutionResult<T>> {
    const startTime = Date.now();
    const { decision, selectedProvider } = this.selectProvider(request);
    const attempts: RoutingAttemptEntity[] = [];

    let currentProvider: PaymentProviderEntity | undefined = selectedProvider;
    let attemptNumber = 1;
    let finalResult: T | undefined;
    let finalStatus = NormalizedProviderStatus.PROCESSING;
    let executionSuccess = false;
    let lastError: any = null;

    while (currentProvider) {
      const attemptStart = Date.now();
      const idempotencyKey = FailoverEngine.generateIdempotencyKey(
        request.transactionId,
        attemptNumber,
        currentProvider.id,
        request.customIdempotencyKey
      );

      const attemptRecord: RoutingAttemptEntity = {
        id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        decision_id: decision.id,
        transaction_id: request.transactionId,
        provider_id: currentProvider.id,
        provider_code: currentProvider.provider_code,
        attempt_number: attemptNumber,
        status: 'PENDING',
        is_financial: request.isFinancialOperation ?? true,
        status_inquiry_performed: false,
        started_at: new Date(attemptStart).toISOString(),
        duration_ms: 0,
        idempotency_key: idempotencyKey,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      try {
        // Execute the operation through the provider
        const result = await executeFn(currentProvider, idempotencyKey);
        attemptRecord.status = 'SUCCESS';
        attemptRecord.completed_at = new Date().toISOString();
        attemptRecord.duration_ms = Date.now() - attemptStart;
        attemptRecord.provider_reference = (result as any)?.referenceId || (result as any)?.provider_tx_id;
        attempts.push(attemptRecord);
        FailoverEngine.recordAttempt(attemptRecord);

        finalResult = result;
        finalStatus = NormalizedProviderStatus.SUCCESS;
        executionSuccess = true;
        break; // Success! Done.
      } catch (err: any) {
        attemptRecord.status = err.name === 'TimeoutError' || err.message?.includes('timeout') ? 'TIMEOUT' : 'FAILED';
        attemptRecord.failure_code = err.code || NormalizedErrorCode.PROVIDER_ERROR;
        attemptRecord.failure_message = err.message || 'Provider execution failed';
        attemptRecord.failure_category = FailoverEngine.classifyFailure(attemptRecord.failure_code);
        attemptRecord.completed_at = new Date().toISOString();
        attemptRecord.duration_ms = Date.now() - attemptStart;
        lastError = err;

        attempts.push(attemptRecord);
        FailoverEngine.recordAttempt(attemptRecord);

        // Evaluate Safe Failover
        const failoverEval = await FailoverEngine.evaluateFailover(
          decision,
          attemptRecord,
          attemptNumber,
          request.isFinancialOperation ?? true
        );

        if (failoverEval.canFailover && failoverEval.nextProviderId) {
          // Log failover transition
          auditService.recordEvent({
            action: 'FAILOVER_EXECUTED',
            actorEmail: 'payment-routing-engine@gateway.local',
            ipAddress: '127.0.0.1',
            resourceType: 'PAYMENT_ROUTING',
            resourceId: request.transactionId,
            metadata: {
              failedProvider: currentProvider.provider_code,
              nextProvider: failoverEval.nextProviderId,
              attemptNumber,
              reason: failoverEval.reason,
            },
          });

          decision.is_failover = true;
          decision.failover_attempts = attemptNumber + 1;
          attemptNumber++;
          currentProvider = ProviderRegistry.getProvider(failoverEval.nextProviderId);
        } else {
          // Failover not permitted or blocked for financial safety (e.g. inquiry was SUCCESS/PROCESSING)
          auditService.recordEvent({
            action: 'FAILOVER_BLOCKED',
            actorEmail: 'payment-routing-engine@gateway.local',
            ipAddress: '127.0.0.1',
            resourceType: 'PAYMENT_ROUTING',
            resourceId: request.transactionId,
            metadata: {
              provider: currentProvider.provider_code,
              reason: failoverEval.reason,
              inquiryStatus: failoverEval.inquiryStatus,
            },
          });

          if (failoverEval.inquiryStatus === FinancialInquiryStatus.SUCCESS) {
            finalStatus = NormalizedProviderStatus.SUCCESS;
            executionSuccess = true;
          } else if (failoverEval.inquiryStatus === FinancialInquiryStatus.PROCESSING) {
            finalStatus = NormalizedProviderStatus.PROCESSING;
          } else {
            finalStatus = NormalizedProviderStatus.FAILED;
          }

          break; // Stop failover chain
        }
      }
    }

    decision.execution_status = executionSuccess ? 'SUCCESS' : finalStatus === NormalizedProviderStatus.PROCESSING ? 'UNKNOWN' : 'FAILED';
    decision.updated_at = new Date().toISOString();

    return {
      success: executionSuccess,
      status: finalStatus,
      transactionId: request.transactionId,
      finalProviderId: currentProvider?.id || selectedProvider.id,
      finalProviderCode: currentProvider?.provider_code || selectedProvider.provider_code,
      totalAttempts: attempts.length,
      attempts,
      decision,
      data: finalResult,
      error: executionSuccess
        ? undefined
        : {
            code: lastError?.code || 'EXECUTION_FAILED',
            message: lastError?.message || 'Transaction failed across failover chain',
            category: NormalizedErrorCode.PROVIDER_ERROR,
          },
      durationMs: Date.now() - startTime,
    };
  }

  /**
   * Retrieves decision record by transaction ID
   */
  public static getDecisionByTransactionId(txId: string): RoutingDecisionEntity | undefined {
    return Array.from(this.decisions.values()).find((d) => d.transaction_id === txId);
  }

  public static getDecisionByTxId(txId: string): RoutingDecisionEntity | undefined {
    return this.getDecisionByTransactionId(txId);
  }

  /**
   * Retrieves all logged decisions
   */
  public static getAllDecisions(): RoutingDecisionEntity[] {
    return Array.from(this.decisions.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }
}
