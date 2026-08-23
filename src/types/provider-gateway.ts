import { BaseEntity } from './common';

export enum ProviderType {
  PAYMENT = 'PAYMENT',
  PPOB = 'PPOB',
  PULSA = 'PULSA',
  DATA = 'DATA',
  PLN = 'PLN',
  PDAM = 'PDAM',
  BPJS = 'BPJS',
  INTERNET = 'INTERNET',
  TV = 'TV',
  MULTIFINANCE = 'MULTIFINANCE',
  VOUCHER = 'VOUCHER',
  GAME = 'GAME',
  TICKET = 'TICKET',
  GENERAL = 'GENERAL',
}

export enum ProviderStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
  DEGRADED = 'DEGRADED',
  SUSPENDED = 'SUSPENDED',
}

export enum Environment {
  SANDBOX = 'SANDBOX',
  PRODUCTION = 'PRODUCTION',
}

export enum CredentialType {
  API_KEY = 'API_KEY',
  API_SECRET = 'API_SECRET',
  CLIENT_ID = 'CLIENT_ID',
  CLIENT_SECRET = 'CLIENT_SECRET',
  USERNAME = 'USERNAME',
  PASSWORD = 'PASSWORD',
  PRIVATE_KEY = 'PRIVATE_KEY',
  PUBLIC_KEY = 'PUBLIC_KEY',
  SIGNING_KEY = 'SIGNING_KEY',
  TOKEN = 'TOKEN',
  MERCHANT_ID = 'MERCHANT_ID',
}

export enum EndpointType {
  CREATE = 'CREATE',
  INQUIRY = 'INQUIRY',
  STATUS = 'STATUS',
  PAYMENT = 'PAYMENT',
  REFUND = 'REFUND',
  CANCEL = 'CANCEL',
  BALANCE = 'BALANCE',
  PRODUCT = 'PRODUCT',
  CALLBACK = 'CALLBACK',
  WEBHOOK = 'WEBHOOK',
  HEALTH = 'HEALTH',
}

export enum ProviderCapability {
  QRIS = 'QRIS',
  PAYMENT = 'PAYMENT',
  REFUND = 'REFUND',
  INQUIRY = 'INQUIRY',
  PLN = 'PLN',
  PULSA = 'PULSA',
  DATA = 'DATA',
  PDAM = 'PDAM',
  BPJS = 'BPJS',
  INTERNET = 'INTERNET',
  TV = 'TV',
  MULTIFINANCE = 'MULTIFINANCE',
  VOUCHER = 'VOUCHER',
  GAME = 'GAME',
  TICKET = 'TICKET',
  BALANCE_INQUIRY = 'BALANCE_INQUIRY',
  CANCEL = 'CANCEL',
  STATUS_CHECK = 'STATUS_CHECK',
  TOKENIZATION = 'TOKENIZATION',
  THREE_DS = 'THREE_DS',
  DIRECT_DEBIT = 'DIRECT_DEBIT',
}

export enum CircuitBreakerState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export enum HealthStatus {
  HEALTHY = 'HEALTHY',
  DEGRADED = 'DEGRADED',
  DOWN = 'DOWN',
  UNKNOWN = 'UNKNOWN',
}

export enum RoutingStrategy {
  PRIORITY = 'PRIORITY',
  ROUND_ROBIN = 'ROUND_ROBIN',
  WEIGHTED = 'WEIGHTED',
  LEAST_FAILURE = 'LEAST_FAILURE',
  LOWEST_LATENCY = 'LOWEST_LATENCY',
  LOWEST_COST = 'LOWEST_COST',
  HEALTH_BASED = 'HEALTH_BASED',
}

export enum NormalizedProviderStatus {
  UNKNOWN = 'UNKNOWN',
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  NOT_FOUND = 'NOT_FOUND',
}

export enum NormalizedErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
  RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  PROVIDER_ERROR = 'PROVIDER_ERROR',
  TEMPORARY_ERROR = 'TEMPORARY_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  INSUFFICIENT_BALANCE = 'INSUFFICIENT_BALANCE',
  DUPLICATE_TRANSACTION = 'DUPLICATE_TRANSACTION',
}

export interface RetryPolicyConfig {
  max_attempts: number;
  initial_delay_ms: number;
  max_delay_ms: number;
  backoff_strategy: 'FIXED' | 'LINEAR' | 'EXPONENTIAL';
  jitter: boolean;
}

export interface CircuitBreakerConfig {
  failure_threshold: number;
  success_threshold: number;
  open_duration_ms: number;
  half_open_max_requests: number;
  rolling_window_ms: number;
}

export interface ProviderMaintenanceConfig {
  is_in_maintenance: boolean;
  start_time?: string;
  end_time?: string;
  reason?: string;
}

export type ActivationStage = 'DRAFT' | 'TESTING' | 'READY' | 'APPROVAL' | 'ACTIVE';

