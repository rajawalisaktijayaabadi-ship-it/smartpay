import { BaseEntity } from './common';
import { Environment } from './provider-gateway';
import { UserRole } from '../constants/roles';

export enum PLNServiceType {
  PLN_PREPAID = 'PLN_PREPAID',
  PLN_POSTPAID = 'PLN_POSTPAID',
  PLN_NON_TAGLIS = 'PLN_NON_TAGLIS',
}

export enum PLNBillStatus {
  UNPAID = 'UNPAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
  BLOCKED = 'BLOCKED',
  UNKNOWN = 'UNKNOWN',
}

export enum PLNTokenStatus {
  TOKEN_READY = 'TOKEN_READY',
  TOKEN_PENDING = 'TOKEN_PENDING',
  TOKEN_NOT_RECEIVED = 'TOKEN_NOT_RECEIVED',
  TOKEN_RETRIEVAL_PENDING = 'TOKEN_RETRIEVAL_PENDING',
  TOKEN_DELIVERY_FAILED = 'TOKEN_DELIVERY_FAILED',
  TOKEN_RETRIEVED = 'TOKEN_RETRIEVED',
}

export enum PLNTransactionType {
  PLN_PREPAID_PURCHASE = 'PLN_PREPAID_PURCHASE',
  PLN_POSTPAID_PAYMENT = 'PLN_POSTPAID_PAYMENT',
  PLN_INQUIRY = 'PLN_INQUIRY',
  PLN_TOKEN_RETRIEVAL = 'PLN_TOKEN_RETRIEVAL',
  PLN_STATUS_CHECK = 'PLN_STATUS_CHECK',
}

export enum PLNErrorCode {
  INVALID_METER_NUMBER = 'INVALID_METER_NUMBER',
  INVALID_CUSTOMER_NUMBER = 'INVALID_CUSTOMER_NUMBER',
  PLN_ACCOUNT_NOT_FOUND = 'PLN_ACCOUNT_NOT_FOUND',
  PLN_ACCOUNT_BLOCKED = 'PLN_ACCOUNT_BLOCKED',
  PLN_PRODUCT_UNAVAILABLE = 'PLN_PRODUCT_UNAVAILABLE',
  PLN_INQUIRY_FAILED = 'PLN_INQUIRY_FAILED',
  PLN_INQUIRY_EXPIRED = 'PLN_INQUIRY_EXPIRED',
  PLN_BILL_CHANGED = 'PLN_BILL_CHANGED',
  PLN_PAYMENT_FAILED = 'PLN_PAYMENT_FAILED',
  PLN_PAYMENT_TIMEOUT = 'PLN_PAYMENT_TIMEOUT',
  PLN_PAYMENT_UNKNOWN = 'PLN_PAYMENT_UNKNOWN',
  PLN_TOKEN_NOT_RECEIVED = 'PLN_TOKEN_NOT_RECEIVED',
  PLN_TOKEN_RETRIEVAL_FAILED = 'PLN_TOKEN_RETRIEVAL_FAILED',
  PLN_PROVIDER_UNAVAILABLE = 'PLN_PROVIDER_UNAVAILABLE',
  PLN_RECONCILIATION_REQUIRED = 'PLN_RECONCILIATION_REQUIRED',
}

export interface MeterValidationResult {
  isValid: boolean;
  rawInput: string;
  normalizedNumber: string;
  length: number;
  detectedType: 'METER_NUMBER' | 'CUSTOMER_ID' | 'UNKNOWN';
  error?: string;
  errorCode?: PLNErrorCode;
}

export interface PLNPrepaidInquiryRequest {
  meterNumber: string;
  productSku?: string;
  environment?: Environment;
  userId?: string;
}

export interface PLNPrepaidInquiryResponse {
  inquiryId: string;
  meterNumber: string;
  customerNumber: string; // IDPEL
  customerName: string;
  tariffClass: string;   // e.g. R1, R1M, R2, B1, I1
  power: string;         // e.g. 900 VA, 1300 VA, 2200 VA
  kwhEstimate?: number;  // Estimated kWh for selected denomination
  status: 'SUCCESS' | 'FAILED' | 'UNKNOWN';
  providerReference?: string;
  providerCode: string;
  expiresAt: string;
  metadata?: Record<string, any>;
}

