import { BaseRepository } from './base.repository';
import { Wallet, WalletStatus } from '../types/wallet';
import { PaginationParams, PaginationMeta } from '../types/common';

export class WalletRepository implements BaseRepository<Wallet> {
  private mockWallets: Wallet[] = [
    {
      id: 'wal_cust_01',
      userId: 'usr_cust_01',
      currency: 'IDR',
      balance: 1750000,
      pendingBalance: 0,
      lockedBalance: 0,
      status: WalletStatus.ACTIVE,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'wal_merchant_01',
      userId: 'usr_merchant_01',
      currency: 'IDR',
      balance: 45850000,
      pendingBalance: 3200000,
      lockedBalance: 0,
      status: WalletStatus.ACTIVE,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'wal_reseller_01',
      userId: 'usr_reseller_01',
      currency: 'IDR',
      balance: 12400000,
      pendingBalance: 500000,
      lockedBalance: 0,
      status: WalletStatus.ACTIVE,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  async findById(id: string): Promise<Wallet | null> {
    return this.mockWallets.find((w) => w.id === id) || null;
  }

  async findByUserId(userId: string): Promise<Wallet | null> {
    return this.mockWallets.find((w) => w.userId === userId) || null;
  }

  async findMany(params?: PaginationParams): Promise<{ data: Wallet[]; meta: PaginationMeta }> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = this.mockWallets.length;
    return {
      data: this.mockWallets.slice((page - 1) * limit, page * limit),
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

  async create(entity: Omit<Wallet, 'id' | 'createdAt' | 'updatedAt'>): Promise<Wallet> {
    const newWallet: Wallet = {
      ...entity,
      id: `wal_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockWallets.push(newWallet);
    return newWallet;
  }

  async update(id: string, updates: Partial<Wallet>): Promise<Wallet> {
    const index = this.mockWallets.findIndex((w) => w.id === id);
    if (index === -1) throw new Error('Wallet not found');
    this.mockWallets[index] = {
      ...this.mockWallets[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.mockWallets[index];
  }

  async delete(id: string): Promise<boolean> {
    const len = this.mockWallets.length;
    this.mockWallets = this.mockWallets.filter((w) => w.id !== id);
    return this.mockWallets.length < len;
  }
}

export const walletRepository = new WalletRepository();
