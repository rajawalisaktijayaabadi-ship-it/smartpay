import { BaseEntity, PaginationParams } from './common';

/**
 * Standard Payment Intent Lifecycle Status
 * Strict Finite State Machine
 */
export enum PaymentIntentStatus {
  REQUIRES_PAYMENT = 'REQUIRES_PAYMENT',
  REQUIRES_ACTION = 'REQUIRES_ACTION',
  PROCESSING = 'PROCESSING',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
}

/**
 * Payment Order Status
 */
export enum PaymentOrderStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
}

/**
 * Payment Attempt Lifecycle Status
 */
export enum PaymentAttemptStatus {
  INITIATED = 'INITIATED',
  PROCESSING = 'PROCESSING',
  AUTHORIZED = 'AUTHORIZED',
  CAPTURED = 'CAPTURED',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

/**
 * Supported Core Payment Method Categories
 */
export enum PaymentMethodCategory {
  QRIS = 'QRIS',
  VIRTUAL_ACCOUNT = 'VIRTUAL_ACCOUNT',
  BANK_TRANSFER = 'BANK_TRANSFER',
  EWALLET = 'EWALLET',
  PAYMENT_LINK = 'PAYMENT_LINK',
  CARD = 'CARD',
  RETAIL = 'RETAIL',
  DIRECT_DEBIT = 'DIRECT_DEBIT',
  PAYLATER = 'PAYLATER',
}

/**
 * Payment Provider Environment
 */
export enum PaymentProviderEnvironment {
  SANDBOX = 'SANDBOX',
  PRODUCTION = 'PRODUCTION',
}

/**
 * Provider Health & Telemetry Status
 */
export enum ProviderHealthStatus {
  HEALTHY = 'HEALTHY',
  DEGRADED = 'DEGRADED',
  DOWN = 'DOWN',
  MAINTENANCE = 'MAINTENANCE',
}

/**
 * Refund Status
 */
export enum RefundStatus {
  REQUESTED = 'REQUESTED',
  PROCESSING = 'PROCESSING',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

/**
 * Reconciliation Match Status Classification
 */
export enum ReconciliationMatchStatus {
  MATCHED = 'MATCHED',
  AMOUNT_MISMATCH = 'AMOUNT_MISMATCH',
  STATUS_MISMATCH = 'STATUS_MISMATCH',
  REFERENCE_MISMATCH = 'REFERENCE_MISMATCH',
  MISSING_INTERNAL = 'MISSING_INTERNAL',
  MISSING_PROVIDER = 'MISSING_PROVIDER',
  DUPLICATE_PROVIDER = 'DUPLICATE_PROVIDER',
  DUPLICATE_INTERNAL = 'DUPLICATE_INTERNAL',
  UNKNOWN = 'UNKNOWN',
}

/**
 * Reconciliation Batch Status
 */
export enum ReconciliationBatchStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  PARTIAL = 'PARTIAL',
}

/**
 * Standard Payment Gateway Error Codes
 */
export enum PaymentErrorCode {
  PAYMENT_NOT_FOUND = 'PAYMENT_NOT_FOUND',
  PAYMENT_EXPIRED = 'PAYMENT_EXPIRED',
  PAYMENT_ALREADY_COMPLETED = 'PAYMENT_ALREADY_COMPLETED',
  PAYMENT_ALREADY_CANCELLED = 'PAYMENT_ALREADY_CANCELLED',
  PAYMENT_PROVIDER_UNAVAILABLE = 'PAYMENT_PROVIDER_UNAVAILABLE',
  PAYMENT_PROVIDER_TIMEOUT = 'PAYMENT_PROVIDER_TIMEOUT',
  PAYMENT_SIGNATURE_INVALID = 'PAYMENT_SIGNATURE_INVALID',
  PAYMENT_WEBHOOK_REPLAY = 'PAYMENT_WEBHOOK_REPLAY',
  PAYMENT_AMOUNT_MISMATCH = 'PAYMENT_AMOUNT_MISMATCH',
  PAYMENT_CURRENCY_MISMATCH = 'PAYMENT_CURRENCY_MISMATCH',
  PAYMENT_IDEMPOTENCY_MISMATCH = 'PAYMENT_IDEMPOTENCY_MISMATCH',
  PAYMENT_INVALID_TRANSITION = 'PAYMENT_INVALID_TRANSITION',
  PAYMENT_REFUND_EXCEEDS_REMAINING = 'PAYMENT_REFUND_EXCEEDS_REMAINING',
  PAYMENT_RECONCILIATION_MISMATCH = 'PAYMENT_RECONCILIATION_MISMATCH',
  PROVIDER_LIMIT_EXCEEDED = 'PROVIDER_LIMIT_EXCEEDED',
  UNAUTHORIZED_PAYMENT_ACCESS = 'UNAUTHORIZED_PAYMENT_ACCESS',
}

/**
 * Generic Payment Instruction structure returned to Frontend / API Consumer
 */
export interface PaymentInstruction {
  paymentUrl?: string;
  qrString?: string;
  qrImage?: string;
  virtualAccountNumber?: string;
  bankCode?: string;
  bankName?: string;
  accountName?: string;
  checkoutUrl?: string;
  deepLink?: string;
  paymentCode?: string;
  expiryTime?: string;
  steps?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * Canonical Payment Intent Entity (PI-XXXXXXXX)
 */
export interface PaymentIntent extends BaseEntity {
  intentId: string;                     // Public ID: PI-XXXXXXXX
  userId: string;
  merchantId?: string;
  orderId: string;
  transactionId?: string;
  amount: number;
  currency: string;                     // 'IDR'
  description?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  status: PaymentIntentStatus;
  selectedPaymentMethod?: PaymentMethodCategory | string;
  selectedProviderId?: string;
  refundedAmount?: number;
  expiresAt: string;
  metadata?: Record<string, unknown>;
}

/**
 * Payment Order Entity (PO-XXXXXXXX)
 */
export interface PaymentOrder extends BaseEntity {
  paymentOrderId: string;               // Public ID: PO-XXXXXXXX
  intentId: string;                     // References PaymentIntent.intentId
  transactionId?: string;
  merchantId?: string;
  amount: number;
  currency: string;
  status: PaymentOrderStatus;
  reference?: string;
  expiresAt: string;
}

/**
 * Payment Attempt Entity (PA-XXXXXXXX)
 */
export interface PaymentAttempt extends BaseEntity {
  attemptId: string;                    // Public ID: PA-XXXXXXXX
  paymentOrderId: string;               // References PaymentOrder.paymentOrderId
  intentId: string;
  paymentMethodId: PaymentMethodCategory | string;
  providerId: string;
  attemptNumber: number;
  amount: number;
  status: PaymentAttemptStatus;
  providerReference?: string;
  providerPaymentId?: string;
  requestId?: string;
  startedAt: string;
  completedAt?: string;
  failedAt?: string;
  expiresAt: string;
  errorCode?: string;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Payment Provider Configuration & Health Entity
 */
export interface PaymentProvider extends BaseEntity {
  providerId: string;
  name: string;
  code: string;
  environment: PaymentProviderEnvironment;
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
  supportedMethods: PaymentMethodCategory[];
  configuration: {
    apiKeyMasked?: string;
    merchantCode?: string;
    endpointUrl?: string;
    signatureAlgorithm?: 'HMAC_SHA256' | 'RSA_SHA256' | 'MD5' | 'SHA256';
    webhookSecretMasked?: string;
    callbackUrl?: string;
    timeoutMs?: number;
  };
  priority: number;                     // 1 = Highest priority
  healthStatus: ProviderHealthStatus;
  limits: {
    minAmount: number;
    maxAmount: number;
    dailyLimit?: number;
    monthlyLimit?: number;
  };
  latencyMs?: number;
  successRate?: number;
}

/**
 * Webhook Ingestion Record
 */
export interface PaymentWebhookEvent extends BaseEntity {
  eventId: string;
  providerId: string;
  paymentIntentId?: string;
  paymentOrderId?: string;
  paymentAttemptId?: string;
  eventType: string;
  signature?: string;
  signatureValid: boolean;
  payloadHash: string;
  payload: Record<string, unknown>;
  receivedAt: string;
  processedAt?: string;
  processingStatus: 'PROCESSED' | 'FAILED' | 'IGNORED' | 'REPLAY_DETECTED';
  errorCode?: string;
}

/**
 * Payment Refund Entity (REF-XXXXXXXX)
 */
export interface PaymentRefund extends BaseEntity {
  refundId: string;                     // REF-XXXXXXXX
  paymentIntentId: string;
  paymentOrderId?: string;
  paymentAttemptId?: string;
  providerId?: string;
  amount: number;
  currency: string;
  status: RefundStatus;
  providerReference?: string;
  reason?: string;
  requestedBy: string;
  completedAt?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Payment Reconciliation Record (REC-XXXXXXXX)
 */
export interface PaymentReconciliation extends BaseEntity {
  reconciliationId: string;             // REC-XXXXXXXX
  batchId?: string;
  providerId: string;
  paymentIntentId?: string;
  paymentOrderId?: string;
  paymentAttemptId?: string;
  internalReference?: string;
  providerReference?: string;
  internalAmount: number;
  providerAmount: number;
  internalStatus?: string;
  providerStatus?: string;
  matchStatus: ReconciliationMatchStatus;
  differenceAmount: number;
  reconciliationDate: string;
  resolved: boolean;
  resolvedBy?: string;
  resolvedAt?: string;
  resolution?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Reconciliation Batch Entity
 */
export interface ReconciliationBatch extends BaseEntity {
  batchId: string;                      // BAT-XXXXXXXX
  providerId: string;
  environment: PaymentProviderEnvironment;
  periodStart: string;
  periodEnd: string;
  totalRecords: number;
  matchedRecords: number;
  mismatchRecords: number;
  missingRecords: number;
  status: ReconciliationBatchStatus;
  startedAt: string;
  completedAt?: string;
}

/**
 * Payment Gateway Idempotency Record
 */
export interface PaymentIdempotencyRecord extends BaseEntity {
  key: string;
  scope: string;
  requestHash: string;
  paymentIntentId?: string;
  responseStatus: number;
  responseBody: Record<string, unknown> | string;
  expiresAt: string;
}

/**
 * Provider Status Result Interface
 */
export interface PaymentStatusResult {
  providerReference: string;
  providerStatus: string;
  normalizedStatus: PaymentIntentStatus;
  amountPaid?: number;
  paidAt?: string;
  rawResponse?: Record<string, unknown>;
}

/**
 * Provider Execution Result
 */
export interface PaymentProviderResult {
  success: boolean;
  providerReference: string;
  providerPaymentId?: string;
  instruction: PaymentInstruction;
  status: PaymentAttemptStatus;
  rawResponse?: Record<string, unknown>;
  errorCode?: string;
  errorMessage?: string;
}

/**
 * Cancel Payment Result
 */
export interface CancelPaymentResult {
  success: boolean;
  providerReference?: string;
  status: 'CANCELLED' | 'ALREADY_PAID' | 'FAILED';
  rawResponse?: Record<string, unknown>;
}

/**
 * Refund Payment Result
 */
export interface RefundPaymentResult {
  success: boolean;
  providerRefundReference: string;
  status: RefundStatus;
  refundedAmount: number;
  rawResponse?: Record<string, unknown>;
  errorCode?: string;
  errorMessage?: string;
}

/**
 * Payment Gateway Filter / Query Params
 */
export interface PaymentIntentQueryParams extends PaginationParams {
  status?: PaymentIntentStatus;
  paymentMethod?: PaymentMethodCategory | string;
  providerId?: string;
  userId?: string;
  merchantId?: string;
  orderId?: string;
  intentId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

/**
 * Payment Gateway Executive Metric Summary
 */
export interface PaymentGatewayMetrics {
  totalIntents: number;
  totalVolume: number;
  succeededCount: number;
  succeededVolume: number;
  processingCount: number;
  requiresPaymentCount: number;
  failedCount: number;
  expiredCount: number;
  refundedCount: number;
  partiallyRefundedCount: number;
  refundedVolume: number;
  successRate: number;
  reconciliationPendingCount: number;
  reconciliationMismatchCount: number;
}
