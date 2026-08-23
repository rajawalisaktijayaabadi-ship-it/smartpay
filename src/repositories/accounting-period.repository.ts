import { BaseRepository } from './base.repository';
import {
  AccountingPeriod,
  AccountingPeriodStatus,
} from '../types/double-entry';
import { PaginationParams, PaginationMeta } from '../types/common';

export class AccountingPeriodRepository implements BaseRepository<AccountingPeriod> {
  private periods: Map<string, AccountingPeriod> = new Map();

  constructor() {
    this.seedInitial();
  }

  private seedInitial(): void {
    const defaultPeriod: AccountingPeriod = {
      id: 'period_fy2026_q3',
      periodName: 'FY2026-Q3-Active',
      startDate: '2026-07-01',
      endDate: '2026-09-30',
      status: AccountingPeriodStatus.OPEN,
      createdAt: '2026-07-01T00:00:00.000Z',
    };
    this.periods.set(defaultPeriod.id, defaultPeriod);
  }

  async getActivePeriod(): Promise<AccountingPeriod | null> {
    const all = Array.from(this.periods.values());
    const open = all.find(p => p.status === AccountingPeriodStatus.OPEN);
    return open ? { ...open } : null;
  }

  async findById(id: string): Promise<AccountingPeriod | null> {
    const item = this.periods.get(id);
    return item ? { ...item } : null;
  }

  async create(data: Omit<AccountingPeriod, 'id' | 'createdAt'>): Promise<AccountingPeriod> {
    const id = `period_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const entity: AccountingPeriod = {
      ...data,
      id,
      createdAt: new Date().toISOString(),
    };
    this.periods.set(id, entity);
    return { ...entity };
  }

  async update(id: string, data: Partial<AccountingPeriod>): Promise<AccountingPeriod> {
    const existing = this.periods.get(id);
    if (!existing) throw new Error(`Accounting period '${id}' not found`);
    const updated: AccountingPeriod = { ...existing, ...data };
    this.periods.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    return this.periods.delete(id);
  }

  async closePeriod(id: string, closedBy: string): Promise<AccountingPeriod> {
    const existing = this.periods.get(id);
    if (!existing) throw new Error(`Accounting period '${id}' not found`);
    const updated: AccountingPeriod = {
      ...existing,
      status: AccountingPeriodStatus.CLOSED,
      closedAt: new Date().toISOString(),
      closedBy,
    };
    this.periods.set(id, updated);
    return { ...updated };
  }

  async findAll(params?: PaginationParams): Promise<{ data: AccountingPeriod[]; meta: PaginationMeta }> {
    const list = Array.from(this.periods.values());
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

  async findMany(params?: PaginationParams): Promise<{ data: AccountingPeriod[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }
}

export const accountingPeriodRepository = new AccountingPeriodRepository();
