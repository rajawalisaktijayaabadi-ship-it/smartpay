import { BaseEntity } from './common';
import { UserRole } from '../constants/roles';
import { Environment } from './provider-gateway';

export enum PPOBCategoryStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
}

export interface PPOBCategoryEntity extends BaseEntity {
  code: string;
  name: string;
  description?: string;
  icon: string;
  image?: string;
  status: PPOBCategoryStatus;
  sort_order: number;
  is_customer_visible: boolean;
  parent_id?: string | null;
  metadata?: Record<string, any>;
  deleted_at?: string | null;
}

export enum PPOBProductType {
  PREPAID = 'PREPAID',
  POSTPAID = 'POSTPAID',
}

export enum PPOBProductStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
  ARCHIVED = 'ARCHIVED',
}

export enum PPOBAvailabilityStatus {
  AVAILABLE = 'AVAILABLE',
  UNAVAILABLE = 'UNAVAILABLE',
  MAINTENANCE = 'MAINTENANCE',
  OUT_OF_STOCK = 'OUT_OF_STOCK',
  PROVIDER_UNAVAILABLE = 'PROVIDER_UNAVAILABLE',
}

export interface ProductInputField {
  name: string;
  label: string;
  type: 'string' | 'number' | 'tel' | 'select';
  placeholder?: string;
  regex?: string;
  required: boolean;
  options?: { label: string; value: string }[];
  helperText?: string;
}

export interface ProductInputSchema {
  fields: ProductInputField[];
}

export interface ProductOutputField {
  key: string;
  label: string;
  type: 'string' | 'number' | 'currency' | 'date' | 'code';
}

export interface ProductOutputSchema {
  fields: ProductOutputField[];
}

export interface PPOBProductEntity extends BaseEntity {
  category_id: string;
  product_code: string;
  name: string;
  description?: string;
  brand: string;
  operator?: string;
  sku: string;
  product_type: PPOBProductType;
  denomination?: number;
  unit?: string;
  status: PPOBProductStatus;
  customer_visible: boolean;
  merchant_visible: boolean;
  reseller_visible: boolean;
  sort_order: number;
  input_schema: ProductInputSchema;
  output_schema?: ProductOutputSchema;
  metadata?: Record<string, any>;
  deleted_at?: string | null;
}

export enum ProviderProductStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  UNAVAILABLE = 'UNAVAILABLE',
  MAINTENANCE = 'MAINTENANCE',
}

export interface ProviderProductEntity extends BaseEntity {
  provider_id: string;
  product_id: string;
  provider_product_code: string;
  provider_sku: string;
  provider_name: string;
  provider_description?: string;
  status: ProviderProductStatus;
  availability_status: PPOBAvailabilityStatus;
  priority: number;
  metadata?: Record<string, any>;
  deleted_at?: string | null;
}

export enum ProviderProductPriceStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  SUPERSEDED = 'SUPERSEDED',
}

export interface ProviderProductPriceEntity extends BaseEntity {
  provider_product_id: string;
  environment: Environment;
  buy_price: number;
  currency: string;
  effective_from: string;
  effective_until?: string | null;
  status: ProviderProductPriceStatus;
  source: string;
}

export enum MarkupScope {
  GLOBAL = 'GLOBAL',
  CATEGORY = 'CATEGORY',
  PRODUCT = 'PRODUCT',
  ROLE = 'ROLE',
  MERCHANT = 'MERCHANT',
  RESELLER = 'RESELLER',
  AGENT = 'AGENT',
}

export enum MarkupType {
  FIXED = 'FIXED',
  PERCENTAGE = 'PERCENTAGE',
  TIERED = 'TIERED',
}

export interface PPOBMarkupEntity extends BaseEntity {
  scope: MarkupScope;
  scope_id?: string;
  category_id?: string;
  product_id?: string;
  role?: UserRole;
  type: MarkupType;
  value: number;
  minimum_amount?: number;
  maximum_amount?: number;
  priority: number;
  status: 'ACTIVE' | 'INACTIVE';
  effective_from: string;
  effective_until?: string | null;
}

export enum CommissionScope {
  GLOBAL = 'GLOBAL',
  CATEGORY = 'CATEGORY',
  PRODUCT = 'PRODUCT',
  ROLE = 'ROLE',
  MERCHANT = 'MERCHANT',
  RESELLER = 'RESELLER',
  AGENT = 'AGENT',
  AFFILIATE = 'AFFILIATE',
  REFERRAL = 'REFERRAL',
}

export enum CommissionType {
  FIXED = 'FIXED',
  PERCENTAGE = 'PERCENTAGE',
  TIERED = 'TIERED',
}

