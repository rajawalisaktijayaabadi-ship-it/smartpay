import { BaseRepository } from './base.repository';
import { WalletAdjustment, AdjustmentStatus } from '../types/wallet';
import { PaginationParams, PaginationMeta } from '../types/common';

export class AdjustmentRepository implements BaseRepository<WalletAdjustment> {
  private mockAdjustments: WalletAdjustment[] = [
    {
      id: 'adj_01',
      walletId: 'wal_cust_01',
      userId: 'usr_cust_01',
      amount: 50000,
      direction: 'CREDIT',
      reasonCode: 'RECONCILIATION_CORRECTION',
      reason: 'Kompensasi kendala jaringan settlement PPOB PLN #TRX-9921',
      referenceId: 'REF-REC-202608-01',
      makerUserId: 'usr_ops_01',
      makerName: 'Operations Lead',
      checkerUserId: 'usr_fin_01',
      checkerName: 'Finance Manager',
      checkerNotes: 'Disetujui berdasarkan log audit provider',
      status: AdjustmentStatus.POSTED,
      idempotencyKey: 'idem_adj_001',
      ledgerTransactionId: 'tx_adj_01',
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      reviewedAt: new Date(Date.now() - 86400000 * 5 + 1800000).toISOString(),
      postedAt: new Date(Date.now() - 86400000 * 5 + 1800000).toISOString(),
    },
    {
      id: 'adj_02',
      walletId: 'wal_merchant_01',
      userId: 'usr_merchant_01',
      amount: 150000,
      direction: 'CREDIT',
      reasonCode: 'GOODWILL_CREDIT',
      reason: 'Koreksi kelebihan potongan MDR QRIS',
      referenceId: 'REF-MDR-2026-08',
      makerUserId: 'usr_ops_01',
      makerName: 'Operations Lead',
      status: AdjustmentStatus.REQUESTED,
      idempotencyKey: 'idem_adj_002',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
    },
  ];

  async findById(id: string): Promise<WalletAdjustment | null> {
    return this.mockAdjustments.find((a) => a.id === id) || null;
  }

  async findByIdempotencyKey(key: string): Promise<WalletAdjustment | null> {
    return this.mockAdjustments.find((a) => a.idempotencyKey === key) || null;
  }

  async findMany(params?: PaginationParams & { status?: AdjustmentStatus }): Promise<{ data: WalletAdjustment[]; meta: PaginationMeta }> {
    let list = this.mockAdjustments;
    if (params?.status) {
      list = list.filter((a) => a.status === params.status);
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

  async create(entity: Omit<WalletAdjustment, 'id' | 'createdAt'>): Promise<WalletAdjustment> {
    const newAdj: WalletAdjustment = {
      ...entity,
      id: `adj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      amount: Math.round(entity.amount),
      status: entity.status || AdjustmentStatus.REQUESTED,
      createdAt: new Date().toISOString(),
    };
    this.mockAdjustments.unshift(newAdj);
    return newAdj;
  }

  async update(id: string, updates: Partial<WalletAdjustment>): Promise<WalletAdjustment> {
    const index = this.mockAdjustments.findIndex((a) => a.id === id);
    if (index === -1) throw new Error('Adjustment record not found');
    this.mockAdjustments[index] = {
      ...this.mockAdjustments[index],
      ...updates,
    };
    return this.mockAdjustments[index];
  }

  async delete(): Promise<boolean> {
    throw new Error('FINANCIAL RULE VIOLATION: Adjustment records cannot be deleted.');
  }
}

export const adjustmentRepository = new AdjustmentRepository();
