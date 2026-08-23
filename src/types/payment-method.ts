import { BaseEntity, PaginationParams } from './common';

/**
 * Standard Payment Method Codes
 */
export enum PaymentMethodCode {
  QRIS = 'QRIS',
  VIRTUAL_ACCOUNT = 'VIRTUAL_ACCOUNT',
  BANK_TRANSFER = 'BANK_TRANSFER',
  EWALLET = 'EWALLET',
  PAYMENT_LINK = 'PAYMENT_LINK',
  CARD = 'CARD',
  RETAIL = 'RETAIL',
}

/**
 * Visual Category Groupings for Customer Checkout UX
 */
export enum PaymentMethodCategory {
  QR_PAYMENT = 'QR_PAYMENT',
  BANKING = 'BANKING',
  EWALLET = 'EWALLET',
  CARD = 'CARD',
  RETAIL = 'RETAIL',
  PAYMENT_LINK = 'PAYMENT_LINK',
}

/**
 * Operational Status of a Payment Method
 */
export enum PaymentMethodStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
}

/**
 * Payment Capabilities supported by Method or Provider
 */
export enum PaymentCapability {
  CREATE_PAYMENT = 'CREATE_PAYMENT',
  STATUS_INQUIRY = 'STATUS_INQUIRY',
  WEBHOOK = 'WEBHOOK',
  REFUND = 'REFUND',
  PARTIAL_REFUND = 'PARTIAL_REFUND',
  CANCEL = 'CANCEL',
  AUTHORIZE = 'AUTHORIZE',
  CAPTURE = 'CAPTURE',
  VOID = 'VOID',
  QR = 'QR',
  REDIRECT = 'REDIRECT',
  DEEPLINK = 'DEEPLINK',
  VIRTUAL_ACCOUNT = 'VIRTUAL_ACCOUNT',
  PAYMENT_CODE = 'PAYMENT_CODE',
  TOKENIZATION = 'TOKENIZATION',
  RECURRING = 'RECURRING',
}

/**
 * Environment Context
 */
export enum PaymentEnvironment {
  SANDBOX = 'SANDBOX',
  PRODUCTION = 'PRODUCTION',
}

/**
 * Provider Health Status
 */
export enum ProviderHealthStatus {
  HEALTHY = 'HEALTHY',
  DEGRADED = 'DEGRADED',
  DOWN = 'DOWN',
  MAINTENANCE = 'MAINTENANCE',
}

/**
 * Fee Configuration for Payment Method
 */
export interface PaymentMethodFeeConfig {
  fixedFee: number; // e.g. Rp 4.500
  percentageFee: number; // e.g. 0.7%
  minFee?: number;
  maxFee?: number;
  feeBearer: 'CUSTOMER' | 'MERCHANT' | 'SPLIT';
}

/**
 * Payment Method Database Entity
 */
export interface PaymentMethodEntity extends BaseEntity {
  code: PaymentMethodCode;
  name: string;
  description: string;
  category: PaymentMethodCategory;
  status: PaymentMethodStatus;
  icon: string;
  logo?: string;
  sortOrder: number;
  isCustomerVisible: boolean;
  isMerchantAvailable: boolean;
  minAmount: number;
  maxAmount: number;
  currency: string;
  supportedCurrencies: string[];
  capabilities: PaymentCapability[];
  fees: PaymentMethodFeeConfig;
  configuration: Record<string, any>;
}

/**
 * Payment Method to Provider Mapping
 */
export interface PaymentMethodProviderMapping extends BaseEntity {
  paymentMethodId: string;
  paymentMethodCode: PaymentMethodCode;
  providerId: string;
  providerCode: string;
  priority: number; // 1 (highest) - 100 (lowest)
  status: PaymentMethodStatus;
  minAmount: number;
  maxAmount: number;
  feeConfiguration: PaymentMethodFeeConfig;
  routingConfiguration: {
    weight?: number;
    failoverOrder?: number;
    supportedChannels?: string[];
    customTimeoutMs?: number;
  };
  healthScore: number; // 0 - 100
  latencyMs: number;
  successRate: number; // 0 - 100%
  lastHealthCheck?: string;
}

/**
 * Payment Method Context passed into Adapters
 */
export interface PaymentMethodContext {
  intentId: string;
  orderId: string;
  attemptId: string;
  paymentMethodCode: PaymentMethodCode;
  amount: number;
  currency: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  userPhone?: string;
  merchantId?: string;
  environment: PaymentEnvironment;
  channel?: string; // e.g. 'BCA', 'GOPAY', 'INDOMARET'
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  idempotencyKey?: string;
}

export interface PaymentMethodStatusContext {
  intentId: string;
  orderId?: string;
  attemptId?: string;
  providerReference?: string;
  paymentMethodCode: PaymentMethodCode;
  metadata?: Record<string, any>;
}

export interface PaymentMethodRefundContext {
  intentId: string;
  refundId: string;
  originalAmount: number;
  refundAmount: number;
  currency: string;
  reason: string;
  paymentMethodCode: PaymentMethodCode;
  providerReference?: string;
}

