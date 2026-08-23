import { BaseEntity, PaginationMeta, PaginationParams } from './common';
import { PaymentMethodType } from '../constants/payment-status';

/**
 * Standard Transaction Lifecycle Status
 * Strict enum enforcing state machine boundaries
 */
export enum TransactionStatus {
  INITIATED = 'INITIATED',
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
}

/**
 * Transaction Categories & Extensible Types
 */
export enum TransactionType {
  PPOB = 'PPOB',
  PAYMENT = 'PAYMENT',
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
  REFUND = 'REFUND',
  TRANSFER = 'TRANSFER',
  TICKET = 'TICKET',
  VOUCHER = 'VOUCHER',
  COMMISSION = 'COMMISSION',
  CASHBACK = 'CASHBACK',
  SETTLEMENT = 'SETTLEMENT',
}

/**
 * Service Types across all products
 */
export enum ServiceType {
  PULSA = 'PULSA',
  DATA = 'DATA',
  PLN = 'PLN',
  PDAM = 'PDAM',
  BPJS = 'BPJS',
  INTERNET = 'INTERNET',
  TV = 'TV',
  MULTIFINANCE = 'MULTIFINANCE',
  EWALLET = 'EWALLET',
  GAME = 'GAME',
  VOUCHER = 'VOUCHER',
  FLIGHT = 'FLIGHT',
  TRAIN = 'TRAIN',
  PAYMENT = 'PAYMENT',
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
  TRANSFER = 'TRANSFER',
  SETTLEMENT = 'SETTLEMENT',
}

// Backward compatibility alias for legacy code
export const TransactionCategory = {
  DEPOSIT: 'DEPOSIT',
  PPOB_PULSA: 'PPOB_PULSA',
  PPOB_DATA: 'PPOB_DATA',
  PPOB_PLN: 'PPOB_PLN',
  PPOB_PDAM: 'PPOB_PDAM',
  PPOB_BPJS: 'PPOB_BPJS',
  PPOB_GAME: 'PPOB_GAME',
  PPOB_EWALLET: 'PPOB_EWALLET',
  PPOB_VOUCHER: 'PPOB_VOUCHER',
  TRAVEL_FLIGHT: 'TRAVEL_FLIGHT',
  TRAVEL_TRAIN: 'TRAVEL_TRAIN',
  PAYMENT_GATEWAY_CHARGE: 'PAYMENT_GATEWAY_CHARGE',
  PAYMENT_LINK: 'PAYMENT_LINK',
  SETTLEMENT: 'SETTLEMENT',
  REFUND: 'REFUND',
} as const;
export type TransactionCategory = (typeof TransactionCategory)[keyof typeof TransactionCategory] | string;

/**
 * Canonical Transaction Entity
 */
export interface Transaction extends BaseEntity {
  // Identifiers
  transactionId: string;       // Public TRX ID e.g. TRX-20260823-99882211
  orderId: string;             // Client/Order reference ID
  idempotencyKey?: string;
  userId: string;
  merchantId?: string;
  resellerId?: string;
  agentId?: string;

  // Types & Categorization
  transactionType: TransactionType | string;
  serviceType: ServiceType | string;
  category?: TransactionCategory; // legacy compat

  // Lifecycle
  status: TransactionStatus;

  // Financial Breakdown (Exact minor units / IDR integers)
  amount: number;              // Base nominal
  feeAmount: number;           // Gateway/Service Fee
  discountAmount: number;      // Promo discount
  cashbackAmount: number;      // Cashback allocation
  commissionAmount: number;    // Reseller/Agent commission
  totalAmount: number;         // Net total payable
  refundedAmount: number;      // Total refunded amount so far
  currency: string;            // 'IDR'

  // Payment & Provider Routing
  paymentMethod?: PaymentMethodType | string;
  paymentReference?: string;   // Payment Gateway / Intent ID
  providerId?: string;         // 'IAK', 'TRIPAY', 'KAI_TRAVEL', etc.
  providerReference?: string;  // External reference from provider
  productCode?: string;
  productName?: string;

  // Customer Target
  customerPhone?: string;
  customerEmail?: string;
  customerAccountNo?: string;

  // Attempt & Retry Controls
  attemptCount: number;
  maxAttempts: number;

  // Timestamps
  expiresAt?: string;
  processedAt?: string;
  completedAt?: string;
  failedAt?: string;
  cancelledAt?: string;

  // Additional Data & Audit
  metadata?: Record<string, unknown>;
  fee?: number;                // legacy compat
  adminFee?: number;           // legacy compat
  transactionNo?: string;      // legacy compat
}

/**
 * Idempotency Key Record
 */
export interface IdempotencyRecord extends BaseEntity {
  key: string;
  scope: string;               // e.g. 'TRANSACTION_CREATE', 'PAYMENT_CAPTURE'
  requestHash: string;
  responseStatus: number;
  responseBody: Record<string, unknown> | string;
  resourceType: string;        // 'TRANSACTION'
  resourceId: string;
  expiresAt: string;
}

