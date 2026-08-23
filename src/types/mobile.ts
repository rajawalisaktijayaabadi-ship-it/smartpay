import { BaseEntity } from './common';
import { PPOBPriceSnapshot } from './ppob';
import { Environment } from './provider-gateway';

export enum MobileOperatorStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
}

export interface MobileOperatorEntity extends BaseEntity {
  code: string; // e.g. 'TSEL', 'ISAT', 'XL', 'AXIS', 'TRI', 'SMART'
  name: string; // e.g. 'Telkomsel', 'Indosat Ooredoo', 'XL Axiata'
  short_name: string; // 'Telkomsel'
  logo: string; // Logo URL or SVG icon identifier
  icon: string; // Lucide icon or vector slug
  brand_color: string; // Hex color, e.g. '#E11D48', '#F59E0B'
  country_code: string; // 'ID'
  status: MobileOperatorStatus;
  sort_order: number;
  metadata?: {
    ussd_check_balance?: string;
    customer_service_number?: string;
    portal_url?: string;
    supported_types?: string[];
    [key: string]: any;
  };
  deleted_at?: string | null;
}

export enum PrefixType {
  STANDARD = 'STANDARD',
  POSTPAID = 'POSTPAID',
  PREPAID = 'PREPAID',
  SPECIAL = 'SPECIAL',
}

export interface MobileOperatorPrefixEntity extends BaseEntity {
  operator_id: string;
  prefix: string; // e.g. '0812', '0813', '0857', '0896', '0881'
  prefix_type: PrefixType;
  status: 'ACTIVE' | 'INACTIVE';
  notes?: string;
}

export type MobilePrefixEntity = MobileOperatorPrefixEntity;

export enum MobileDetectionConfidence {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
  UNKNOWN = 'UNKNOWN',
}

export interface OperatorDetectionResult {
  normalizedNumber: string; // '6281234567890'
  displayFormattedNumber: string; // '0812 3456 7890'
  rawInput: string;
  operatorId?: string;
  operatorCode?: string;
  operatorName?: string;
  operator?: MobileOperatorEntity;
  confidence: MobileDetectionConfidence;
  detectionMethod: 'PREFIX_DATABASE' | 'FALLBACK_RULE' | 'MANUAL_OVERRIDE' | 'NONE';
  matchedPrefix?: string;
  isValid: boolean;
  validationError?: string;
}

export enum MobileProductType {
  PULSA = 'PULSA',
  DATA = 'DATA',
  COMBO = 'COMBO',
  VOICE = 'VOICE',
  SMS = 'SMS',
  ROAMING = 'ROAMING',
  DIGITAL = 'DIGITAL',
}

export enum MobilePackageCategory {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  UNLIMITED = 'UNLIMITED',
  COMBO = 'COMBO',
  STREAMING = 'STREAMING',
  SOCIAL_MEDIA = 'SOCIAL_MEDIA',
  GAMING = 'GAMING',
  ROAMING = 'ROAMING',
}

export interface MobileComboComponent {
  type: 'INTERNET' | 'VOICE' | 'SMS' | 'STREAMING' | 'SOCIAL' | 'CALL_ALL_OPERATOR';
  quotaValue: string; // '10GB', '100 Menit', '200 SMS'
  description: string;
}

export interface MobileDataMetadata {
  quota?: string; // '10GB'
  quota_bytes?: number; // for exact sorting
  validity_days?: number; // 30
  package_category?: MobilePackageCategory;
  benefits?: string[];
  terms?: string[];
  components?: MobileComboComponent[];
  popular_score?: number;
  purchase_count?: number;
  success_count?: number;
  is_recommended?: boolean;
  is_promo?: boolean;
  promo_tag?: string;
  bonus?: string;
}

export interface FavoriteMobileNumberEntity extends BaseEntity {
  user_id: string;
  phone_number: string; // Normalized '6281234567890'
  label: string; // 'Budi', 'Istri', 'Kantor'
  operator_id: string;
  is_default: boolean;
  deleted_at?: string | null;
}