export interface PPOBCommissionRuleEntity extends BaseEntity {
  scope: CommissionScope;
  scope_id?: string;
  category_id?: string;
  product_id?: string;
  role?: UserRole;
  type: CommissionType;
  value: number;
  priority: number;
  status: 'ACTIVE' | 'INACTIVE';
  effective_from: string;
  effective_until?: string | null;
}

export interface PPOBPricingCalculationParams {
  product: PPOBProductEntity;
  providerPrice?: number;
  customerRole?: UserRole;
  merchantId?: string;
  resellerId?: string;
  customMarkup?: number;
  customFee?: number;
  discount?: number;
  promotionCode?: string;
  environment?: Environment;
}

export interface PPOBPriceBreakdown {
  providerCost: number;
  markup: number;
  fee: number;
  discount: number;
  sellingPrice: number;
  commission: number;
  netRevenue: number;
  appliedMarkupRuleId?: string;
  appliedCommissionRuleId?: string;
  customerVisible: {
    productPrice: number;
    adminFee: number;
    discount: number;
    totalAmount: number;
  };
}

export interface PPOBPriceSnapshot {
  provider_price: number;
  markup: number;
  fee: number;
  discount: number;
  selling_price: number;
  commission: number;
  net_revenue: number;
  calculated_at: string;
}

export enum InquiryType {
  ACCOUNT_INQUIRY = 'ACCOUNT_INQUIRY',
  BILL_INQUIRY = 'BILL_INQUIRY',
  PRODUCT_INQUIRY = 'PRODUCT_INQUIRY',
  CUSTOMER_INQUIRY = 'CUSTOMER_INQUIRY',
  SERVICE_INQUIRY = 'SERVICE_INQUIRY',
}

export enum InquiryStatus {
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  EXPIRED = 'EXPIRED',
  FAILED = 'FAILED',
}

export interface PPOBInquiryRequest {
  productSku: string;
  customerNumber: string;
  customerReference?: string;
  inquiryType?: InquiryType;
  metadata?: Record<string, any>;
  environment?: Environment;
}

export interface PPOBInquiryResult {
  success: boolean;
  inquiryId: string;
  productSku: string;
  productName: string;
  customerName?: string;
  customerNumber: string;
  billAmount: number;
  adminFee: number;
  discount: number;
  totalAmount: number;
  dueDate?: string;
  period?: string;
  status: InquiryStatus;
  expiresAt: string;
  isExpired: boolean;
  metadata?: Record<string, any>;
  priceSnapshot: PPOBPriceSnapshot;
  errorMessage?: string;
}

export interface PPOBInquiryEntity extends BaseEntity {
  inquiry_id: string;
  transaction_id?: string;
  product_id: string;
  provider_id?: string;
  request_hash: string;
  request_data: Record<string, any>;
  response_data_safe: Record<string, any>;
  customer_name?: string;
  customer_number: string;
  bill_amount: number;
  admin_fee: number;
  total_amount: number;
  due_date?: string;
  period?: string;
  status: InquiryStatus;
  expires_at: string;
}

export interface PPOBPurchaseRequest {
  inquiryId?: string;
  productSku: string;
  customerNumber: string;
  customerReference?: string;
  userId: string;
  walletId?: string;
  idempotencyKey: string;
  expectedPrice?: number;
  environment?: Environment;
  metadata?: Record<string, any>;
}

export interface PPOBPurchaseResponse {
  success: boolean;
  transactionId: string;
  receiptNumber?: string;
  providerReference?: string;
  status: 'SUCCESS' | 'FAILED' | 'PROCESSING' | 'PENDING';
  product: {
    sku: string;
    name: string;
    brand: string;
    categoryCode: string;
  };
  customer: {
    userId: string;
    number: string;
    name?: string;
  };
  amount: number;
  adminFee: number;
  totalAmount: number;
  serialNumber?: string;
  token?: string;
  message?: string;
  priceSnapshot: PPOBPriceSnapshot;
  providerCode?: string;
  failoverAttempts?: number;
  completedAt?: string;
}

export enum PPOBReceiptStatus {
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  PENDING = 'PENDING',
  REFUNDED = 'REFUNDED',
}

export interface PPOBReceiptEntity extends BaseEntity {
  transaction_id: string;
  receipt_number: string;
  customer_id: string;
  merchant_id?: string;
  product_id: string;
  product_name: string;
  sku: string;
  customer_reference: string;
  amount: number;
  fee: number;
  discount: number;
  total_amount: number;
  status: PPOBReceiptStatus;
  provider_reference?: string;
  serial_number?: string;
  token?: string;
  signed_token: string;
  metadata?: Record<string, any>;
  issued_at: string;
}
