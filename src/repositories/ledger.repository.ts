import { BaseRepository } from './base.repository';
import {
  LedgerEntry,
  LedgerEntryType,
  LedgerDirection,
  LedgerReferenceType,
  LedgerTransaction,
  LedgerTransactionType,
  LedgerStatus,
} from '../types/wallet';
import { PaginationParams, PaginationMeta } from '../types/common';

export class LedgerRepository implements BaseRepository<LedgerEntry> {
  private mockTransactions: LedgerTransaction[] = [
    {
      id: 'tx_init_01',
      transactionType: LedgerTransactionType.DEPOSIT,
      referenceType: 'DEPOSIT',
      referenceId: 'DEP-2026-001',
      currency: 'IDR',
      amount: 2000000,
      status: LedgerStatus.POSTED,
      idempotencyKey: 'idem_dep_001',
      description: 'Deposit Saldo via QRIS Instant',
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      completedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: 'tx_init_02',
      transactionType: LedgerTransactionType.PAYMENT,
      referenceType: 'PPOB_PURCHASE',
      referenceId: 'PPOB-PLN-001',
      currency: 'IDR',
      amount: 250000,
      status: LedgerStatus.POSTED,
      idempotencyKey: 'idem_ppob_001',
      description: 'Pembelian Token PLN Prabayar 250.000',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      completedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ];

  private mockLedgers: LedgerEntry[] = [
    {
      id: 'led_01',
      walletId: 'wal_cust_01',
      transactionId: 'tx_init_01',
      type: LedgerEntryType.CREDIT,
      direction: LedgerDirection.CREDIT,
      referenceType: LedgerReferenceType.DEPOSIT,
      referenceId: 'DEP-2026-001',
      amount: 2000000,
      currency: 'IDR',
      balanceBefore: 0,
      balanceAfter: 2000000,
      description: 'Deposit Saldo via QRIS Instant',
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: 'led_02',
      walletId: 'wal_cust_01',
      transactionId: 'tx_init_02',
      type: LedgerEntryType.DEBIT,
      direction: LedgerDirection.DEBIT,
      referenceType: LedgerReferenceType.PPOB_PURCHASE,
      referenceId: 'PPOB-PLN-001',
      amount: 250000,
      currency: 'IDR',
      balanceBefore: 2000000,
      balanceAfter: 1750000,
      description: 'Pembelian Token PLN Prabayar 250.000',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'led_03',
      walletId: 'wal_merchant_01',
      transactionId: 'tx_init_03',
      type: LedgerEntryType.CREDIT,
      direction: LedgerDirection.CREDIT,
      referenceType: LedgerReferenceType.PAYMENT_GATEWAY_RECEIPT,
      referenceId: 'PGW-INV-88912',
      amount: 45850000,
      currency: 'IDR',
      balanceBefore: 0,
      balanceAfter: 45850000,
      description: 'Settlement Pembayaran QRIS Dinamis Merchant POS',
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
    {
      id: 'led_04',
      walletId: 'wal_reseller_01',
      transactionId: 'tx_init_04',
      type: LedgerEntryType.CREDIT,
      direction: LedgerDirection.CREDIT,
      referenceType: LedgerReferenceType.COMMISSION,
      referenceId: 'COM-TIER2-9901',
      amount: 450000,
      currency: 'IDR',
      balanceBefore: 11950000,
      balanceAfter: 12400000,
      description: 'Payout Komisi Reseller Tier 2 (Volume Transaksi >10M)',
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    },
  ];

  // Idempotency cache map
  private idempotencyMap: Map<string, LedgerTransaction> = new Map();

  constructor() {
    this.mockTransactions.forEach((tx) => {
      if (tx.idempotencyKey) {
        this.idempotencyMap.set(tx.idempotencyKey, tx);
      }
    });
  }

  async findById(id: string): Promise<LedgerEntry | null> {
    return this.mockLedgers.find((l) => l.id === id) || null;
  }

  async findByWalletId(
    walletId: string,
    params?: PaginationParams & { direction?: 'CREDIT' | 'DEBIT'; referenceType?: string }
  ): Promise<{ data: LedgerEntry[]; meta: PaginationMeta }> {
    let list = this.mockLedgers.filter((l) => l.walletId === walletId);
    if (params?.direction) {
      list = list.filter((l) => l.type === params.direction || l.direction === params.direction);
    }
    if (params?.referenceType && params.referenceType !== 'ALL') {
      list = list.filter((l) => l.referenceType === params.referenceType);
    }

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

  async getAllEntries(): Promise<LedgerEntry[]> {
    return [...this.mockLedgers];
  }

  async getEntriesForWallet(walletId: string): Promise<LedgerEntry[]> {
    return this.mockLedgers.filter((l) => l.walletId === walletId);
  }

  async create(entity: Omit<LedgerEntry, 'id' | 'createdAt'>): Promise<LedgerEntry> {
    const newEntry: LedgerEntry = {
      ...entity,
      id: `led_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type: entity.type || LedgerEntryType.CREDIT,
      direction: (entity.direction || entity.type) as LedgerDirection,
      amount: Math.round(entity.amount),
      balanceBefore: Math.round(entity.balanceBefore),
      balanceAfter: Math.round(entity.balanceAfter),
      currency: entity.currency || 'IDR',
      createdAt: new Date().toISOString(),
    };
    this.mockLedgers.unshift(newEntry);
    return newEntry;
  }

  async findTransactionByIdempotencyKey(key: string): Promise<LedgerTransaction | null> {
    return this.idempotencyMap.get(key) || null;
  }

  async createTransaction(tx: Omit<LedgerTransaction, 'id' | 'createdAt'>): Promise<LedgerTransaction> {
    if (this.idempotencyMap.has(tx.idempotencyKey)) {
      throw new Error(`IDEMPOTENCY_CONFLICT: Transaction with key '${tx.idempotencyKey}' already processed.`);
    }

    const newTx: LedgerTransaction = {
      ...tx,
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      amount: Math.round(tx.amount),
      status: tx.status || LedgerStatus.POSTED,
      createdAt: new Date().toISOString(),
      completedAt: tx.completedAt || new Date().toISOString(),
    };

    this.mockTransactions.unshift(newTx);
    this.idempotencyMap.set(tx.idempotencyKey, newTx);
    return newTx;
  }

  async calculateWalletLedgerBalance(walletId: string): Promise<number> {
    const entries = this.mockLedgers.filter((l) => l.walletId === walletId);
    let calculated = 0;
    // Walk forward chronologically
    const sorted = [...entries].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    for (const entry of sorted) {
      if (entry.type === LedgerEntryType.CREDIT || entry.direction === LedgerDirection.CREDIT) {
        calculated += entry.amount;
      } else {
        calculated -= entry.amount;
      }
    }
    return calculated;
  }

  async update(): Promise<LedgerEntry> {
    throw new Error('FINANCIAL RULE VIOLATION: Ledger entries are immutable and cannot be updated.');
  }

  async delete(): Promise<boolean> {
    throw new Error('FINANCIAL RULE VIOLATION: Ledger entries are immutable and cannot be deleted.');
  }
}

export const ledgerRepository = new LedgerRepository();