export interface PaymentProviderEntity extends BaseEntity {
  provider_code: string;
  provider_name: string;
  provider_type: ProviderType;
  description: string;
  status: ProviderStatus;
  environment: Environment;
  base_url: string;
  api_version: string;
  priority: number;
  weight: number;
  timeout_ms: number;
  retry_policy: RetryPolicyConfig;
  circuit_breaker_policy: CircuitBreakerConfig;
  health_status: HealthStatus;
  last_health_check?: string;
  activation_stage: ActivationStage;
  maintenance_window?: ProviderMaintenanceConfig;
  metadata?: Record<string, unknown>;
  deleted_at?: string;
}

export interface ProviderCredentialEntity extends BaseEntity {
  provider_id: string;
  environment: Environment;
  credential_type: CredentialType;
  key_name: string;
  encrypted_value: string; // Server only
  masked_value: string; // e.g. "sk_live_************1234"
  status: 'ACTIVE' | 'ROTATED' | 'REVOKED';
  expires_at?: string;
  last_rotated_at?: string;
}

export interface ProviderEndpointEntity extends BaseEntity {
  provider_id: string;
  environment: Environment;
  name: string;
  endpoint_type: EndpointType;
  url: string;
  http_method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  timeout_ms: number;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface ProviderCapabilityEntity extends BaseEntity {
  provider_id: string;
  capability: ProviderCapability;
  is_enabled: boolean;
  notes?: string;
}

export interface ProviderLimitEntity extends BaseEntity {
  provider_id: string;
  min_amount: number;
  max_amount: number;
  daily_limit: number;
  monthly_limit: number;
  transaction_limit: number;
  rate_limit_per_minute: number;
  current_daily_usage: number;
  current_monthly_usage: number;
}

export interface ProviderHealthCheckEntity extends BaseEntity {
  provider_id: string;
  environment: Environment;
  status: HealthStatus;
  latency_ms: number;
  http_status?: number;
  error_code?: string;
  details?: string;
  checked_at: string;
}

export interface ProviderMetricEntity extends BaseEntity {
  provider_id: string;
  total_requests: number;
  successful_requests: number;
  failed_requests: number;
  timeout_requests: number;
  retried_requests: number;
  circuit_breaker_trips: number;
  average_latency_ms: number;
  last_calculated_at: string;
}

export interface ProviderBalanceEntity {
  provider_id: string;
  provider_code: string;
  environment: Environment;
  current_balance: number;
  currency: string;
  low_balance_threshold: number;
  critical_balance_threshold: number;
  balance_status: 'NORMAL' | 'LOW' | 'CRITICAL';
  last_updated: string;
}

export interface ProviderRequestContext {
  requestId: string;
  providerId: string;
  providerCode: string;
  environment: Environment;
  serviceType: ProviderType;
  operation: EndpointType | string;
  transactionId?: string;
  paymentId?: string;
  merchantId?: string;
  userId?: string;
  idempotencyKey?: string;
  timeoutMs?: number;
  metadata?: Record<string, unknown>;
}

export interface ProviderRequestLogEntity extends BaseEntity {
  request_id: string;
  provider_id: string;
  environment: Environment;
  operation: string;
  service_type: ProviderType;
  transaction_id?: string;
  payment_id?: string;
  http_method: string;
  endpoint_name: string;
  status: 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'CIRCUIT_OPEN' | 'RATE_LIMITED';
  http_status?: number;
  duration_ms: number;
  error_code?: string;
  redacted_request_payload?: string;
  redacted_response_payload?: string;
}

export interface NormalizedProviderResponse<T = unknown> {
  success: boolean;
  status: NormalizedProviderStatus;
  providerReference: string;
  code: string;
  message: string;
  data?: T;
  rawSafeMetadata?: Record<string, unknown>;
  executionTimeMs: number;
  requestId: string;
  retryAttempts: number;
}

export interface NormalizedProviderError {
  category: NormalizedErrorCode;
  code: string;
  message: string;
  httpStatus?: number;
  isRetryable: boolean;
  rawSafeDetails?: Record<string, unknown>;
}

export interface ProviderExecuteRequest {
  endpointType: EndpointType;
  payload?: Record<string, unknown>;
  headers?: Record<string, string>;
  params?: Record<string, string>;
  idempotencyKey?: string;
  isFinancialOperation?: boolean;
}

export interface ProviderHealthCheckResult {
  healthy: boolean;
  status: HealthStatus;
  latencyMs: number;
  httpStatus?: number;
  message?: string;
  checkedAt: string;
}

export interface ProviderRouteDecision {
  selectedProvider: PaymentProviderEntity;
  fallbackProviders: PaymentProviderEntity[];
  routingStrategyUsed: RoutingStrategy;
  routingReason: string;
  score: number;
}
