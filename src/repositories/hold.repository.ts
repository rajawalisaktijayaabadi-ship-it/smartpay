import { BaseRepository } from './base.repository';
import { WalletHold, HoldStatus } from '../types/wallet';
import { PaginationParams, PaginationMeta } from '../types/common';

export class HoldRepository implements BaseRepository<WalletHold> {
  private mockHolds: WalletHold[] = [
    {
      id: 'hold_01',
      walletId: 'wal_merchant_01',
      userId: 'usr_merchant_01',
      amount: 500000,
      currency: 'IDR',
      referenceType: 'WITHDRAWAL',
      referenceId: 'wd_02',
      status: HoldStatus.ACTIVE,
      idempotencyKey: 'idem_hold_wd_02',
      description: 'Hold Saldo Penarikan Dana Bank Mandiri',
      expiresAt: new Date(Date.now() + 86400000 * 2).toISOString(),
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
  ];

  async findById(id: string): Promise<WalletHold | null> {
    return this.mockHolds.find((h) => h.id === id) || null;
  }

  async findByIdempotencyKey(key: string): Promise<WalletHold | null> {
    return this.mockHolds.find((h) => h.idempotencyKey === key) || null;
  }

  async findByWalletId(walletId: string, status?: HoldStatus): Promise<WalletHold[]> {
    let list = this.mockHolds.filter((h) => h.walletId === walletId);
    if (status) {
      list = list.filter((h) => h.status === status);
    }
    return list;
  }

  async findMany(params?: PaginationParams): Promise<{ data: WalletHold[]; meta: PaginationMeta }> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = this.mockHolds.length;
    return {
      data: this.mockHolds.slice((page - 1) * limit, page * limit),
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

  async create(entity: Omit<WalletHold, 'id' | 'createdAt'>): Promise<WalletHold> {
    const newHold: WalletHold = {
      ...entity,
      id: `hold_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      amount: Math.round(entity.amount),
      status: entity.status || HoldStatus.ACTIVE,
      createdAt: new Date().toISOString(),
    };
    this.mockHolds.unshift(newHold);
    return newHold;
  }

  async update(id: string, updates: Partial<WalletHold>): Promise<WalletHold> {
    const index = this.mockHolds.findIndex((h) => h.id === id);
    if (index === -1) throw new Error('Hold record not found');
    this.mockHolds[index] = {
      ...this.mockHolds[index],
      ...updates,
    };
    return this.mockHolds[index];
  }

  async delete(): Promise<boolean> {
    throw new Error('FINANCIAL RULE VIOLATION: Hold records cannot be deleted.');
  }
}

export const holdRepository = new HoldRepository();
