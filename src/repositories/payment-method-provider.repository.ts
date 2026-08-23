import { BaseRepository } from './base.repository';
import { PaginationParams, PaginationMeta } from '../types/common';
import {
  PaymentMethodProviderMapping,
  PaymentMethodCode,
  PaymentMethodStatus,
} from '../types/payment-method';

const INITIAL_MAPPINGS: PaymentMethodProviderMapping[] = [
  // QRIS mappings
  {
    id: 'pmp_qris_tripay',
    paymentMethodId: 'pm_qris',
    paymentMethodCode: PaymentMethodCode.QRIS,
    providerId: 'prv_db_001',
    providerCode: 'TRIPAY',
    priority: 1,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 1000,
    maxAmount: 10000000,
    feeConfiguration: {
      fixedFee: 0,
      percentageFee: 0.007,
      feeBearer: 'CUSTOMER',
    },
    routingConfiguration: {
      weight: 80,
      failoverOrder: 1,
      supportedChannels: ['QRIS_DYNAMIC', 'QRIS_STATIC'],
      customTimeoutMs: 6000,
    },
    healthScore: 98,
    latencyMs: 140,
    successRate: 99.5,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    id: 'pmp_qris_xendit',
    paymentMethodId: 'pm_qris',
    paymentMethodCode: PaymentMethodCode.QRIS,
    providerId: 'prv_db_003',
    providerCode: 'XENDIT',
    priority: 2,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 1000,
    maxAmount: 10000000,
    feeConfiguration: {
      fixedFee: 0,
      percentageFee: 0.007,
      feeBearer: 'CUSTOMER',
    },
    routingConfiguration: {
      weight: 20,
      failoverOrder: 2,
      supportedChannels: ['QRIS_DYNAMIC'],
      customTimeoutMs: 5000,
    },
    healthScore: 99,
    latencyMs: 125,
    successRate: 99.8,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  // Virtual Account mappings
  {
    id: 'pmp_va_midtrans',
    paymentMethodId: 'pm_va',
    paymentMethodCode: PaymentMethodCode.VIRTUAL_ACCOUNT,
    providerId: 'prv_db_002',
    providerCode: 'MIDTRANS',
    priority: 1,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 10000,
    maxAmount: 100000000,
    feeConfiguration: {
      fixedFee: 3500,
      percentageFee: 0,
      feeBearer: 'CUSTOMER',
    },
    routingConfiguration: {
      weight: 70,
      failoverOrder: 1,
      supportedChannels: ['BCA', 'MANDIRI', 'BNI', 'BRI', 'PERMATA', 'CIMB'],
      customTimeoutMs: 7000,
    },
    healthScore: 96,
    latencyMs: 180,
    successRate: 98.9,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    id: 'pmp_va_tripay',
    paymentMethodId: 'pm_va',
    paymentMethodCode: PaymentMethodCode.VIRTUAL_ACCOUNT,
    providerId: 'prv_db_001',
    providerCode: 'TRIPAY',
    priority: 2,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 10000,
    maxAmount: 50000000,
    feeConfiguration: {
      fixedFee: 4000,
      percentageFee: 0,
      feeBearer: 'CUSTOMER',
    },
    routingConfiguration: {
      weight: 30,
      failoverOrder: 2,
      supportedChannels: ['BCA', 'BNI', 'BRI', 'MANDIRI', 'BSI'],
      customTimeoutMs: 6500,
    },
    healthScore: 97,
    latencyMs: 155,
    successRate: 99.2,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  // Bank Transfer mappings
  {
    id: 'pmp_bank_transfer_internal',
    paymentMethodId: 'pm_bank_transfer',
    paymentMethodCode: PaymentMethodCode.BANK_TRANSFER,
    providerId: 'prv_db_internal',
    providerCode: 'DIRECT_BANK_MUTATION',
    priority: 1,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 10000,
    maxAmount: 50000000,
    feeConfiguration: {
      fixedFee: 1000,
      percentageFee: 0,
      feeBearer: 'CUSTOMER',
    },
    routingConfiguration: {
      weight: 100,
      failoverOrder: 1,
      supportedChannels: ['BCA', 'MANDIRI', 'BRI'],
    },
    healthScore: 99,
    latencyMs: 50,
    successRate: 99.9,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  // E-Wallet mappings
  {
    id: 'pmp_ewallet_midtrans',
    paymentMethodId: 'pm_ewallet',
    paymentMethodCode: PaymentMethodCode.EWALLET,
    providerId: 'prv_db_002',
    providerCode: 'MIDTRANS',
    priority: 1,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 5000,
    maxAmount: 20000000,
    feeConfiguration: {
      fixedFee: 0,
      percentageFee: 0.015,
      feeBearer: 'CUSTOMER',
    },
    routingConfiguration: {
      weight: 60,
      failoverOrder: 1,
      supportedChannels: ['GOPAY', 'SHOPEEPAY', 'DANA'],
      customTimeoutMs: 6000,
    },
    healthScore: 97,
    latencyMs: 160,
    successRate: 99.1,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    id: 'pmp_ewallet_tripay',
    paymentMethodId: 'pm_ewallet',
    paymentMethodCode: PaymentMethodCode.EWALLET,
    providerId: 'prv_db_001',
    providerCode: 'TRIPAY',
    priority: 2,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 5000,
    maxAmount: 20000000,
    feeConfiguration: {
      fixedFee: 0,
      percentageFee: 0.015,
      feeBearer: 'CUSTOMER',
    },
    routingConfiguration: {
      weight: 40,
      failoverOrder: 2,
      supportedChannels: ['OVO', 'DANA', 'SHOPEEPAY', 'LINKAJA'],
      customTimeoutMs: 6500,
    },
    healthScore: 98,
    latencyMs: 145,
    successRate: 99.4,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  // Card mappings
  {
    id: 'pmp_card_midtrans',
    paymentMethodId: 'pm_card',
    paymentMethodCode: PaymentMethodCode.CARD,
    providerId: 'prv_db_002',
    providerCode: 'MIDTRANS',
    priority: 1,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 20000,
    maxAmount: 250000000,
    feeConfiguration: {
      fixedFee: 2500,
      percentageFee: 0.024,
      feeBearer: 'MERCHANT',
    },
    routingConfiguration: {
      weight: 70,
      failoverOrder: 1,
      supportedChannels: ['VISA', 'MASTERCARD', 'JCB'],
      customTimeoutMs: 8000,
    },
    healthScore: 96,
    latencyMs: 195,
    successRate: 98.4,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    id: 'pmp_card_xendit',
    paymentMethodId: 'pm_card',
    paymentMethodCode: PaymentMethodCode.CARD,
    providerId: 'prv_db_003',
    providerCode: 'XENDIT',
    priority: 2,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 20000,
    maxAmount: 250000000,
    feeConfiguration: {
      fixedFee: 2500,
      percentageFee: 0.025,
      feeBearer: 'MERCHANT',
    },
    routingConfiguration: {
      weight: 30,
      failoverOrder: 2,
      supportedChannels: ['VISA', 'MASTERCARD', 'JCB', 'GPN'],
      customTimeoutMs: 7500,
    },
    healthScore: 98,
    latencyMs: 170,
    successRate: 98.9,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  // Retail mappings
  {
    id: 'pmp_retail_tripay',
    paymentMethodId: 'pm_retail',
    paymentMethodCode: PaymentMethodCode.RETAIL,
    providerId: 'prv_db_001',
    providerCode: 'TRIPAY',
    priority: 1,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 10000,
    maxAmount: 5000000,
    feeConfiguration: {
      fixedFee: 5000,
      percentageFee: 0,
      feeBearer: 'CUSTOMER',
    },
    routingConfiguration: {
      weight: 100,
      failoverOrder: 1,
      supportedChannels: ['INDOMARET', 'ALFAMART', 'ALFAMIDI', 'POS_INDONESIA'],
      customTimeoutMs: 7000,
    },
    healthScore: 98,
    latencyMs: 150,
    successRate: 99.3,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  // Payment Link mappings
  {
    id: 'pmp_link_engine',
    paymentMethodId: 'pm_payment_link',
    paymentMethodCode: PaymentMethodCode.PAYMENT_LINK,
    providerId: 'prv_db_internal',
    providerCode: 'INTERNAL_CHECKOUT_HUB',
    priority: 1,
    status: PaymentMethodStatus.ACTIVE,
    minAmount: 1000,
    maxAmount: 100000000,
    feeConfiguration: {
      fixedFee: 2000,
      percentageFee: 0.005,
      feeBearer: 'MERCHANT',
    },
    routingConfiguration: {
      weight: 100,
      failoverOrder: 1,
    },
    healthScore: 100,
    latencyMs: 20,
    successRate: 100,
    lastHealthCheck: new Date().toISOString(),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
];

export class PaymentMethodProviderRepository implements BaseRepository<PaymentMethodProviderMapping> {
  private mappings: Map<string, PaymentMethodProviderMapping> = new Map();

  constructor() {
    INITIAL_MAPPINGS.forEach((m) => this.mappings.set(m.id, { ...m }));
  }

  async findById(id: string): Promise<PaymentMethodProviderMapping | null> {
    return this.mappings.get(id) || null;
  }

  async findMany(params?: PaginationParams): Promise<{ data: PaymentMethodProviderMapping[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }

  async findByPaymentMethodId(paymentMethodId: string): Promise<PaymentMethodProviderMapping[]> {
    const list = Array.from(this.mappings.values()).filter((m) => m.paymentMethodId === paymentMethodId);
    return list.sort((a, b) => a.priority - b.priority);
  }

  async findByPaymentMethodCode(code: PaymentMethodCode): Promise<PaymentMethodProviderMapping[]> {
    const list = Array.from(this.mappings.values()).filter((m) => m.paymentMethodCode === code);
    return list.sort((a, b) => a.priority - b.priority);
  }

  async findActiveByMethodCode(code: PaymentMethodCode): Promise<PaymentMethodProviderMapping[]> {
    const list = Array.from(this.mappings.values()).filter(
      (m) => m.paymentMethodCode === code && m.status === PaymentMethodStatus.ACTIVE
    );
    return list.sort((a, b) => a.priority - b.priority);
  }

  async findAll(params?: PaginationParams & {
    paymentMethodId?: string;
    paymentMethodCode?: PaymentMethodCode;
    providerId?: string;
    status?: PaymentMethodStatus;
  }): Promise<{ data: PaymentMethodProviderMapping[]; meta: PaginationMeta }> {
    let list = Array.from(this.mappings.values());

    if (params?.paymentMethodId) {
      list = list.filter((m) => m.paymentMethodId === params.paymentMethodId);
    }

    if (params?.paymentMethodCode) {
      list = list.filter((m) => m.paymentMethodCode === params.paymentMethodCode);
    }

    if (params?.providerId) {
      list = list.filter((m) => m.providerId === params.providerId);
    }

    if (params?.status) {
      list = list.filter((m) => m.status === params.status);
    }

    list.sort((a, b) => a.priority - b.priority);

    const page = params?.page || 1;
    const limit = params?.limit || 50;
    const total = list.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginated = list.slice(start, start + limit);

    return {
      data: paginated,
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

  async create(data: Omit<PaymentMethodProviderMapping, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentMethodProviderMapping> {
    const id = `pmp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const newMapping: PaymentMethodProviderMapping = {
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.mappings.set(id, newMapping);
    return { ...newMapping };
  }

  async update(id: string, updates: Partial<PaymentMethodProviderMapping>): Promise<PaymentMethodProviderMapping> {
    const existing = this.mappings.get(id);
    if (!existing) {
      throw new Error(`Mapping with id ${id} not found`);
    }
    const updated: PaymentMethodProviderMapping = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.mappings.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    return this.mappings.delete(id);
  }

  async updateHealth(id: string, healthScore: number, latencyMs: number, successRate: number): Promise<void> {
    const existing = this.mappings.get(id);
    if (existing) {
      existing.healthScore = healthScore;
      existing.latencyMs = latencyMs;
      existing.successRate = successRate;
      existing.lastHealthCheck = new Date().toISOString();
      this.mappings.set(id, existing);
    }
  }
}

export const paymentMethodProviderRepository = new PaymentMethodProviderRepository();
