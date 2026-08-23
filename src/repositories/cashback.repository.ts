import { BaseRepository } from './base.repository';
import { CashbackRule, CashbackTransaction, CashbackStatus } from '../types/wallet';
import { PaginationParams, PaginationMeta } from '../types/common';

export class CashbackRepository implements BaseRepository<CashbackTransaction> {
  private mockRules: CashbackRule[] = [
    {
      id: 'cb_rule_01',
      name: 'Cashback Gajian PPOB 5%',
      code: 'PAYDAY_PPOB_5',
      percentage: 5,
      maximumCashback: 25000,
      minimumTransaction: 50000,
      dailyLimit: 50000,
      monthlyLimit: 150000,
      campaignLimit: 50000000,
      startAt: '2026-01-01T00:00:00.000Z',
      endAt: '2026-12-31T23:59:59.000Z',
      eligibleProducts: ['PLN', 'PDAM', 'PULSA', 'DATA'],
      eligibleUserRoles: ['CUSTOMER', 'RESELLER', 'AGENT'],
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'cb_rule_02',
      name: 'Cashback Tiket Kereta & Pesawat Flat Rp20.000',
      code: 'TRAVEL_HERO_20K',
      fixedAmount: 20000,
      maximumCashback: 20000,
      minimumTransaction: 200000,
      dailyLimit: 40000,
      monthlyLimit: 200000,
      startAt: '2026-01-01T00:00:00.000Z',
      endAt: '2026-12-31T23:59:59.000Z',
      eligibleProducts: ['TRAIN_TICKET', 'FLIGHT_TICKET'],
      eligibleUserRoles: ['CUSTOMER'],
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ];

  private mockCashbacks: CashbackTransaction[] = [
    {
      id: 'cb_tx_01',
      userId: 'usr_cust_01',
      walletId: 'wal_cust_01',
      transactionId: 'tx_init_02',
      ruleId: 'cb_rule_01',
      ruleCode: 'PAYDAY_PPOB_5',
      grossAmount: 250000,
      cashbackAmount: 12500,
      status: CashbackStatus.POSTED,
      idempotencyKey: 'idem_cb_01',
      postedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ];

  async getRules(): Promise<CashbackRule[]> {
    return this.mockRules;
  }

  async getActiveRuleByCode(code: string): Promise<CashbackRule | null> {
    return this.mockRules.find((r) => r.code === code && r.isActive) || null;
  }

  async findById(id: string): Promise<CashbackTransaction | null> {
    return this.mockCashbacks.find((c) => c.id === id) || null;
  }

  async findByIdempotencyKey(key: string): Promise<CashbackTransaction | null> {
    return this.mockCashbacks.find((c) => c.idempotencyKey === key) || null;
  }

  async findByUserId(userId: string): Promise<CashbackTransaction[]> {
    return this.mockCashbacks.filter((c) => c.userId === userId);
  }

  async findMany(params?: PaginationParams): Promise<{ data: CashbackTransaction[]; meta: PaginationMeta }> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = this.mockCashbacks.length;
    return {
      data: this.mockCashbacks.slice((page - 1) * limit, page * limit),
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

  async create(entity: Omit<CashbackTransaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<CashbackTransaction> {
    const newCb: CashbackTransaction = {
      ...entity,
      id: `cb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      grossAmount: Math.round(entity.grossAmount),
      cashbackAmount: Math.round(entity.cashbackAmount),
      status: entity.status || CashbackStatus.POSTED,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockCashbacks.unshift(newCb);
    return newCb;
  }

  async update(id: string, updates: Partial<CashbackTransaction>): Promise<CashbackTransaction> {
    const index = this.mockCashbacks.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Cashback transaction not found');
    this.mockCashbacks[index] = {
      ...this.mockCashbacks[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.mockCashbacks[index];
  }

  async delete(): Promise<boolean> {
    throw new Error('FINANCIAL RULE VIOLATION: Cashback transactions cannot be deleted.');
  }
}

export const cashbackRepository = new CashbackRepository();