export interface PLNBillPeriod {
  id: string;
  inquiry_id?: string;
  billing_period: string; // e.g. "Juli 2026", "Agustus 2026"
  billing_period_code?: string; // e.g. "202607"
  amount: number;
  penalty: number;
  status: PLNBillStatus;
  due_date: string;
  meter_reading_start?: number;
  meter_reading_end?: number;
  usage_kwh?: number;
  metadata?: Record<string, any>;
}

export interface PLNPostpaidInquiryRequest {
  customerNumber: string;
  environment?: Environment;
  userId?: string;
}

export interface PLNPostpaidInquiryResponse {
  inquiryId: string;
  customerNumber: string;
  customerName: string;
  tariffClass: string;
  power: string;
  billingPeriods: PLNBillPeriod[];
  billAmount: number;
  penalty: number;
  adminFee: number;
  otherFees: number;
  discount: number;
  totalAmount: number;
  dueDate?: string;
  standMeter?: string; // e.g. "012844 - 013120"
  status: PLNBillStatus;
  providerReference?: string;
  providerCode: string;
  expiresAt: string;
  metadata?: Record<string, any>;
}

export interface PLNBillSnapshot {
  inquiry_id: string;
  customer_number: string;
  customer_name: string;
  tariff_class: string;
  power: string;
  bill_amount: number;
  penalty: number;
  other_fees: number;
  admin_fee: number;
  discount: number;
  total_amount: number;
  billing_periods: PLNBillPeriod[];
  captured_at: string;
}

export interface PLNTokenEntity extends BaseEntity {
  token_id: string;
  transaction_id: string;
  meter_number: string;
  customer_number: string;
  customer_name: string;
  tariff_class: string;
  power: string;
  nominal: number;
  kwh: number;
  raw_token: string;         // e.g. "12345678901234567890" (20 digits)
  formatted_token: string;   // e.g. "1234-5678-9012-3456-7890"
  status: PLNTokenStatus;
  provider_reference?: string;
  provider_code: string;
  retrieval_attempts: number;
  last_retrieval_at?: string;
  delivered_at?: string;
  metadata?: Record<string, any>;
}

export interface FavoritePLNAccount extends BaseEntity {
  user_id: string;
  label: string; // e.g. "🏠 Rumah Utama", "🏢 Kantor", "Kost Budi"
  meter_number?: string;
  customer_number: string; // IDPEL
  account_type: 'PREPAID' | 'POSTPAID';
  customer_name_snapshot?: string;
  tariff_class?: string;
  power?: string;
  is_default: boolean;
  notes?: string;
  deleted_at?: string | null;
}

export interface RecentPLNAccount {
  id: string;
  user_id: string;
  account_reference: string;
  account_type: 'PREPAID' | 'POSTPAID';
  customer_name: string;
  tariff_power: string;
  last_used_at: string;
  usage_count: number;
}

export interface PLNPrepaidPurchaseRequest {
  inquiryId?: string;
  productSku: string;
  meterNumber: string;
  userId: string;
  walletId?: string;
  idempotencyKey: string;
  expectedPrice?: number;
  promoCode?: string;
  pin?: string;
  environment?: Environment;
  metadata?: Record<string, any>;
}

export interface PLNPostpaidPaymentRequest {
  inquiryId: string;
  customerNumber: string;
  userId: string;
  walletId?: string;
  idempotencyKey: string;
  expectedTotalAmount: number;
  promoCode?: string;
  pin?: string;
  environment?: Environment;
  metadata?: Record<string, any>;
}

export interface PLNReconciliationCase extends BaseEntity {
  transaction_id: string;
  provider_code: string;
  provider_reference?: string;
  customer_account: string;
  service_type: PLNServiceType;
  system_status: 'SUCCESS' | 'FAILED' | 'UNKNOWN' | 'PENDING';
  provider_status: 'SUCCESS' | 'FAILED' | 'UNKNOWN' | 'NOT_FOUND';
  discrepancy_reason: string;
  resolution_status: 'UNRESOLVED' | 'RESOLVED_MATCH' | 'RESOLVED_REFUND' | 'RESOLVED_MANUAL';
  amount: number;
  admin_notes?: string;
  resolved_at?: string;
  resolved_by?: string;
}

export interface PLNAiEnergyInsight {
  averageMonthlyKwh: number;
  estimatedMonthlyBill: number;
  trend: 'INCREASING' | 'STABLE' | 'DECREASING';
  trendPercentage: number;
  recommendedTokenNominal: number;
  savingTips: string[];
  anomaliesDetected: boolean;
  anomalyDescription?: string;
}