export interface RecentMobileNumberEntity {
  id: string;
  user_id: string;
  phone_number: string; // Normalized
  operator_id: string;
  last_product_id?: string;
  last_sku?: string;
  last_product_name?: string;
  last_amount?: number;
  last_used_at: string;
  usage_count: number;
}

export enum MobilePromotionType {
  FIXED_DISCOUNT = 'FIXED_DISCOUNT',
  PERCENTAGE_DISCOUNT = 'PERCENTAGE_DISCOUNT',
  CASHBACK = 'CASHBACK',
  BUNDLE = 'BUNDLE',
}

export interface MobilePromotionEntity extends BaseEntity {
  code: string;
  name: string;
  description?: string;
  type: MobilePromotionType;
  discount_value: number; // nominal or percentage
  max_discount_amount?: number;
  min_purchase_amount: number;
  cashback_value?: number;
  max_cashback_amount?: number;
  eligible_operators?: string[]; // operator codes or IDs, or ['*']
  eligible_product_types?: MobileProductType[];
  eligible_skus?: string[];
  eligible_customer_roles?: string[];
  start_date: string;
  end_date: string;
  quota_total: number;
  quota_used: number;
  user_limit: number;
  allow_stacking: boolean;
  priority: number;
  is_active: boolean;
  status: 'ACTIVE' | 'EXPIRED' | 'DEPLETED' | 'PAUSED';
}

export interface MobilePromotionUsageEntity extends BaseEntity {
  promotion_id: string;
  user_id: string;
  transaction_id: string;
  discount_amount: number;
  cashback_amount: number;
  used_at: string;
}

export enum CashbackStatus {
  PENDING = 'PENDING',
  AVAILABLE = 'AVAILABLE',
  EXPIRED = 'EXPIRED',
  REVERSED = 'REVERSED',
  CANCELLED = 'CANCELLED',
}

export interface CashbackEntity extends BaseEntity {
  user_id: string;
  transaction_id: string;
  promotion_id?: string;
  amount: number;
  status: CashbackStatus;
  expires_at: string;
  awarded_at?: string;
  reversed_at?: string;
  reversal_reason?: string;
  ledger_id?: string;
  metadata?: Record<string, any>;
}

export interface CashbackCampaignEntity extends BaseEntity {
  name: string;
  is_active: boolean;
  percentage?: number;
  fixed_amount?: number;
  max_cashback: number;
  min_purchase: number;
  eligible_operators?: string[];
  eligible_product_types?: MobileProductType[];
  user_limit: number;
  validity_days: number;
  start_date: string;
  end_date: string;
}

export interface MobilePurchaseRequest {
  phone_number: string;
  sku: string;
  user_id: string;
  operator_id?: string;
  promo_code?: string;
  idempotency_key?: string;
  expected_price?: number;
  pin?: string;
  environment?: Environment;
}

export interface MobilePurchaseResult {
  success: boolean;
  transaction_id: string;
  receipt_number: string;
  phone_number: string;
  masked_phone_number: string;
  operator_id: string;
  operator_name: string;
  operator_code: string;
  product_name: string;
  sku: string;
  product_type: MobileProductType;
  quota_info?: string;
  validity_days?: number;
  price_breakdown: {
    provider_cost: number;
    markup: number;
    admin_fee: number;
    discount: number;
    promo_discount: number;
    cashback_earned: number;
    total_paid: number;
  };
  price_snapshot: PPOBPriceSnapshot;
  serial_number?: string;
  provider_code: string;
  failover_attempts: number;
  status: 'SUCCESS' | 'FAILED' | 'PROCESSING';
  completed_at: string;
  message: string;
}

export interface MobileDataAdvisor {
  recommendPackages(params: {
    userId: string;
    operatorCode: string;
    pastPurchases?: RecentMobileNumberEntity[];
  }): Promise<{
    headline: string;
    suggestedSku: string;
    reasoning: string;
    savingsNote: string;
  }>;
}
