import { BaseEntity } from './common';
import {
  Environment,
  HealthStatus,
  NormalizedErrorCode,
  NormalizedProviderStatus,
  ProviderCapability,
  ProviderStatus,
  ProviderType,
} from './provider-gateway';
export {
  Environment,
  HealthStatus,
  NormalizedErrorCode,
  NormalizedProviderStatus,
  ProviderCapability,
  ProviderStatus,
  ProviderType,
};
import { PaymentMethodCode } from './payment-method';

/**
 * Supported Operators for Routing Rule Conditions
 */
export enum ConditionOperator {
  EQUALS = 'EQUALS',
  NOT_EQUALS = 'NOT_EQUALS',
  CONTAINS = 'CONTAINS',
  GREATER_THAN = 'GREATER_THAN',
  LESS_THAN = 'LESS_THAN',
  BETWEEN = 'BETWEEN',
  IN = 'IN',
  NOT_IN = 'NOT_IN',
}

/**
 * Fields that can be evaluated in Routing Rules
 */
export enum RoutingConditionField {
  PAYMENT_METHOD = 'PAYMENT_METHOD',
  SERVICE_TYPE = 'SERVICE_TYPE',
  PRODUCT_ID = 'PRODUCT_ID',
  MERCHANT_ID = 'MERCHANT_ID',
  AMOUNT = 'AMOUNT',
  CURRENCY = 'CURRENCY',
  ENVIRONMENT = 'ENVIRONMENT',
  TIME = 'TIME',
  DAY_OF_WEEK = 'DAY_OF_WEEK',
  REGION = 'REGION',
  CUSTOMER_SEGMENT = 'CUSTOMER_SEGMENT',
}

/**
 * Condition definition for a Routing Rule
 */
export interface RoutingRuleCondition {
  id: string;
  field: RoutingConditionField;
  operator: ConditionOperator;
  value: string | number | string[];
  secondValue?: string | number; // For BETWEEN operator
}

/**
 * Action triggered when Routing Rule conditions match
 */
export interface RoutingRuleAction {
  actionType: 'FORCE_PROVIDER' | 'PREFER_PROVIDER' | 'EXCLUDE_PROVIDER' | 'FALLBACK_ORDER' | 'APPLY_STRATEGY';
  providerId?: string;
  providerCode?: string;
  fallbackProviderIds?: string[];
  strategy?: RoutingStrategyType;
  customBonusScore?: number;
}

/**
 * Routing Rule Entity
 */
export interface RoutingRuleEntity extends BaseEntity {
  name: string;
  description: string;
  status: 'ACTIVE' | 'INACTIVE';
  priority: number; // 1 = highest priority (specific rules beat global rules)
  environment: Environment | 'ALL';
  service_type?: ProviderType | 'ALL';
  payment_method?: PaymentMethodCode | string | 'ALL';
  product_id?: string;
  merchant_id?: string;
  conditions: RoutingRuleCondition[];
  actions: RoutingRuleAction[];
}

/**
 * Manual Override Modes
 */
export enum OverrideMode {
  FORCE_PROVIDER = 'FORCE_PROVIDER',
  EXCLUDE_PROVIDER = 'EXCLUDE_PROVIDER',
  PREFER_PROVIDER = 'PREFER_PROVIDER',
}

/**
 * Manual Override Entity
 */
export interface RoutingOverrideEntity extends BaseEntity {
  provider_id: string;
  provider_code: string;
  service_type?: ProviderType | 'ALL';
  payment_method?: PaymentMethodCode | string | 'ALL';
  product_id?: string;
  merchant_id?: string;
  environment: Environment | 'ALL';
  mode: OverrideMode;
  start_at: string;
  end_at: string;
  reason: string;
  created_by: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
}

/**
 * Product Availability Status (Crucial for PPOB & Digital Services)
 */
export enum ProductAvailabilityStatus {
  AVAILABLE = 'AVAILABLE',
  TEMPORARILY_UNAVAILABLE = 'TEMPORARILY_UNAVAILABLE',
  NOT_SUPPORTED = 'NOT_SUPPORTED',
  MAINTENANCE = 'MAINTENANCE',
}

/**
 * Product-to-Provider mapping with availability
 */
export interface ProviderProductMapping {
  productId: string;
  productName: string;
  providerId: string;
  providerCode: string;
  status: ProductAvailabilityStatus;
  baseCost: number;
  lastChecked: string;
}

/**
 * Routing Strategy Types
 */
