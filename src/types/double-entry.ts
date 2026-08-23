import { BaseEntity } from './common';

/**
 * Account Types according to Standard Double-Entry Accounting
 */
export enum FinancialAccountType {
  ASSET = 'ASSET',         // Normal balance: DEBIT (Cash, Bank, Clearing)
  LIABILITY = 'LIABILITY', // Normal balance: CREDIT (User Wallets, Payables)
  EQUITY = 'EQUITY',       // Normal balance: CREDIT (Retained Earnings, Capital)
  REVENUE = 'REVENUE',     // Normal balance: CREDIT (Fees, Merchant Commission)
  EXPENSE = 'EXPENSE',     // Normal balance: DEBIT (Cashback, Reseller Commission, Gateway Costs)
}

export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  LOCKED = 'LOCKED',
  CLOSED = 'CLOSED',
}

export enum OwnerType {
  SYSTEM = 'SYSTEM',
  WALLET = 'WALLET',
  USER = 'USER',
  MERCHANT = 'MERCHANT',
  PROVIDER = 'PROVIDER',
}

/**
 * Standard System Account Codes (Chart of Accounts)
 */
export enum SystemAccountCode {
  CASH = '1000',
  BANK = '1100',
  PAYMENT_CLEARING = '1200',
  USER_WALLET = '2000',
  PROVIDER_PAYABLE = '2100',
  MERCHANT_PAYABLE = '2200',
  COMMISSION_PAYABLE = '2300',
  REFUND_PAYABLE = '2400',
  EQUITY_RETAINED = '3000',
  PLATFORM_REVENUE = '4000',
  FEE_REVENUE = '4100',
  CASHBACK_EXPENSE = '5000',
  COMMISSION_EXPENSE = '5100',
  SUSPENSE = '9999',
}

/**
 * Financial Account Entity
 */
export interface FinancialAccount extends BaseEntity {
  accountCode?: string;
  code?: string;
  accountName?: string;
  name?: string;
  accountType: FinancialAccountType;
  ownerType?: OwnerType;
  ownerId?: string;
  currency: string;
  status?: AccountStatus;
  parentAccountId?: string;
  balance: number; // Projected balance in minor units (Rupiah)
  description?: string;
}

/**
 * Materialized Account Balance Projection
 */
export interface AccountBalanceProjection extends BaseEntity {
  financialAccountId: string;
  currency: string;
  balance: number;
  lastLedgerEntryId?: string;
}

/**
 * Accounting Period Entity
 */
export enum AccountingPeriodStatus {
  OPEN = 'OPEN',
  CLOSING = 'CLOSING',
  CLOSED = 'CLOSED',
}

export interface AccountingPeriod extends BaseEntity {
  periodName: string;
  startDate: string;
  endDate: string;
  status: AccountingPeriodStatus;
  closedAt?: string;
  closedBy?: string;
}

/**
 * Journal Lifecycle & Classification
 */
export enum JournalType {
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
  PAYMENT = 'PAYMENT',
  REFUND = 'REFUND',
  TRANSFER = 'TRANSFER',
  COMMISSION = 'COMMISSION',
  CASHBACK = 'CASHBACK',
  FEE = 'FEE',
  ADJUSTMENT = 'ADJUSTMENT',
  REVERSAL = 'REVERSAL',
  SETTLEMENT = 'SETTLEMENT',
  RECONCILIATION = 'RECONCILIATION',
}

export enum JournalStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  POSTED = 'POSTED',
  REVERSED = 'REVERSED',
  VOID = 'VOID',
  FAILED = 'FAILED',
}

export interface Journal extends BaseEntity {
  journalNumber: string;
  journalType: JournalType;
  referenceType: string;
  referenceId: string;
  description: string;
  currency: string;
  status: JournalStatus;
  idempotencyKey: string;
  createdBy: string;
  postedAt?: string;
  reversedAt?: string;
  originalJournalId?: string;
  reversalJournalId?: string;
  metadata?: Record<string, unknown>;
  entries?: LedgerEntry[];
  totalDebit?: number;
  totalCredit?: number;
}

/**
 * Ledger Transaction (Header for Journal Execution)
 */
