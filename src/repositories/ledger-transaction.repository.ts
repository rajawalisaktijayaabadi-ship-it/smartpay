import { BaseRepository } from './base.repository';
import {
  LedgerTransaction,
  JournalType,
  JournalStatus,
} from '../types/double-entry';
import { PaginationParams, PaginationMeta } from '../types/common';

export class LedgerTransactionRepository implements BaseRepository<LedgerTransaction> {
  private transactions: Map<string, LedgerTransaction> = new Map();
  private numberIndex: Map<string, string> = new Map(); // transactionNumber -> id
  private journalIndex: Map<string, string> = new Map(); // journalId -> id
  private idempotencyIndex: Map<string, string> = new Map(); // idempotencyKey -> id
  private seq = 100;

  constructor() {
    this.seedInitial();
  }

  private seedInitial(): void {
    const seeds: Array<Omit<LedgerTransaction, 'id' | 'createdAt'>> = [
      {
        journalId: 'jnl_jnl_2026_000101',
        transactionNumber: 'LTX-2026-000101',
        transactionType: JournalType.DEPOSIT,
        referenceType: 'DEPOSIT',
        referenceId: 'DEP-2026-001',
        currency: 'IDR',
        totalAmount: 2000000,
        status: JournalStatus.POSTED,
        idempotencyKey: 'idem_ltx_dep_001',
        postedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
      {
        journalId: 'jnl_jnl_2026_000102',
        transactionNumber: 'LTX-2026-000102',
        transactionType: JournalType.PAYMENT,
        referenceType: 'PPOB_PURCHASE',
        referenceId: 'PPOB-PLN-001',
        currency: 'IDR',
        totalAmount: 250000,
        status: JournalStatus.POSTED,
        idempotencyKey: 'idem_ltx_ppob_001',
        postedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        journalId: 'jnl_jnl_2026_000103',
        transactionNumber: 'LTX-2026-000103',
        transactionType: JournalType.COMMISSION,
        referenceType: 'COMMISSION',
        referenceId: 'COM-2026-001',
        currency: 'IDR',
        totalAmount: 15000,
        status: JournalStatus.POSTED,
        idempotencyKey: 'idem_ltx_com_001',
        postedAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ];

    seeds.forEach(t => {
      const id = `ltx_${t.transactionNumber.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      const entity: LedgerTransaction = {
        ...t,
        id,
        createdAt: t.postedAt || new Date().toISOString(),
      };
      this.transactions.set(id, entity);
      this.numberIndex.set(t.transactionNumber, id);
      this.journalIndex.set(t.journalId, id);
      this.idempotencyIndex.set(t.idempotencyKey, id);
    });
  }

  generateTransactionNumber(): string {
    this.seq += 1;
    const year = new Date().getFullYear();
    const pad = String(this.seq).padStart(6, '0');
    return `LTX-${year}-${pad}`;
  }

  async findById(id: string): Promise<LedgerTransaction | null> {
    const item = this.transactions.get(id);
    return item ? { ...item } : null;
  }

  async findByTransactionNumber(num: string): Promise<LedgerTransaction | null> {
    const id = this.numberIndex.get(num);
    if (!id) return null;
    return this.findById(id);
  }

  async findByJournalId(journalId: string): Promise<LedgerTransaction | null> {
    const id = this.journalIndex.get(journalId);
    if (!id) return null;
    return this.findById(id);
  }

  async findByIdempotencyKey(key: string): Promise<LedgerTransaction | null> {
    const id = this.idempotencyIndex.get(key);
    if (!id) return null;
    return this.findById(id);
  }

  async create(data: Omit<LedgerTransaction, 'id' | 'createdAt'>): Promise<LedgerTransaction> {
    if (this.idempotencyIndex.has(data.idempotencyKey)) {
      const existingId = this.idempotencyIndex.get(data.idempotencyKey)!;
      return this.transactions.get(existingId)!;
    }

    const id = `ltx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const entity: LedgerTransaction = {
      ...data,
      id,
      createdAt: now,
    };

    this.transactions.set(id, entity);
    this.numberIndex.set(data.transactionNumber, id);
    this.journalIndex.set(data.journalId, id);
    this.idempotencyIndex.set(data.idempotencyKey, id);

    return { ...entity };
  }

  async update(id: string, data: Partial<LedgerTransaction>): Promise<LedgerTransaction> {
    const existing = this.transactions.get(id);
    if (!existing) {
      throw new Error(`Ledger transaction '${id}' not found`);
    }

    const updated: LedgerTransaction = {
      ...existing,
      ...data,
    };

    this.transactions.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    throw new Error('IMMUTABLE_LEDGER_VIOLATION: Cannot delete posted ledger transaction');
  }

  async findAll(params?: PaginationParams & {
    transactionType?: JournalType;
    referenceType?: string;
    referenceId?: string;
  }): Promise<{ data: LedgerTransaction[]; meta: PaginationMeta }> {
    let list = Array.from(this.transactions.values());

    if (params?.transactionType) {
      list = list.filter(t => t.transactionType === params.transactionType);
    }
    if (params?.referenceType) {
      list = list.filter(t => t.referenceType === params.referenceType);
    }
    if (params?.referenceId) {
      list = list.filter(t => t.referenceId === params.referenceId);
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = list.length;
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const offset = (page - 1) * limit;
    const paginated = list.slice(offset, offset + limit);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data: paginated.map(t => ({ ...t })),
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async findMany(params?: PaginationParams): Promise<{ data: LedgerTransaction[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }
}

export const ledgerTransactionRepository = new LedgerTransactionRepository();
