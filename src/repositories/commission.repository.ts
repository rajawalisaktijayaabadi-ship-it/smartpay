import { BaseRepository } from './base.repository';
import { CommissionRule, CommissionTransaction, CommissionStatus } from '../types/wallet';
import { PaginationParams, PaginationMeta } from '../types/common';

export class CommissionRepository implements BaseRepository<CommissionTransaction> {
  private mockRules: CommissionRule[] = [
    {
      id: 'com_rule_reseller_tiered',
      name: 'Komisi Multi-Tier Reseller Biller & PPOB',
      code: 'RESELLER_TIERED_PPOB',
      calculationType: 'TIERED',
      tiers: [
        { tier: 1, name: 'Bronze (0 - 10 Juta)', minVolume: 0, maxVolume: 10000000, ratePercentage: 1.5 },
        { tier: 2, name: 'Silver (10 Juta - 50 Juta)', minVolume: 10000000, maxVolume: 50000000, ratePercentage: 2.0 },
        { tier: 3, name: 'Gold (> 50 Juta)', minVolume: 50000000, maxVolume: 999999999999, ratePercentage: 2.75 },
      ],
      eligibleRole: 'RESELLER',
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'com_rule_agent_fixed',
      name: 'Komisi Agen Fixed per Transaksi',
      code: 'AGENT_FIXED_PPOB',
      calculationType: 'FIXED',
      fixedAmount: 1500,
      eligibleRole: 'AGENT',
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ];

  private mockCommissions: CommissionTransaction[] = [
    {
      id: 'com_tx_01',
      userId: 'usr_reseller_01',
      walletId: 'wal_reseller_01',
      transactionId: 'tx_init_04',
      ruleId: 'com_rule_reseller_tiered',
      ruleCode: 'RESELLER_TIERED_PPOB',
      baseAmount: 22500000,
      commissionAmount: 450000,
      tierApplied: 2,
      status: CommissionStatus.POSTED,
      idempotencyKey: 'idem_com_01',
      postedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    },
  ];

  async getRules(): Promise<CommissionRule[]> {
    return this.mockRules;
  }

  async getRuleByRole(role: string): Promise<CommissionRule | null> {
    return this.mockRules.find((r) => r.eligibleRole === role && r.isActive) || null;
  }

  async findById(id: string): Promise<CommissionTransaction | null> {
    return this.mockCommissions.find((c) => c.id === id) || null;
  }

  async findByIdempotencyKey(key: string): Promise<CommissionTransaction | null> {
    return this.mockCommissions.find((c) => c.idempotencyKey === key) || null;
  }

  async findByUserId(userId: string): Promise<CommissionTransaction[]> {
    return this.mockCommissions.filter((c) => c.userId === userId);
  }

  async findMany(params?: PaginationParams): Promise<{ data: CommissionTransaction[]; meta: PaginationMeta }> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = this.mockCommissions.length;
    return {
      data: this.mockCommissions.slice((page - 1) * limit, page * limit),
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

  async create(entity: Omit<CommissionTransaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<CommissionTransaction> {
    const newCom: CommissionTransaction = {
      ...entity,
      id: `com_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      baseAmount: Math.round(entity.baseAmount),
      commissionAmount: Math.round(entity.commissionAmount),
      status: entity.status || CommissionStatus.POSTED,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockCommissions.unshift(newCom);
    return newCom;
  }

  async update(id: string, updates: Partial<CommissionTransaction>): Promise<CommissionTransaction> {
    const index = this.mockCommissions.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Commission transaction not found');
    this.mockCommissions[index] = {
      ...this.mockCommissions[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.mockCommissions[index];
  }

  async delete(): Promise<boolean> {
    throw new Error('FINANCIAL RULE VIOLATION: Commission transactions cannot be deleted.');
  }
}

export const commissionRepository = new CommissionRepository();
