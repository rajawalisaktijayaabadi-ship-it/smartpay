import { BaseRepository } from './base.repository';
import {
  DoubleEntryAdjustmentRequest,
  AdjustmentReasonCode,
} from '../types/double-entry';
import { PaginationParams, PaginationMeta } from '../types/common';

export class DoubleEntryAdjustmentRepository implements BaseRepository<DoubleEntryAdjustmentRequest> {
  private adjustments: Map<string, DoubleEntryAdjustmentRequest> = new Map();
  private seq = 100;

  constructor() {
    this.seedInitial();
  }

  private seedInitial(): void {
    const seed: DoubleEntryAdjustmentRequest = {
      id: 'adj_init_01',
      adjustmentNumber: 'ADJ-2026-000101',
      sourceAccountCode: '9999', // Suspense
      targetAccountCode: 'USER_WALLET:wal_cust_01',
      amount: 50000,
      currency: 'IDR',
      reasonCode: AdjustmentReasonCode.GATEWAY_DISCREPANCY,
      reason: 'Koreksi kompensasi kegagalan reversal webhook QRIS ID #DEP-2026-001',
      referenceId: 'DEP-2026-001',
      makerUserId: 'usr_maker_01',
      makerName: 'Finance Officer (Budi)',
      checkerUserId: 'usr_checker_01',
      checkerName: 'Finance Lead (Dewi)',
      status: 'APPROVED',
      journalId: 'jnl_jnl_2026_000101',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      approvedAt: new Date(Date.now() - 86400000 * 2 + 3600000).toISOString(),
    };
    this.adjustments.set(seed.id, seed);
  }

  generateAdjustmentNumber(): string {
    this.seq += 1;
    const year = new Date().getFullYear();
    const pad = String(this.seq).padStart(6, '0');
    return `ADJ-${year}-${pad}`;
  }

  async findById(id: string): Promise<DoubleEntryAdjustmentRequest | null> {
    const item = this.adjustments.get(id);
    return item ? { ...item } : null;
  }

  async create(data: Omit<DoubleEntryAdjustmentRequest, 'id' | 'createdAt'>): Promise<DoubleEntryAdjustmentRequest> {
    const id = `adj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const entity: DoubleEntryAdjustmentRequest = {
      ...data,
      id,
      createdAt: new Date().toISOString(),
    };
    this.adjustments.set(id, entity);
    return { ...entity };
  }

  async update(id: string, data: Partial<DoubleEntryAdjustmentRequest>): Promise<DoubleEntryAdjustmentRequest> {
    const existing = this.adjustments.get(id);
    if (!existing) throw new Error(`Adjustment request '${id}' not found`);
    const updated: DoubleEntryAdjustmentRequest = {
      ...existing,
      ...data,
    };
    this.adjustments.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    return this.adjustments.delete(id);
  }

  async findAll(params?: PaginationParams & {
    status?: 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'POSTED';
  }): Promise<{ data: DoubleEntryAdjustmentRequest[]; meta: PaginationMeta }> {
    let list = Array.from(this.adjustments.values());
    if (params?.status) {
      list = list.filter(a => a.status === params.status);
    }
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = list.length;
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const offset = (page - 1) * limit;
    const paginated = list.slice(offset, offset + limit);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data: paginated.map(a => ({ ...a })),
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

  async findMany(params?: PaginationParams): Promise<{ data: DoubleEntryAdjustmentRequest[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }
}

export const doubleEntryAdjustmentRepository = new DoubleEntryAdjustmentRepository();