export interface LedgerTransaction extends BaseEntity {
  journalId?: string;
  transactionNumber?: string;
  transactionType: JournalType | string;
  referenceType: string;
  referenceId: string;
  currency: string;
  totalAmount?: number;
  amount?: number;
  status: JournalStatus | string;
  idempotencyKey: string;
  postedAt?: string;
  completedAt?: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Debit / Credit Entry Type
 */
export enum EntryType {
  DEBIT = 'DEBIT',
  CREDIT = 'CREDIT',
}

export enum LedgerDirection {
  DEBIT = 'DEBIT',
  CREDIT = 'CREDIT',
}

/**
 * Immutable Ledger Entry (Source of Truth Line Item)
 */
export interface LedgerEntry extends BaseEntity {
  ledgerTransactionId?: string;
  transactionId?: string;
  journalId?: string;
  financialAccountId?: string;
  accountId?: string;
  walletId?: string;
  accountCode?: string;
  accountName?: string;
  accountType?: FinancialAccountType;
  entryType?: EntryType | 'DEBIT' | 'CREDIT';
  type?: 'DEBIT' | 'CREDIT' | string;
  direction?: 'DEBIT' | 'CREDIT' | LedgerDirection | string;
  amount: number; // Positive integer minor units
  currency: string;
  sequence?: number;
  balanceBefore?: number;
  balanceAfter?: number;
  referenceType?: string;
  referenceId?: string;
  description: string;
  metadata?: Record<string, unknown>;
}

/**
 * Payload for Posting a Journal
 */
export interface PostJournalEntryDraft {
  accountCodeOrId: string;
  entryType: EntryType;
  amount: number;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface PostJournalInput {
  journalType: JournalType;
  referenceType: string;
  referenceId: string;
  description: string;
  currency?: string;
  idempotencyKey: string;
  createdBy: string;
  actorRole?: string;
  sourceChannel?: 'WEB' | 'MOBILE' | 'API' | 'ADMIN' | 'SYSTEM' | 'WEBHOOK' | 'CRON';
  entries: PostJournalEntryDraft[];
  metadata?: Record<string, unknown>;
}

/**
 * Reversal Input & Output
 */
export interface ReverseJournalInput {
  originalJournalId: string;
  reason: string;
  reversedBy: string;
  idempotencyKey: string;
  partialAmount?: number;
}

/**
 * Adjustment Maker-Checker Workflow
 */
export enum AdjustmentReasonCode {
  RECONCILIATION_CORRECTION = 'RECONCILIATION_CORRECTION',
  GATEWAY_DISCREPANCY = 'GATEWAY_DISCREPANCY',
  FRAUD_CHARGEBACK = 'FRAUD_CHARGEBACK',
  OPERATIONAL_MISTAKE = 'OPERATIONAL_MISTAKE',
  MANUAL_GOODWILL = 'MANUAL_GOODWILL',
  FRAUD_DISPUTE_RESOLUTION = 'FRAUD_DISPUTE_RESOLUTION',
  COURTESY_CREDIT = 'COURTESY_CREDIT',
  SYSTEM_GLITCH_REFUND = 'SYSTEM_GLITCH_REFUND',
}

export type DoubleEntryAdjustment = DoubleEntryAdjustmentRequest;

export interface DoubleEntryAdjustmentRequest {
  id: string;
  adjustmentNumber: string;
  sourceAccountCode: string;
  targetAccountCode: string;
  amount: number;
  currency: string;
  reasonCode: AdjustmentReasonCode;
  reason: string;
  referenceId: string;
  makerUserId: string;
  makerName: string;
  checkerUserId?: string;
  checkerName?: string;
  status: 'REQUESTED' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'POSTED';
  journalId?: string;
  createdAt: string;
  approvedAt?: string;
}

/**
 * Reconciliation Verification Result
 */
export interface AccountReconciliationCheck {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: FinancialAccountType;
  totalDebits: number;
  totalCredits: number;
  calculatedBalance: number;
  projectedBalance: number;
  difference: number;
  status: 'MATCHED' | 'MISMATCHED' | 'PENDING_REVIEW' | 'RESOLVED';
  lastEntryDate?: string;
}

export interface DoubleEntryReconciliationReport {
  timestamp: string;
  totalAccountsChecked: number;
  matchedCount: number;
  mismatchCount: number;
  totalSystemDebits: number;
  totalSystemCredits: number;
  isTrialBalanceBalanced: boolean;
  totalTrialBalanceDifference: number;
  accounts: AccountReconciliationCheck[];
}

/**
 * Financial Test Assertion Results
 */
export interface DoubleEntryTestResult {
  id: string;
  scenario: string;
  category: 'ARITHMETIC' | 'DOUBLE_ENTRY_BALANCE' | 'IMMUTABILITY' | 'REVERSAL' | 'CONCURRENCY' | 'IDEMPOTENCY' | 'MAKER_CHECKER' | 'RECONCILIATION';
  description: string;
  passed: boolean;
  expected: string;
  actual: string;
  durationMs: number;
  details?: Record<string, unknown>;
}
