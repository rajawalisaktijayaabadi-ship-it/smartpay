import { BaseRepository } from './base.repository';
import { Wallet, WalletStatus } from '../types/wallet';
import { PaginationParams, PaginationMeta } from '../types/common';

export class WalletRepository implements BaseRepository<Wallet> {
  private mockWallets: Wallet[] = [
    {
      id: 'wal_cust_01',
      userId: 'usr_cust_01',
      currency: 'IDR',
      status: WalletStatus.ACTIVE,
      availableBalance: 1750000,
      pendingBalance: 0,
      holdBalance: 0,
      balance: 1750000,
      lockedBalance: 0,
      createdAt: '2026-01-10T08:00:00.000Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'wal_merchant_01',
      userId: 'usr_merchant_01',
      currency: 'IDR',
      status: WalletStatus.ACTIVE,
      availableBalance: 45850000,
      pendingBalance: 3200000,
      holdBalance: 500000,
      balance: 45850000,
      lockedBalance: 500000,
      createdAt: '2026-01-12T09:30:00.000Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'wal_reseller_01',
      userId: 'usr_reseller_01',
      currency: 'IDR',
      status: WalletStatus.ACTIVE,
      availableBalance: 12400000,
      pendingBalance: 500000,
      holdBalance: 0,
      balance: 12400000,
      lockedBalance: 0,
      createdAt: '2026-01-15T14:00:00.000Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'wal_agent_01',
      userId: 'usr_agent_01',
      currency: 'IDR',
      status: WalletStatus.ACTIVE,
      availableBalance: 8250000,
      pendingBalance: 120000,
      holdBalance: 0,
      balance: 8250000,
      lockedBalance: 0,
      createdAt: '2026-01-18T10:00:00.000Z',
      updatedAt: new Date().toISOString(),
    },
  ];

  // In-memory mutex locks for atomic concurrency control per wallet
  private locks: Map<string, boolean> = new Map();

  async acquireLock(walletId: string, timeoutMs: number = 2000): Promise<boolean> {
    const startTime = Date.now();
    while (this.locks.get(walletId)) {
      if (Date.now() - startTime > timeoutMs) {
        throw new Error(`CONCURRENCY_TIMEOUT: Wallet ${walletId} is locked by another simultaneous financial transaction.`);
      }
      await new Promise((r) => setTimeout(r, 20));
    }
    this.locks.set(walletId, true);
    return true;
  }

  releaseLock(walletId: string): void {
    this.locks.delete(walletId);
  }

  async findById(id: string): Promise<Wallet | null> {
    const wallet = this.mockWallets.find((w) => w.id === id);
    if (!wallet) return null;
    return this.normalize(wallet);
  }

  async findByUserId(userId: string, currency: string = 'IDR'): Promise<Wallet | null> {
    const wallet = this.mockWallets.find((w) => w.userId === userId && w.currency === currency);
    if (!wallet) return null;
    return this.normalize(wallet);
  }

  async findMany(params?: PaginationParams): Promise<{ data: Wallet[]; meta: PaginationMeta }> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = this.mockWallets.length;
    const data = this.mockWallets.slice((page - 1) * limit, page * limit).map(this.normalize);
    return {
      data,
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

  async getAllWallets(): Promise<Wallet[]> {
    return this.mockWallets.map(this.normalize);
  }

  async create(entity: Omit<Wallet, 'id' | 'createdAt' | 'updatedAt'>): Promise<Wallet> {
    const available = Math.round(entity.availableBalance ?? entity.balance ?? 0);
    const pending = Math.round(entity.pendingBalance ?? 0);
    const hold = Math.round(entity.holdBalance ?? entity.lockedBalance ?? 0);

    const newWallet: Wallet = {
      ...entity,
      id: `wal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      status: entity.status || WalletStatus.ACTIVE,
      availableBalance: available,
      pendingBalance: pending,
      holdBalance: hold,
      balance: available,
      lockedBalance: hold,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockWallets.push(newWallet);
    return this.normalize(newWallet);
  }

  async update(id: string, updates: Partial<Wallet>): Promise<Wallet> {
    const index = this.mockWallets.findIndex((w) => w.id === id);
    if (index === -1) throw new Error('Wallet not found');

    const current = this.mockWallets[index];
    const newAvailable = updates.availableBalance !== undefined 
      ? Math.round(updates.availableBalance) 
      : (updates.balance !== undefined ? Math.round(updates.balance) : current.availableBalance);
    const newPending = updates.pendingBalance !== undefined ? Math.round(updates.pendingBalance) : current.pendingBalance;
    const newHold = updates.holdBalance !== undefined 
      ? Math.round(updates.holdBalance) 
      : (updates.lockedBalance !== undefined ? Math.round(updates.lockedBalance) : current.holdBalance);

    if (newAvailable < 0) {
      throw new Error('FINANCIAL INVARIANT VIOLATION: Available balance cannot be negative.');
    }
    if (newPending < 0) {
      throw new Error('FINANCIAL INVARIANT VIOLATION: Pending balance cannot be negative.');
    }
    if (newHold < 0) {
      throw new Error('FINANCIAL INVARIANT VIOLATION: Hold balance cannot be negative.');
    }

    const updated: Wallet = {
      ...current,
      ...updates,
      availableBalance: newAvailable,
      pendingBalance: newPending,
      holdBalance: newHold,
      balance: newAvailable,
      lockedBalance: newHold,
      updatedAt: new Date().toISOString(),
    };

    this.mockWallets[index] = updated;
    return this.normalize(updated);
  }

  async delete(id: string): Promise<boolean> {
    const wallet = await this.findById(id);
    if (wallet) {
      if (wallet.availableBalance > 0 || wallet.pendingBalance > 0 || wallet.holdBalance > 0) {
        throw new Error('FINANCIAL RULE: Cannot delete or close wallet with outstanding balance.');
      }
    }
    const len = this.mockWallets.length;
    this.mockWallets = this.mockWallets.filter((w) => w.id !== id);
    return this.mockWallets.length < len;
  }

  private normalize(w: Wallet): Wallet {
    const avail = w.availableBalance ?? w.balance ?? 0;
    const hold = w.holdBalance ?? w.lockedBalance ?? 0;
    return {
      ...w,
      availableBalance: avail,
      pendingBalance: w.pendingBalance ?? 0,
      holdBalance: hold,
      balance: avail,
      lockedBalance: hold,
    };
  }
}

export const walletRepository = new WalletRepository();