export enum RoutingStrategyType {
  SMART_SCORE = 'SMART_SCORE',
  PRIORITY = 'PRIORITY',
  WEIGHTED = 'WEIGHTED',
  HEALTH_BASED = 'HEALTH_BASED',
  LOWEST_LATENCY = 'LOWEST_LATENCY',
  HIGHEST_SUCCESS_RATE = 'HIGHEST_SUCCESS_RATE',
  LOWEST_COST = 'LOWEST_COST',
}

/**
 * Configurable weights for Multi-Factor Smart Scoring (0-100 sum up to 100%)
 */
export interface SmartScoreWeightConfig {
  success_rate_weight: number; // default: 30
  availability_weight: number; // default: 20
  response_time_weight: number; // default: 15
  health_weight: number; // default: 15
  priority_weight: number; // default: 10
  cost_weight: number; // default: 10
}

/**
 * Breakdown of scoring calculation per provider candidate
 */
export interface ProviderScoreBreakdown {
  providerId: string;
  providerCode: string;
  providerName: string;
  totalScore: number; // 0 - 100
  rank: number;
  isEligible: boolean;
  rejectionReasons: string[];
  breakdown: {
    priorityScore: number;
    successScore: number;
    responseScore: number;
    costScore: number;
    availabilityScore: number;
    healthScore: number;
    ruleBonusScore: number;
  };
  rawMetrics: {
    latencyMs: number;
    p95LatencyMs: number;
    successRate: number; // 0.0 - 1.0
    costIdr: number;
    healthStatus: HealthStatus;
    productStatus: ProductAvailabilityStatus;
    circuitState: string;
  };
  reasons: string[];
}

/**
 * Request payload fed into Routing Engine
 */
export interface RoutingRequest {
  transactionId: string;
  paymentMethod?: PaymentMethodCode | string;
  serviceType: ProviderType;
  productId?: string;
  productName?: string;
  requiredCapability?: ProviderCapability;
  amount: number;
  currency?: string;
  merchantId?: string;
  customerId?: string;
  customerSegment?: 'REGULAR' | 'VIP' | 'ENTERPRISE';
  region?: string;
  environment?: Environment;
  strategy?: RoutingStrategyType;
  isFinancialOperation?: boolean;
  customIdempotencyKey?: string;
}

/**
 * Decision logged for auditing and tracing
 */
export interface RoutingDecisionEntity extends BaseEntity {
  transaction_id: string;
  selected_provider_id: string;
  selected_provider_code: string;
  candidate_providers: string[];
  fallback_providers: string[];
  routing_rule_id?: string;
  routing_rule_name?: string;
  routing_strategy: RoutingStrategyType;
  score: number;
  decision_reason: string;
  score_breakdowns: ProviderScoreBreakdown[];
  is_failover: boolean;
  failover_attempts: number;
  execution_status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'UNKNOWN';
}

/**
 * Failure Classification
 */
export enum FailureCategory {
  RETRYABLE = 'RETRYABLE',
  NON_RETRYABLE = 'NON_RETRYABLE',
  UNKNOWN = 'UNKNOWN',
  PROCESSING_UNKNOWN = 'PROCESSING_UNKNOWN',
}

/**
 * Result of status inquiry before blind failover
 */
export enum FinancialInquiryStatus {
  SUCCESS = 'SUCCESS',
  PROCESSING = 'PROCESSING',
  NOT_FOUND = 'NOT_FOUND',
  FAILED = 'FAILED',
}

/**
 * Attempt record for each provider dispatch in the failover chain
 */
export interface RoutingAttemptEntity extends BaseEntity {
  decision_id: string;
  transaction_id: string;
  provider_id: string;
  provider_code: string;
  attempt_number: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'UNKNOWN';
  failure_code?: string;
  failure_category?: FailureCategory;
  failure_message?: string;
  is_financial: boolean;
  status_inquiry_performed: boolean;
  status_inquiry_result?: FinancialInquiryStatus;
  started_at: string;
  completed_at?: string;
  duration_ms: number;
  provider_reference?: string;
  idempotency_key: string;
}

/**
 * Failover Evaluation Result
 */
export interface FailoverEvaluationResult {
  canFailover: boolean;
  reason: string;
  failureCategory: FailureCategory;
  inquiryStatus?: FinancialInquiryStatus;
  nextProviderId?: string;
  nextProviderCode?: string;
}

/**
 * Result of full routing and execution with failover
 */
export interface RoutingExecutionResult<T = unknown> {
  success: boolean;
  status: NormalizedProviderStatus;
  transactionId: string;
  finalProviderId: string;
  finalProviderCode: string;
  totalAttempts: number;
  attempts: RoutingAttemptEntity[];
  decision: RoutingDecisionEntity;
  data?: T;
  error?: {
    code: string;
    message: string;
    category: NormalizedErrorCode;
  };
  durationMs: number;
}
