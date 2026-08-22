import { BaseEntity } from './common';

export enum WalletStatus {
  ACTIVE = 'ACTIVE',
  FROZEN = 'FROZEN',
  SUSPENDED = 'SUSPENDED',
}

export interface Wallet extends BaseEntity {
  userId: string;
  currency: string;
  balance: number;
  pendingBalance: number;
  lockedBalance: number;
  status: WalletStatus;
}

export enum LedgerEntryType {
  DEBIT = 'DEBIT',
  CREDIT = 'CREDIT',
}

export enum LedgerReferenceType {
  DEPOSIT = 'DEPOSIT',
  PPOB_PURCHASE = 'PPOB_PURCHASE',
  PAYMENT_GATEWAY_RECEIPT = 'PAYMENT_GATEWAY_RECEIPT',
  TRAVEL_BOOKING = 'TRAVEL_BOOKING',
  REFUND = 'REFUND',
  CASHBACK = 'CASHBACK',
  COMMISSION = 'COMMISSION',
  FEE = 'FEE',
  ADJUSTMENT = 'ADJUSTMENT',
  SETTLEMENT = 'SETTLEMENT',
}

export interface LedgerEntry extends BaseEntity {
  walletId: string;
  transactionId?: string;
  type: LedgerEntryType;
  referenceType: LedgerReferenceType;
  referenceId: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  metadata?: Record<string, unknown>;
}
