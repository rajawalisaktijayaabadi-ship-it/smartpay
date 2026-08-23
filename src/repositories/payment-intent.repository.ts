import { BaseRepository } from './base.repository';
import {
  PaymentIntent,
  PaymentIntentStatus,
  PaymentIntentQueryParams,
  PaymentGatewayMetrics,
  PaymentMethodCategory,
} from '../types/payment-gateway';
import { PaginationMeta } from '../types/common';

export class PaymentIntentRepository implements BaseRepository<PaymentIntent> {
  // Concurrency mutex lock tracking
  private activeLocks: Map<string, Promise<void>> = new Map();

  private mockIntents: PaymentIntent[] = [
    {
      id: 'pi_db_001',
      intentId: 'PI-20260823-88901',
      userId: 'usr_cust_01',
      merchantId: 'mch_smartpay_main',
      orderId: 'ORD-INV-2026-001',
      transactionId: 'TRX-20260821-0001',
      amount: 100000,
      currency: 'IDR',
      description: 'Pembayaran Tagihan Listrik PLN 50.000',
      customerName: 'Budi Santoso',
      customerEmail: 'budi.santoso@example.com',
      customerPhone: '081234567890',
      status: PaymentIntentStatus.SUCCEEDED,
      selectedPaymentMethod: PaymentMethodCategory.QRIS,
      selectedProviderId: 'PRV-TRIPAY',
      refundedAmount: 0,
      expiresAt: new Date(Date.now() - 3600000).toISOString(),
      metadata: { qrString: '00020101021226590014ID.LINKAJA.WWW01189360091100223344555204581253033605802ID5914SMARTPAY STORE6007JAKARTA61051295062070703A016304E67A' },
      createdAt: new Date(Date.now() - 7200000).toISOString(),
      updatedAt: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'pi_db_002',
      intentId: 'PI-20260823-88902',
      userId: 'usr_cust_01',
      merchantId: 'mch_smartpay_main',
      orderId: 'ORD-INV-2026-002',
      transactionId: 'TRX-20260821-0002',
      amount: 250000,
      currency: 'IDR',
      description: 'Top Up Saldo E-Wallet DANA',
      customerName: 'Siti Aminah',
      customerEmail: 'siti.aminah@example.com',
      customerPhone: '081987654321',
      status: PaymentIntentStatus.SUCCEEDED,
      selectedPaymentMethod: PaymentMethodCategory.VIRTUAL_ACCOUNT,
      selectedProviderId: 'PRV-MIDTRANS',
      refundedAmount: 0,
      expiresAt: new Date(Date.now() - 1800000).toISOString(),
      metadata: { virtualAccountNumber: '8800112233445566', bankCode: 'BCA' },
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      updatedAt: new Date(Date.now() - 1800000).toISOString(),
    },
    {
      id: 'pi_db_003',
      intentId: 'PI-20260823-88903',
      userId: 'usr_cust_02',
      merchantId: 'mch_smartpay_main',
      orderId: 'ORD-INV-2026-003',
      amount: 500000,
      currency: 'IDR',
      description: 'Tiket Kereta Eksekutif Bandung-Gambir',
      customerName: 'Ahmad Fauzi',
      customerEmail: 'ahmad.fauzi@example.com',
      customerPhone: '081299887766',
      status: PaymentIntentStatus.REQUIRES_PAYMENT,
      selectedPaymentMethod: PaymentMethodCategory.QRIS,
      selectedProviderId: 'PRV-TRIPAY',
      refundedAmount: 0,
      expiresAt: new Date(Date.now() + 1800000).toISOString(), // Active 30m
      metadata: { qrString: '00020101021226590014ID.DANA.WWW01189360091100223344555204581253033605802ID5914SMARTPAY STORE6007JAKARTA61051295062070703A016304C91B' },
      createdAt: new Date(Date.now() - 600000).toISOString(),
      updatedAt: new Date(Date.now() - 600000).toISOString(),
    },
    {
      id: 'pi_db_004',
      intentId: 'PI-20260823-88904',
      userId: 'usr_cust_03',
      merchantId: 'mch_smartpay_main',
      orderId: 'ORD-INV-2026-004',
      amount: 75000,
      currency: 'IDR',
      description: 'Paket Data Telkomsel 25GB',
      customerName: 'Dewi Lestari',
      customerEmail: 'dewi.lestari@example.com',
      customerPhone: '082133445566',
      status: PaymentIntentStatus.EXPIRED,
      selectedPaymentMethod: PaymentMethodCategory.VIRTUAL_ACCOUNT,
      selectedProviderId: 'PRV-XENDIT',
      refundedAmount: 0,
      expiresAt: new Date(Date.now() - 86400000).toISOString(),
      metadata: { virtualAccountNumber: '9900887766554433', bankCode: 'BRI' },
      createdAt: new Date(Date.now() - 90000000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
    }
  ];

  /**
   * Acquire mutex lock for atomic processing on a specific intent
   */
  async acquireLock(intentId: string): Promise<() => void> {
    while (this.activeLocks.has(intentId)) {
      await this.activeLocks.get(intentId);
    }

    let releaseLock!: () => void;
    const lockPromise = new Promise<void>((resolve) => {
      releaseLock = resolve;
    });

    this.activeLocks.set(intentId, lockPromise);

    return () => {
      this.activeLocks.delete(intentId);
      releaseLock();
    };
  }

  async findById(id: string): Promise<PaymentIntent | null> {
    const item = this.mockIntents.find((i) => i.id === id || i.intentId === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findByOrderId(orderId: string): Promise<PaymentIntent | null> {
    const item = this.mockIntents.find((i) => i.orderId === orderId);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findByTransactionId(transactionId: string): Promise<PaymentIntent | null> {
    const item = this.mockIntents.find((i) => i.transactionId === transactionId);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findAll(params?: PaymentIntentQueryParams): Promise<{ data: PaymentIntent[]; meta: PaginationMeta }> {
    let filtered = [...this.mockIntents];

    if (params) {
      if (params.status) {
        filtered = filtered.filter((i) => i.status === params.status);
      }
      if (params.paymentMethod && params.paymentMethod !== 'ALL') {
        filtered = filtered.filter((i) => i.selectedPaymentMethod === params.paymentMethod);
      }
      if (params.providerId && params.providerId !== 'ALL') {
        filtered = filtered.filter((i) => i.selectedProviderId === params.providerId);
      }
      if (params.userId) {
        filtered = filtered.filter((i) => i.userId === params.userId);
      }
      if (params.merchantId) {
        filtered = filtered.filter((i) => i.merchantId === params.merchantId);
      }
      if (params.intentId) {
        filtered = filtered.filter((i) => i.intentId.includes(params.intentId!));
      }
      if (params.orderId) {
        filtered = filtered.filter((i) => i.orderId.includes(params.orderId!));
      }
      if (params.search) {
        const query = params.search.toLowerCase();
        filtered = filtered.filter(
          (i) =>
            i.intentId.toLowerCase().includes(query) ||
            i.orderId.toLowerCase().includes(query) ||
            (i.customerName && i.customerName.toLowerCase().includes(query)) ||
            (i.customerPhone && i.customerPhone.includes(query)) ||
            (i.description && i.description.toLowerCase().includes(query))
        );
      }
      if (params.startDate) {
        filtered = filtered.filter((i) => new Date(i.createdAt) >= new Date(params.startDate!));
      }
      if (params.endDate) {
        filtered = filtered.filter((i) => new Date(i.createdAt) <= new Date(params.endDate!));
      }
    }

    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginated = filtered.slice((page - 1) * limit, page * limit);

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

  async findExpiredIntents(currentTime: Date = new Date()): Promise<PaymentIntent[]> {
    return this.mockIntents
      .filter(
        (i) =>
          (i.status === PaymentIntentStatus.REQUIRES_PAYMENT ||
            i.status === PaymentIntentStatus.REQUIRES_ACTION ||
            i.status === PaymentIntentStatus.PROCESSING) &&
          new Date(i.expiresAt).getTime() < currentTime.getTime()
      )
      .map((i) => JSON.parse(JSON.stringify(i)));
  }

  async create(data: Omit<PaymentIntent, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentIntent> {
    const newIntent: PaymentIntent = {
      ...data,
      id: `pi_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockIntents.unshift(newIntent);
    return JSON.parse(JSON.stringify(newIntent));
  }

  async update(id: string, data: Partial<PaymentIntent>): Promise<PaymentIntent> {
    const idx = this.mockIntents.findIndex((i) => i.id === id || i.intentId === id);
    if (idx === -1) {
      throw new Error(`PaymentIntent with id ${id} not found`);
    }

    const updated = {
      ...this.mockIntents[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.mockIntents[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async delete(id: string): Promise<boolean> {
    const idx = this.mockIntents.findIndex((i) => i.id === id || i.intentId === id);
    if (idx === -1) return false;
    this.mockIntents.splice(idx, 1);
    return true;
  }

  async getMetrics(): Promise<PaymentGatewayMetrics> {
    const intents = this.mockIntents;
    const totalIntents = intents.length;
    const totalVolume = intents.reduce((acc, i) => acc + i.amount, 0);

    const succeeded = intents.filter((i) => i.status === PaymentIntentStatus.SUCCEEDED);
    const succeededCount = succeeded.length;
    const succeededVolume = succeeded.reduce((acc, i) => acc + i.amount, 0);

    const processingCount = intents.filter((i) => i.status === PaymentIntentStatus.PROCESSING).length;
    const requiresPaymentCount = intents.filter(
      (i) => i.status === PaymentIntentStatus.REQUIRES_PAYMENT || i.status === PaymentIntentStatus.REQUIRES_ACTION
    ).length;
    const failedCount = intents.filter((i) => i.status === PaymentIntentStatus.FAILED).length;
    const expiredCount = intents.filter((i) => i.status === PaymentIntentStatus.EXPIRED).length;
    const refundedCount = intents.filter((i) => i.status === PaymentIntentStatus.REFUNDED).length;
    const partiallyRefundedCount = intents.filter((i) => i.status === PaymentIntentStatus.PARTIALLY_REFUNDED).length;
    const refundedVolume = intents.reduce((acc, i) => acc + (i.refundedAmount || 0), 0);

    const successRate = totalIntents > 0 ? (succeededCount / totalIntents) * 100 : 0;

    return {
      totalIntents,
      totalVolume,
      succeededCount,
      succeededVolume,
      processingCount,
      requiresPaymentCount,
      failedCount,
      expiredCount,
      refundedCount,
      partiallyRefundedCount,
      refundedVolume,
      successRate,
      reconciliationPendingCount: 0,
      reconciliationMismatchCount: 0,
    };
  }

  async findMany(params?: any): Promise<{ data: PaymentIntent[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }
}

export const paymentIntentRepository = new PaymentIntentRepository();