export interface PaymentMethodCaptureContext {
  intentId: string;
  authorizationId: string;
  amount: number;
  currency: string;
  paymentMethodCode: PaymentMethodCode;
}

/**
 * Standard Result returned from Payment Method Adapter
 */
export interface PaymentMethodResult {
  success: boolean;
  paymentMethod: PaymentMethodCode;
  providerId: string;
  providerReference: string;
  instructionType: 'QR' | 'VIRTUAL_ACCOUNT' | 'REDIRECT' | 'DEEPLINK' | 'PAYMENT_CODE' | 'CARD_3DS' | 'PAYMENT_LINK' | 'DIRECT';
  status: 'PENDING' | 'REQUIRES_ACTION' | 'SUCCEEDED' | 'FAILED';
  expiresAt: string;
  
  // Specific instruction details
  qrString?: string;
  qrImage?: string;
  virtualAccountNumber?: string;
  bankCode?: string;
  bankName?: string;
  accountName?: string;
  paymentCode?: string;
  retailOutlet?: string;
  redirectUrl?: string;
  deepLinkUrl?: string;
  paymentLinkUrl?: string;
  cardAction?: {
    threeDsUrl?: string;
    authCode?: string;
    token?: string;
  };
  
  feeAmount: number;
  totalPayable: number;
  rawResponse?: Record<string, any>;
  errorMessage?: string;
  errorCode?: string;
}

export interface PaymentStatusResult {
  status: 'PENDING' | 'PROCESSING' | 'SUCCEEDED' | 'FAILED' | 'EXPIRED' | 'REFUNDED';
  paidAt?: string;
  amountPaid?: number;
  providerReference?: string;
  rawStatus?: string;
  errorMessage?: string;
}

export interface CancelPaymentResult {
  success: boolean;
  cancelledAt: string;
  providerReference?: string;
  message?: string;
}

export interface RefundPaymentResult {
  success: boolean;
  refundId: string;
  refundedAmount: number;
  providerRefundReference?: string;
  refundStatus: 'PENDING' | 'SUCCEEDED' | 'FAILED';
}

export interface PaymentValidationResult {
  isValid: boolean;
  errorCode?: string;
  errorMessage?: string;
  calculatedFee?: number;
  totalAmount?: number;
}

/**
 * Universal Normalized Inbound Webhook Event
 */
export interface NormalizedPaymentEvent {
  eventId: string;
  eventType: 'PAYMENT_SUCCEEDED' | 'PAYMENT_FAILED' | 'PAYMENT_EXPIRED' | 'REFUND_PROCESSED' | 'UNKNOWN';
  provider: string;
  paymentMethod: PaymentMethodCode;
  paymentReference: string;
  providerReference: string;
  amount: number;
  currency: string;
  status: string;
  occurredAt: string;
  metadata?: Record<string, any>;
  rawPayload?: Record<string, any>;
}

/**
 * Generic Payment Method Adapter Interface
 */
export interface PaymentMethodAdapter {
  code: PaymentMethodCode;
  name: string;
  category: PaymentMethodCategory;
  
  getCapabilities(): PaymentCapability[];
  hasCapability(capability: PaymentCapability): boolean;
  
  validate(context: PaymentMethodContext): Promise<PaymentValidationResult>;
  createPayment(context: PaymentMethodContext): Promise<PaymentMethodResult>;
  getPaymentStatus(context: PaymentMethodStatusContext): Promise<PaymentStatusResult>;
  cancelPayment(context: PaymentMethodStatusContext): Promise<CancelPaymentResult>;
  refundPayment(context: PaymentMethodRefundContext): Promise<RefundPaymentResult>;
  
  // Optional capabilities
  authorize?(context: PaymentMethodContext): Promise<PaymentMethodResult>;
  capture?(context: PaymentMethodCaptureContext): Promise<PaymentMethodResult>;
  void?(context: PaymentMethodStatusContext): Promise<CancelPaymentResult>;
  handleWebhook?(payload: any, headers?: Record<string, string>): Promise<NormalizedPaymentEvent>;
}

/**
 * Public Payment Link Record
 */
export interface PaymentLinkRecord extends BaseEntity {
  token: string;
  shortCode: string;
  title: string;
  description: string;
  amount: number;
  currency: string;
  merchantId: string;
  merchantName: string;
  allowedPaymentMethods: PaymentMethodCode[];
  expiresAt: string;
  status: 'ACTIVE' | 'PAID' | 'EXPIRED' | 'CANCELLED';
  paidIntentId?: string;
  customerEmail?: string;
  customerName?: string;
  customerPhone?: string;
}

export interface ProviderRoutingDecision {
  selectedProviderId: string;
  selectedProviderCode: string;
  routingScore: number;
  failoverProviders: string[];
  reason: string;
}

export interface ProviderHealthMetric {
  providerId: string;
  providerCode: string;
  name: string;
  status: ProviderHealthStatus;
  successRate24h: number;
  latencyAvgMs: number;
  totalTransactions24h: number;
  failedTransactions24h: number;
  lastCheckedAt: string;
  lastErrorMessage?: string;
}