/**
 * Transaction Execution Attempt
 */
export interface TransactionAttempt extends BaseEntity {
  transactionId: string;
  attemptNumber: number;       // 1, 2, 3...
  providerId: string;
  providerReference?: string;
  requestPayload?: Record<string, unknown>;
  responsePayload?: Record<string, unknown>;
  status: TransactionStatus;
  startedAt: string;
  completedAt?: string;
  errorCode?: string;
  errorMessage?: string;
}

/**
 * Transaction Event Types for Append-Only Audit Logging
 */
export enum TransactionEventType {
  TRANSACTION_CREATED = 'TRANSACTION_CREATED',
  STATUS_CHANGED = 'STATUS_CHANGED',
  PROVIDER_REQUESTED = 'PROVIDER_REQUESTED',
  PROVIDER_RESPONSE = 'PROVIDER_RESPONSE',
  PROVIDER_TIMEOUT = 'PROVIDER_TIMEOUT',
  RETRY_STARTED = 'RETRY_STARTED',
  RETRY_FAILED = 'RETRY_FAILED',
  WEBHOOK_RECEIVED = 'WEBHOOK_RECEIVED',
  INQUIRY_REQUESTED = 'INQUIRY_REQUESTED',
  INQUIRY_RESULT = 'INQUIRY_RESULT',
  PAYMENT_CONFIRMED = 'PAYMENT_CONFIRMED',
  REFUND_REQUESTED = 'REFUND_REQUESTED',
  REFUND_COMPLETED = 'REFUND_COMPLETED',
  TRANSACTION_EXPIRED = 'TRANSACTION_EXPIRED',
  TRANSACTION_CANCELLED = 'TRANSACTION_CANCELLED',
  TRANSACTION_FAILED = 'TRANSACTION_FAILED',
  TRANSACTION_SUCCESS = 'TRANSACTION_SUCCESS',
  LEDGER_POSTED = 'LEDGER_POSTED',
  LEDGER_REVERSED = 'LEDGER_REVERSED',
}

/**
 * Append-Only Transaction Log Entry
 */
export interface TransactionLog extends BaseEntity {
  transactionId: string;
  eventType: TransactionEventType;
  previousStatus?: TransactionStatus;
  newStatus: TransactionStatus;
  message: string;
  source: string;              // 'API', 'WEBHOOK', 'WORKER', 'ADMIN', 'TIMEOUT_ENGINE'
  actorType: 'SYSTEM' | 'USER' | 'ADMIN' | 'PROVIDER' | 'WORKER' | 'WEBHOOK';
  actorId?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Webhook Ingestion Event
 */
export interface ProviderWebhookEvent extends BaseEntity {
  providerId: string;
  eventId: string;
  transactionReference: string;
  payloadHash: string;
  payload: Record<string, unknown>;
  signatureValid: boolean;
  processed: boolean;
  processedAt?: string;
}

/**
 * Provider Status Normalization Mapping
 */
export interface ProviderStatusMapping {
  providerId: string;
  externalCode: string;
  mappedStatus: TransactionStatus;
  isRetryable: boolean;
  description: string;
}

/**
 * Transaction Query / Filter Parameters
 */
export interface TransactionQueryParams extends PaginationParams {
  status?: TransactionStatus;
  serviceType?: ServiceType;
  transactionType?: TransactionType;
  providerId?: string;
  userId?: string;
  merchantId?: string;
  resellerId?: string;
  agentId?: string;
  orderId?: string;
  transactionId?: string;
  providerReference?: string;
  paymentReference?: string;
  customerPhone?: string;
  customerAccountNo?: string;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
}

/**
 * Transaction Receipt DTO
 */
export interface TransactionReceipt {
  transactionId: string;
  orderId: string;
  serviceType: string;
  productName: string;
  customerIdentifier: string;
  amount: number;
  feeAmount: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: string;
  providerReference?: string;
  status: TransactionStatus;
  statusLabel: string;
  paidAt?: string;
  snCode?: string;             // Serial Number / PLN Token / Ticket Code
  qrCode?: string;
  notes?: string;
}

/**
 * Executive Metrics & SLA Stats
 */
export interface TransactionMetrics {
  totalCount: number;
  totalVolume: number;
  successCount: number;
  successVolume: number;
  pendingCount: number;
  processingCount: number;
  failedCount: number;
  expiredCount: number;
  cancelledCount: number;
  refundedCount: number;
  partiallyRefundedCount: number;
  refundedVolume: number;
  successRate: number;
  failureRate: number;
  pendingRate: number;
  avgProcessingTimeMs: number;
  p95ProcessingTimeMs: number;
  p99ProcessingTimeMs: number;
  retryCount: number;
  webhookCount: number;
}

/**
 * Transaction Timeline Visual Step
 */
export interface TransactionTimelineStep {
  id: string;
  title: string;
  description: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'FAILED' | 'PENDING';
  timestamp?: string;
  iconName?: string;
  metadata?: Record<string, unknown>;
}
