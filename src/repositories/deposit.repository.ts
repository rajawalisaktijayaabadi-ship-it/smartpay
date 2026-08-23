import { BaseRepository } from './base.repository';
import { WalletDeposit, DepositStatus } from '../types/wallet';
import { PaginationParams, PaginationMeta } from '../types/common';

export class DepositRepository implements BaseRepository<WalletDeposit> {
  private mockDeposits: WalletDeposit[] = [
    {
      id: 'dep_01',
      walletId: 'wal_cust_01',
      userId: 'usr_cust_01',
      amount: 2000000,
      fee: 0,
      netAmount: 2000000,
      currency: 'IDR',
      paymentMethod: 'QRIS',
      paymentReference: 'DEP-2026-001',
      externalReference: 'NMID-99281-01',
      status: DepositStatus.SUCCESS,
      idempotencyKey: 'idem_dep_001',
      expiredAt: new Date(Date.now() - 86400000 * 3 + 3600000).toISOString(),
      completedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: 'dep_02',
      walletId: 'wal_cust_01',
      userId: 'usr_cust_01',
      amount: 500000,
      fee: 2500,
      netAmount: 497500,
      currency: 'IDR',
      paymentMethod: 'VA_BCA',
      paymentReference: 'DEP-BCA-88319',
      status: DepositStatus.INITIATED,
      idempotencyKey: 'idem_dep_002',
      expiredAt: new Date(Date.now() + 86400000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  async findById(id: string): Promise<WalletDeposit | null> {
    return this.mockDeposits.find((d) => d.id === id) || null;
  }

  async findByPaymentReference(ref: string): Promise<WalletDeposit | null> {
    return this.mockDeposits.find((d) => d.paymentReference === ref) || null;
  }

  async findByIdempotencyKey(key: string): Promise<WalletDeposit | null> {
    return this.mockDeposits.find((d) => d.idempotencyKey === key) || null;
  }

  async findByUserId(userId: string, params?: PaginationParams): Promise<{ data: WalletDeposit[]; meta: PaginationMeta }> {
    const list = this.mockDeposits.filter((d) => d.userId === userId);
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

  async findMany(params?: PaginationParams): Promise<{ data: WalletDeposit[]; meta: PaginationMeta }> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = this.mockDeposits.length;
    return {
      data: this.mockDeposits.slice((page - 1) * limit, page * limit),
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

  async create(entity: Omit<WalletDeposit, 'id' | 'createdAt' | 'updatedAt'>): Promise<WalletDeposit> {
    const newDep: WalletDeposit = {
      ...entity,
      id: `dep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      amount: Math.round(entity.amount),
      fee: Math.round(entity.fee || 0),
      netAmount: Math.round(entity.netAmount || (entity.amount - (entity.fee || 0))),
      currency: entity.currency || 'IDR',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockDeposits.unshift(newDep);
    return newDep;
  }

  async update(id: string, updates: Partial<WalletDeposit>): Promise<WalletDeposit> {
    const index = this.mockDeposits.findIndex((d) => d.id === id);
    if (index === -1) throw new Error('Deposit record not found');
    this.mockDeposits[index] = {
      ...this.mockDeposits[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.mockDeposits[index];
  }

  async delete(): Promise<boolean> {
    throw new Error('FINANCIAL RULE VIOLATION: Deposit records cannot be deleted.');
  }
}

export const depositRepository = new DepositRepository();
