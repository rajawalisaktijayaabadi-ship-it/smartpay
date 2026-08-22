import { BaseRepository } from './base.repository';
import { Provider } from '../types/provider';
import { ProviderStatus, ProviderType } from '../constants/payment-status';
import { PaginationParams, PaginationMeta } from '../types/common';

export class ProviderRepository implements BaseRepository<Provider> {
  private mockProviders: Provider[] = [
    {
      id: 'prv_iak',
      code: 'IAK',
      name: 'Indonesia Digital Aggregator (IAK)',
      type: ProviderType.PPOB,
      status: ProviderStatus.ACTIVE,
      priority: 1,
      healthStatus: 'HEALTHY',
      currentBalance: 85200000,
      balanceAlertThreshold: 5000000,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prv_digiflazz',
      code: 'DIGIFLAZZ',
      name: 'Digiflazz H2H Connection',
      type: ProviderType.PPOB,
      status: ProviderStatus.ACTIVE,
      priority: 2,
      healthStatus: 'HEALTHY',
      currentBalance: 42100000,
      balanceAlertThreshold: 5000000,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prv_xendit',
      code: 'XENDIT',
      name: 'Xendit Payment Aggregator',
      type: ProviderType.PAYMENT_GATEWAY,
      status: ProviderStatus.ACTIVE,
      priority: 1,
      healthStatus: 'HEALTHY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prv_midtrans',
      code: 'MIDTRANS',
      name: 'Midtrans Payment Engine',
      type: ProviderType.PAYMENT_GATEWAY,
      status: ProviderStatus.STANDBY,
      priority: 2,
      healthStatus: 'HEALTHY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  async findById(id: string): Promise<Provider | null> {
    return this.mockProviders.find((p) => p.id === id || p.code === id) || null;
  }

  async findByType(type: ProviderType): Promise<Provider[]> {
    return this.mockProviders.filter((p) => p.type === type && p.status === ProviderStatus.ACTIVE).sort((a, b) => a.priority - b.priority);
  }

  async findMany(params?: PaginationParams): Promise<{ data: Provider[]; meta: PaginationMeta }> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = this.mockProviders.length;
    return {
      data: this.mockProviders.slice((page - 1) * limit, page * limit),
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

  async create(entity: Omit<Provider, 'id' | 'createdAt' | 'updatedAt'>): Promise<Provider> {
    const newProvider: Provider = {
      ...entity,
      id: `prv_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockProviders.push(newProvider);
    return newProvider;
  }

  async update(id: string, updates: Partial<Provider>): Promise<Provider> {
    const index = this.mockProviders.findIndex((p) => p.id === id);
    if (index === -1) throw new Error('Provider not found');
    this.mockProviders[index] = {
      ...this.mockProviders[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.mockProviders[index];
  }

  async delete(id: string): Promise<boolean> {
    const len = this.mockProviders.length;
    this.mockProviders = this.mockProviders.filter((p) => p.id !== id);
    return this.mockProviders.length < len;
  }
}

export const providerRepository = new ProviderRepository();
