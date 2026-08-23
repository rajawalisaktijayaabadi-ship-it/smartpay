import { BaseRepository } from './base.repository';
import { AccountBalanceProjection } from '../types/double-entry';
import { PaginationParams, PaginationMeta } from '../types/common';

export class AccountBalanceRepository implements BaseRepository<AccountBalanceProjection> {
  private projections: Map<string, AccountBalanceProjection> = new Map(); // id -> projection
  private accountIndex: Map<string, string> = new Map(); // financialAccountId -> id

  async findById(id: string): Promise<AccountBalanceProjection | null> {
    const item = this.projections.get(id);
    return item ? { ...item } : null;
  }

  async findByAccountId(financialAccountId: string): Promise<AccountBalanceProjection | null> {
    const id = this.accountIndex.get(financialAccountId);
    if (!id) return null;
    return this.findById(id);
  }

  async create(data: Omit<AccountBalanceProjection, 'id' | 'createdAt'>): Promise<AccountBalanceProjection> {
    const id = `bal_proj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    const entity: AccountBalanceProjection = {
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.projections.set(id, entity);
    this.accountIndex.set(data.financialAccountId, id);
    return { ...entity };
  }

  async upsert(financialAccountId: string, balance: number, currency = 'IDR', lastLedgerEntryId?: string): Promise<AccountBalanceProjection> {
    const existing = await this.findByAccountId(financialAccountId);
    const now = new Date().toISOString();

    if (existing) {
      const updated: AccountBalanceProjection = {
        ...existing,
        balance: Math.round(balance),
        lastLedgerEntryId: lastLedgerEntryId || existing.lastLedgerEntryId,
        updatedAt: now,
      };
      this.projections.set(existing.id, updated);
      return { ...updated };
    }

    return this.create({
      financialAccountId,
      currency,
      balance: Math.round(balance),
      lastLedgerEntryId,
    });
  }

  async update(id: string, data: Partial<AccountBalanceProjection>): Promise<AccountBalanceProjection> {
    const existing = this.projections.get(id);
    if (!existing) throw new Error(`Account balance projection '${id}' not found`);
    const updated: AccountBalanceProjection = {
      ...existing,
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.projections.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    const existing = this.projections.get(id);
    if (existing) {
      this.accountIndex.delete(existing.financialAccountId);
    }
    return this.projections.delete(id);
  }

  async findAll(params?: PaginationParams): Promise<{ data: AccountBalanceProjection[]; meta: PaginationMeta }> {
    const list = Array.from(this.projections.values());
    const total = list.length;
    const page = params?.page || 1;
    const limit = params?.limit || 50;
    const totalPages = Math.ceil(total / limit) || 1;
    return {
      data: list.slice((page - 1) * limit, page * limit).map(p => ({ ...p })),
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

  async findMany(params?: PaginationParams): Promise<{ data: AccountBalanceProjection[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }
}

export const accountBalanceRepository = new AccountBalanceRepository();
