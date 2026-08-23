import { BaseEntity } from './common';
import {
  FinancialAccountType,
  FinancialAccount,
  LedgerEntry,
  LedgerTransaction,
} from './double-entry';

/**
 * Wallet Lifecycle Status
 */
export enum WalletStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  LOCKED = 'LOCKED',
  SUSPENDED = 'SUSPENDED',
  CLOSED = 'CLOSED',
}

/**
 * Core Wallet Entity
 * Note: availableBalance, pendingBalance, and holdBalance are deterministic integer minor units (e.g. Rupiah).
 * Total Wallet Position = availableBalance + pendingBalance + holdBalance.
 * Ledger is the immutable Source of Truth; Wallet balances are verified projections.
 */
export interface Wallet extends BaseEntity {
  userId: string;
  currency: string;
  status: WalletStatus;
  availableBalance: number;
  pendingBalance: number;
  holdBalance: number;
  /** Backwards compatibility alias for available balance */
  balance?: number;
  lockedBalance?: number;
}

export enum LedgerDirection {
  CREDIT = 'CREDIT',
  DEBIT = 'DEBIT',
}

export enum LedgerStatus {
  PENDING = 'PENDING',
  POSTED = 'POSTED',
  REVERSED = 'REVERSED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum LedgerReferenceType {
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
  PPOB_PURCHASE = 'PPOB_PURCHASE',
  PAYMENT_GATEWAY_RECEIPT = 'PAYMENT_GATEWAY_RECEIPT',
  TRAVEL_BOOKING = 'TRAVEL_BOOKING',
  REFUND = 'REFUND',
  CASHBACK = 'CASHBACK',
  COMMISSION = 'COMMISSION',
  FEE = 'FEE',
  ADJUSTMENT = 'ADJUSTMENT',
  SETTLEMENT = 'SETTLEMENT',
  ESCROW_HOLD = 'ESCROW_HOLD',
  HOLD_RELEASE = 'HOLD_RELEASE',
  HOLD_CAPTURE = 'HOLD_CAPTURE',
  P2P_TRANSFER = 'P2P_TRANSFER',
}

export enum LedgerTransactionType {
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
  PAYMENT = 'PAYMENT',
  REFUND = 'REFUND',
  REVERSAL = 'REVERSAL',
  ADJUSTMENT = 'ADJUSTMENT',
  CASHBACK = 'CASHBACK',
  COMMISSION = 'COMMISSION',
  FEE = 'FEE',
  HOLD = 'HOLD',
  RELEASE = 'RELEASE',
  TRANSFER = 'TRANSFER',
}

export enum LedgerEntryType {
  CREDIT = 'CREDIT',
  DEBIT = 'DEBIT',
}

export {
  FinancialAccountType,
};

export type {
  FinancialAccount,
  LedgerEntry,
  LedgerTransaction,
};

/**
 * Deposit Engine Types
 */
export enum DepositStatus {
  INITIATED = 'INITIATED',
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
}

