import { BaseRepository } from './base.repository';
import {
  PaymentProvider,
  PaymentProviderEnvironment,
  ProviderHealthStatus,
  PaymentMethodCategory,
} from '../types/payment-gateway';
import { PaginationMeta, PaginationParams } from '../types/common';

export class PaymentProviderRepository implements BaseRepository<PaymentProvider> {
  private mockProviders: PaymentProvider[] = [
    {
      id: 'prv_db_001',
      providerId: 'PRV-TRIPAY',
      name: 'TriPay Indonesia',
      code: 'TRIPAY',
      environment: PaymentProviderEnvironment.SANDBOX,
      status: 'ACTIVE',
      supportedMethods: [
        PaymentMethodCategory.QRIS,
        PaymentMethodCategory.VIRTUAL_ACCOUNT,
        PaymentMethodCategory.EWALLET,
        PaymentMethodCategory.RETAIL,
        PaymentMethodCategory.PAYMENT_LINK,
      ],
      configuration: {
        apiKeyMasked: 'DEV-TRIPAY-KEY-****-9921',
        merchantCode: 'T19882',
        endpointUrl: 'https://tripay.co.id/api-sandbox',
        signatureAlgorithm: 'HMAC_SHA256',
        webhookSecretMasked: 'WH-SEC-****-8811',
        timeoutMs: 8000,
      },
      priority: 1,
      healthStatus: ProviderHealthStatus.HEALTHY,
      limits: {
        minAmount: 1000,
        maxAmount: 50000000,
        dailyLimit: 500000000,
      },
      latencyMs: 145,
      successRate: 99.4,
      createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prv_db_002',
      providerId: 'PRV-MIDTRANS',
      name: 'Midtrans Payment Gateway',
      code: 'MIDTRANS',
      environment: PaymentProviderEnvironment.SANDBOX,
      status: 'ACTIVE',
      supportedMethods: [
        PaymentMethodCategory.VIRTUAL_ACCOUNT,
        PaymentMethodCategory.CARD,
        PaymentMethodCategory.QRIS,
        PaymentMethodCategory.EWALLET,
        PaymentMethodCategory.DIRECT_DEBIT,
      ],
      configuration: {
        apiKeyMasked: 'SB-Mid-server-****-7711',
        merchantCode: 'G881023',
        endpointUrl: 'https://api.sandbox.midtrans.com/v2',
        signatureAlgorithm: 'SHA256',
        webhookSecretMasked: 'MDT-SEC-****-2233',
        timeoutMs: 10000,
      },
      priority: 2,
      healthStatus: ProviderHealthStatus.HEALTHY,
      limits: {
        minAmount: 10000,
        maxAmount: 100000000,
        dailyLimit: 1000000000,
      },
      latencyMs: 180,
      successRate: 98.9,
      createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prv_db_003',
      providerId: 'PRV-XENDIT',
      name: 'Xendit Gateway',
      code: 'XENDIT',
      environment: PaymentProviderEnvironment.SANDBOX,
      status: 'ACTIVE',
      supportedMethods: [
        PaymentMethodCategory.VIRTUAL_ACCOUNT,
        PaymentMethodCategory.QRIS,
        PaymentMethodCategory.PAYMENT_LINK,
        PaymentMethodCategory.RETAIL,
        PaymentMethodCategory.EWALLET,
      ],
      configuration: {
        apiKeyMasked: 'xnd_development_****-4411',
        merchantCode: 'XND-MCH-9901',
        endpointUrl: 'https://api.xendit.co',
        signatureAlgorithm: 'HMAC_SHA256',
        webhookSecretMasked: 'XND-TOKEN-****-5522',
        timeoutMs: 10000,
      },
      priority: 3,
      healthStatus: ProviderHealthStatus.HEALTHY,
      limits: {
        minAmount: 5000,
        maxAmount: 75000000,
        dailyLimit: 750000000,
      },
      latencyMs: 210,
      successRate: 98.2,
      createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  async findById(id: string): Promise<PaymentProvider | null> {
    const item = this.mockProviders.find((p) => p.id === id || p.providerId === id || p.code === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findActiveByMethod(method: PaymentMethodCategory): Promise<PaymentProvider[]> {
    return this.mockProviders
      .filter((p) => p.status === 'ACTIVE' && p.supportedMethods.includes(method) && p.healthStatus !== ProviderHealthStatus.DOWN)
      .sort((a, b) => a.priority - b.priority)
      .map((p) => JSON.parse(JSON.stringify(p)));
  }

  async findAll(params?: PaginationParams): Promise<{ data: PaymentProvider[]; meta: PaginationMeta }> {
    const total = this.mockProviders.length;
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginated = this.mockProviders.slice((page - 1) * limit, page * limit);

    return {
      data: JSON.parse(JSON.stringify(paginated)),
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

  async findMany(params?: PaginationParams): Promise<{ data: PaymentProvider[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }

  async create(data: Omit<PaymentProvider, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentProvider> {
    const newProvider: PaymentProvider = {
      ...data,
      id: `prv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockProviders.push(newProvider);
    return JSON.parse(JSON.stringify(newProvider));
  }

  async update(id: string, data: Partial<PaymentProvider>): Promise<PaymentProvider> {
    const idx = this.mockProviders.findIndex((p) => p.id === id || p.providerId === id || p.code === id);
    if (idx === -1) {
      throw new Error(`PaymentProvider with id ${id} not found`);
    }

    const updated = {
      ...this.mockProviders[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.mockProviders[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async delete(id: string): Promise<boolean> {
    const idx = this.mockProviders.findIndex((p) => p.id === id || p.providerId === id);
    if (idx === -1) return false;
    this.mockProviders.splice(idx, 1);
    return true;
  }
}

export const paymentProviderRepository = new PaymentProviderRepository();
