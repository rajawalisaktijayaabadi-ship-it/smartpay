import { BaseRepository } from './base.repository';
import { WalletWithdrawal, WithdrawalStatus } from '../types/wallet';
import { PaginationParams, PaginationMeta } from '../types/common';

export class WithdrawalRepository implements BaseRepository<WalletWithdrawal> {
  private mockWithdrawals: WalletWithdrawal[] = [
    {
      id: 'wd_01',
      walletId: 'wal_cust_01',
      userId: 'usr_cust_01',
      amount: 500000,
      fee: 4500,
      netAmount: 495500,
      currency: 'IDR',
      destinationType: 'BANK_ACCOUNT',
      destinationBank: 'BCA',
      destinationAccount: '8830192831',
      destinationName: 'BUDI SANTOSO',
      status: WithdrawalStatus.SUCCESS,
      idempotencyKey: 'idem_wd_001',
      riskScore: 5,
      requestedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      processedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      completedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
    {
      id: 'wd_02',
      walletId: 'wal_merchant_01',
      userId: 'usr_merchant_01',
      amount: 15000000,
      fee: 6500,
      netAmount: 14993500,
      currency: 'IDR',
      destinationType: 'BANK_ACCOUNT',
      destinationBank: 'MANDIRI',
      destinationAccount: '142001928371',
      destinationName: 'PT SUKSES MANDIRI MAKMUR',
      status: WithdrawalStatus.PENDING,
      idempotencyKey: 'idem_wd_002',
      riskScore: 12,
      requestedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
  ];

  async findById(id: string): Promise<WalletWithdrawal | null> {
    return this.mockWithdrawals.find((w) => w.id === id) || null;
  }

  async findByIdempotencyKey(key: string): Promise<WalletWithdrawal | null> {
    return this.mockWithdrawals.find((w) => w.idempotencyKey === key) || null;
  }

  async findByUserId(userId: string, params?: PaginationParams): Promise<{ data: WalletWithdrawal[]; meta: PaginationMeta }> {
    const list = this.mockWithdrawals.filter((w) => w.userId === userId);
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

  async findMany(params?: PaginationParams & { status?: WithdrawalStatus }): Promise<{ data: WalletWithdrawal[]; meta: PaginationMeta }> {
    let list = this.mockWithdrawals;
    if (params?.status) {
      list = list.filter((w) => w.status === params.status);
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

  async create(entity: Omit<WalletWithdrawal, 'id' | 'createdAt' | 'updatedAt'>): Promise<WalletWithdrawal> {
    const newWd: WalletWithdrawal = {
      ...entity,
      id: `wd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      amount: Math.round(entity.amount),
      fee: Math.round(entity.fee || 0),
      netAmount: Math.round(entity.netAmount || (entity.amount - (entity.fee || 0))),
      currency: entity.currency || 'IDR',
      status: entity.status || WithdrawalStatus.REQUESTED,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockWithdrawals.unshift(newWd);
    return newWd;
  }

  async update(id: string, updates: Partial<WalletWithdrawal>): Promise<WalletWithdrawal> {
    const index = this.mockWithdrawals.findIndex((w) => w.id === id);
    if (index === -1) throw new Error('Withdrawal record not found');
    this.mockWithdrawals[index] = {
      ...this.mockWithdrawals[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.mockWithdrawals[index];
  }

  async delete(): Promise<boolean> {
    throw new Error('FINANCIAL RULE VIOLATION: Withdrawal records cannot be deleted.');
  }
}

export const withdrawalRepository = new WithdrawalRepository();