export interface WalletDeposit extends BaseEntity {
  walletId: string;
  userId: string;
  amount: number;
  fee: number;
  netAmount: number;
  currency: string;
  paymentMethod: string; // QRIS, VA_BCA, VA_MANDIRI, VA_BRI, VA_BNI, EWALLET_GOPAY, EWALLET_OVO, EWALLET_DANA
  paymentReference: string;
  externalReference?: string;
  status: DepositStatus;
  idempotencyKey: string;
  expiredAt: string;
  completedAt?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Withdrawal Engine Types
 */
export enum WithdrawalStatus {
  REQUESTED = 'REQUESTED',
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
}

export interface WalletWithdrawal extends BaseEntity {
  walletId: string;
  userId: string;
  amount: number;
  fee: number;
  netAmount: number;
  currency: string;
  destinationType: 'BANK_ACCOUNT' | 'EWALLET';
  destinationBank: string;
  destinationAccount: string;
  destinationName: string;
  status: WithdrawalStatus;
  idempotencyKey: string;
  holdId?: string;
  failureReason?: string;
  riskScore?: number;
  reviewerId?: string;
  reviewerNotes?: string;
  requestedAt: string;
  processedAt?: string;
  completedAt?: string;
  failedAt?: string;
}

/**
 * Wallet Hold & Escrow Types
 */
export enum HoldStatus {
  ACTIVE = 'ACTIVE',
  RELEASED = 'RELEASED',
  CAPTURED = 'CAPTURED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

export interface WalletHold extends BaseEntity {
  walletId: string;
  userId: string;
  amount: number;
  currency: string;
  referenceType: string;
  referenceId: string;
  status: HoldStatus;
  idempotencyKey: string;
  description?: string;
  expiresAt?: string;
  releasedAt?: string;
  capturedAt?: string;
}

/**
 * Maker-Checker Financial Adjustment Types
 */
export enum AdjustmentStatus {
  REQUESTED = 'REQUESTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  POSTED = 'POSTED',
  REVERSED = 'REVERSED',
}

export interface WalletAdjustment extends BaseEntity {
  walletId: string;
  userId: string;
  amount: number;
  direction: 'CREDIT' | 'DEBIT';
  reasonCode: string;
  reason: string;
  referenceId: string;
  makerUserId: string;
  makerName: string;
  checkerUserId?: string;
  checkerName?: string;
  checkerNotes?: string;
  status: AdjustmentStatus;
  idempotencyKey: string;
  ledgerTransactionId?: string;
  reviewedAt?: string;
  postedAt?: string;
}

/**
 * Cashback Engine Types
 */
export enum CashbackStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  POSTED = 'POSTED',
  REJECTED = 'REJECTED',
  EXPIRED = 'EXPIRED',
  REVERSED = 'REVERSED',
}

export interface CashbackRule extends BaseEntity {
  name: string;
  code: string;
  percentage?: number;
  fixedAmount?: number;
  maximumCashback: number;
  minimumTransaction: number;
  dailyLimit?: number;
  monthlyLimit?: number;
  campaignLimit?: number;
  startAt: string;
  endAt: string;
  eligibleProducts?: string[];
  eligibleUserRoles?: string[];
  isActive: boolean;
}

export interface CashbackTransaction extends BaseEntity {
  userId: string;
  walletId: string;
  transactionId: string;
  ruleId?: string;
  ruleCode?: string;
  grossAmount: number;
  cashbackAmount: number;
  status: CashbackStatus;
  idempotencyKey: string;
  postedAt?: string;
  expiresAt?: string;
}

/**
 * Commission Engine Types (Reseller & Agent Multi-Tier)
 */
export enum CommissionStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  POSTED = 'POSTED',
  REJECTED = 'REJECTED',
  REVERSED = 'REVERSED',
}

export interface CommissionTier {
  tier: number;
  name: string;
  minVolume: number;
  maxVolume: number;
  ratePercentage: number;
}

export interface CommissionRule extends BaseEntity {
  name: string;
  code: string;
  calculationType: 'FIXED' | 'PERCENTAGE' | 'TIERED';
  basePercentage?: number;
  fixedAmount?: number;
  tiers?: CommissionTier[];
  eligibleRole: string; // RESELLER, AGENT, MERCHANT, PARTNER
  productId?: string;
  isActive: boolean;
}

export interface CommissionTransaction extends BaseEntity {
  userId: string;
  walletId: string;
  transactionId: string;
  ruleId?: string;
  ruleCode?: string;
  baseAmount: number;
  commissionAmount: number;
  tierApplied?: number;
  status: CommissionStatus;
  idempotencyKey: string;
  postedAt?: string;
}

/**
 * Dynamic Role-Based Financial Limits
 */
export interface WalletLimits extends BaseEntity {
  role: string;
  minimumDeposit: number;
  maximumDeposit: number;
  minimumWithdrawal: number;
  maximumWithdrawal: number;
  dailyWithdrawalLimit: number;
  monthlyWithdrawalLimit: number;
  dailyTransactionLimit: number;
  singleTransactionLimit: number;
}

/**
 * Reconciliation Audit Record
 */
export interface ReconciliationLog extends BaseEntity {
  walletId: string;
  userId?: string;
  userEmail?: string;
  ledgerBalance: number;
  materializedBalance: number;
  difference: number;
  status: 'MATCH' | 'MISMATCH' | 'RESOLVED';
  notes?: string;
  checkedAt: string;
}

export interface ReconciliationReport {
  timestamp: string;
  totalWalletsChecked: number;
  matchedCount: number;
  mismatchCount: number;
  totalLedgerSum: number;
  totalMaterializedSum: number;
  totalDiscrepancy: number;
  details: ReconciliationLog[];
}

/**
 * Live Financial Engine Test Result
 */
export interface FinancialTestStepResult {
  id: string;
  name: string;
  description: string;
  passed: boolean;
  expected: string;
  actual: string;
  durationMs: number;
  error?: string;
  auditRecord?: any;
}
