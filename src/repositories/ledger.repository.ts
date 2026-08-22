import { BaseRepository } from './base.repository';
import { LedgerEntry, LedgerEntryType, LedgerReferenceType } from '../types/wallet';
import { PaginationParams, PaginationMeta } from '../types/common';

export class LedgerRepository implements BaseRepository<LedgerEntry> {
  private mockLedgers: LedgerEntry[] = [
    {
      id: 'led_01',
      walletId: 'wal_cust_01',
      transactionId: 'trx_01',
      type: LedgerEntryType.CREDIT,
      referenceType: LedgerReferenceType.DEPOSIT,
      referenceId: 'DEP-2026-001',
      amount: 2000000,
      balanceBefore: 0,
      balanceAfter: 2000000,
      description: 'Deposit Saldo via QRIS Instant',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'led_02',
      walletId: 'wal_cust_01',
      transactionId: 'trx_02',
      type: LedgerEntryType.DEBIT,
      referenceType: LedgerReferenceType.PPOB_PURCHASE,
      referenceId: 'PPOB-PLN-001',
      amount: 250000,
      balanceBefore: 2000000,
      balanceAfter: 1750000,
      description: 'Pembelian Token PLN Prabayar 250.000',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  async findById(id: string): Promise<LedgerEntry | null> {
    return this.mockLedgers.find((l) => l.id === id) || null;
  }

  async findByWalletId(walletId: string, params?: PaginationParams): Promise<{ data: LedgerEntry[]; meta: PaginationMeta }> {
    const list = this.mockLedgers.filter((l) => l.walletId === walletId);
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = list.length;

    return {
      data: list.slice((page - 1) * limit, page * limit),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    };
  }

  async findMany(params?: PaginationParams): Promise<{ data: LedgerEntry[]; meta: PaginationMeta }> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = this.mockLedgers.length;
    return {
      data: this.mockLedgers.slice((page - 1) * limit, page * limit),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    };
  }

  async create(entity: Omit<LedgerEntry, 'id' | 'createdAt' | 'updatedAt'>): Promise<LedgerEntry> {
    const newEntry: LedgerEntry = {
      ...entity,
      id: `led_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockLedgers.unshift(newEntry);
    return newEntry;
  }

  async update(): Promise<LedgerEntry> {
    throw new Error('FINANCIAL RULE VIOLATION: Ledger entries are immutable and cannot be updated.');
  }

  async delete(): Promise<boolean> {
    throw new Error('FINANCIAL RULE VIOLATION: Ledger entries are immutable and cannot be deleted.');
  }
}

export const ledgerRepository = new LedgerRepository();
