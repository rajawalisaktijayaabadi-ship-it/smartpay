import { BaseRepository } from './base.repository';
import {
  Journal,
  JournalType,
  JournalStatus,
} from '../types/double-entry';
import { PaginationParams, PaginationMeta } from '../types/common';

export class JournalRepository implements BaseRepository<Journal> {
  private journals: Map<string, Journal> = new Map();
  private numberIndex: Map<string, string> = new Map(); // journalNumber -> id
  private idempotencyIndex: Map<string, string> = new Map(); // idempotencyKey -> id
  private sequenceCounter = 100;

  constructor() {
    this.seedInitialJournals();
  }

  private seedInitialJournals(): void {
    const seeds: Array<Omit<Journal, 'id' | 'createdAt'>> = [
      {
        journalNumber: 'JNL-2026-000101',
        journalType: JournalType.DEPOSIT,
        referenceType: 'DEPOSIT',
        referenceId: 'DEP-2026-001',
        description: 'Customer Top-Up via QRIS Instant Settlement',
        currency: 'IDR',
        status: JournalStatus.POSTED,
        idempotencyKey: 'idem_jnl_dep_001',
        createdBy: 'SYSTEM',
        postedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
        totalDebit: 2000000,
        totalCredit: 2000000,
      },
      {
        journalNumber: 'JNL-2026-000102',
        journalType: JournalType.PAYMENT,
        referenceType: 'PPOB_PURCHASE',
        referenceId: 'PPOB-PLN-001',
        description: 'Pembelian Token PLN Prabayar 250.000',
        currency: 'IDR',
        status: JournalStatus.POSTED,
        idempotencyKey: 'idem_jnl_ppob_001',
        createdBy: 'usr_cust_01',
        postedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        totalDebit: 250000,
        totalCredit: 250000,
      },
      {
        journalNumber: 'JNL-2026-000103',
        journalType: JournalType.COMMISSION,
        referenceType: 'COMMISSION',
        referenceId: 'COM-2026-001',
        description: 'Multi-Tier Reseller Commission Distribution',
        currency: 'IDR',
        status: JournalStatus.POSTED,
        idempotencyKey: 'idem_jnl_com_001',
        createdBy: 'SYSTEM',
        postedAt: new Date(Date.now() - 86400000).toISOString(),
        totalDebit: 15000,
        totalCredit: 15000,
      },
    ];

    seeds.forEach(j => {
      const id = `jnl_${j.journalNumber.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      const now = j.postedAt || new Date().toISOString();
      const entity: Journal = {
        ...j,
        id,
        createdAt: now,
      };
      this.journals.set(id, entity);
      this.numberIndex.set(j.journalNumber, id);
      this.idempotencyIndex.set(j.idempotencyKey, id);
    });
  }

  generateJournalNumber(type: JournalType): string {
    this.sequenceCounter += 1;
    const year = new Date().getFullYear();
    const padSeq = String(this.sequenceCounter).padStart(6, '0');
    return `JNL-${year}-${padSeq}`;
  }

  async findById(id: string): Promise<Journal | null> {
    const item = this.journals.get(id);
    return item ? { ...item } : null;
  }

  async findByJournalNumber(num: string): Promise<Journal | null> {
    const id = this.numberIndex.get(num);
    if (!id) return null;
    return this.findById(id);
  }

  async findByIdempotencyKey(key: string): Promise<Journal | null> {
    const id = this.idempotencyIndex.get(key);
    if (!id) return null;
    return this.findById(id);
  }

  async create(data: Omit<Journal, 'id' | 'createdAt'>): Promise<Journal> {
    if (this.idempotencyIndex.has(data.idempotencyKey)) {
      const existingId = this.idempotencyIndex.get(data.idempotencyKey)!;
      return this.journals.get(existingId)!;
    }

    const id = `jnl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const entity: Journal = {
      ...data,
      id,
      createdAt: now,
    };

    this.journals.set(id, entity);
    this.numberIndex.set(data.journalNumber, id);
    this.idempotencyIndex.set(data.idempotencyKey, id);

    return { ...entity };
  }

  async update(id: string, data: Partial<Journal>): Promise<Journal> {
    const existing = this.journals.get(id);
    if (!existing) {
      throw new Error(`Journal '${id}' not found`);
    }

    // Protection: do not allow modifying critical details if already POSTED unless setting reversal metadata
    if (existing.status === JournalStatus.POSTED && data.status !== JournalStatus.REVERSED && !data.reversalJournalId) {
      if (data.totalDebit !== undefined || data.totalCredit !== undefined || data.journalType !== undefined) {
        throw new Error('IMMUTABLE_LEDGER_VIOLATION: Cannot modify financial attributes of posted journal');
      }
    }

    const updated: Journal = {
      ...existing,
      ...data,
    };

    this.journals.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    const existing = this.journals.get(id);
    if (existing && existing.status === JournalStatus.POSTED) {
      throw new Error('IMMUTABLE_LEDGER_VIOLATION: Cannot delete posted journal');
    }
    if (existing) {
      this.numberIndex.delete(existing.journalNumber);
      this.idempotencyIndex.delete(existing.idempotencyKey);
    }
    return this.journals.delete(id);
  }

  async findAll(params?: PaginationParams & {
    journalType?: JournalType;
    status?: JournalStatus;
    referenceType?: string;
    referenceId?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
  }): Promise<{ data: Journal[]; meta: PaginationMeta }> {
    let list = Array.from(this.journals.values());

    if (params?.journalType) {
      list = list.filter(j => j.journalType === params.journalType);
    }
    if (params?.status) {
      list = list.filter(j => j.status === params.status);
    }
    if (params?.referenceType) {
      list = list.filter(j => j.referenceType === params.referenceType);
    }
    if (params?.referenceId) {
      list = list.filter(j => j.referenceId === params.referenceId);
    }
    if (params?.dateFrom) {
      list = list.filter(j => new Date(j.createdAt) >= new Date(params.dateFrom!));
    }
    if (params?.dateTo) {
      list = list.filter(j => new Date(j.createdAt) <= new Date(params.dateTo!));
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(j =>
        j.journalNumber.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q) ||
        j.referenceId.toLowerCase().includes(q) ||
        j.idempotencyKey.toLowerCase().includes(q)
      );
    }

    // Sort descending by creation date
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = list.length;
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const offset = (page - 1) * limit;
    const paginated = list.slice(offset, offset + limit);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data: paginated.map(j => ({ ...j })),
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

  async findMany(params?: PaginationParams): Promise<{ data: Journal[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }
}

export const journalRepository = new JournalRepository();
