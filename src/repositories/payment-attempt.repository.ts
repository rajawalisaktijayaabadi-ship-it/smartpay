import { BaseRepository } from './base.repository';
import { PaymentAttempt, PaymentAttemptStatus, PaymentMethodCategory } from '../types/payment-gateway';
import { PaginationMeta, PaginationParams } from '../types/common';

export class PaymentAttemptRepository implements BaseRepository<PaymentAttempt> {
  private mockAttempts: PaymentAttempt[] = [
    {
      id: 'pa_db_001',
      attemptId: 'PA-20260823-11001',
      paymentOrderId: 'PO-20260823-77101',
      intentId: 'PI-20260823-88901',
      paymentMethodId: PaymentMethodCategory.QRIS,
      providerId: 'PRV-TRIPAY',
      attemptNumber: 1,
      amount: 100000,
      status: PaymentAttemptStatus.SUCCEEDED,
      providerReference: 'DEV-TRIPAY-QRIS-998811',
      providerPaymentId: 'TP-QRIS-998811',
      startedAt: new Date(Date.now() - 7200000).toISOString(),
      completedAt: new Date(Date.now() - 3600000).toISOString(),
      expiresAt: new Date(Date.now() - 3600000).toISOString(),
      metadata: { qrString: '00020101021226590014ID.LINKAJA.WWW01189360091100223344555204581253033605802ID5914SMARTPAY STORE6007JAKARTA61051295062070703A016304E67A' },
      createdAt: new Date(Date.now() - 7200000).toISOString(),
      updatedAt: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'pa_db_002',
      attemptId: 'PA-20260823-11002',
      paymentOrderId: 'PO-20260823-77102',
      intentId: 'PI-20260823-88902',
      paymentMethodId: PaymentMethodCategory.VIRTUAL_ACCOUNT,
      providerId: 'PRV-MIDTRANS',
      attemptNumber: 1,
      amount: 250000,
      status: PaymentAttemptStatus.SUCCEEDED,
      providerReference: 'MDT-VA-BCA-554433',
      providerPaymentId: 'MIDTRANS-VA-554433',
      startedAt: new Date(Date.now() - 3600000).toISOString(),
      completedAt: new Date(Date.now() - 1800000).toISOString(),
      expiresAt: new Date(Date.now() - 1800000).toISOString(),
      metadata: { virtualAccountNumber: '8800112233445566', bankCode: 'BCA' },
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      updatedAt: new Date(Date.now() - 1800000).toISOString(),
    },
    {
      id: 'pa_db_003',
      attemptId: 'PA-20260823-11003',
      paymentOrderId: 'PO-20260823-77103',
      intentId: 'PI-20260823-88903',
      paymentMethodId: PaymentMethodCategory.QRIS,
      providerId: 'PRV-TRIPAY',
      attemptNumber: 1,
      amount: 500000,
      status: PaymentAttemptStatus.PROCESSING,
      providerReference: 'DEV-TRIPAY-QRIS-998833',
      providerPaymentId: 'TP-QRIS-998833',
      startedAt: new Date(Date.now() - 600000).toISOString(),
      expiresAt: new Date(Date.now() + 1800000).toISOString(),
      metadata: { qrString: '00020101021226590014ID.DANA.WWW01189360091100223344555204581253033605802ID5914SMARTPAY STORE6007JAKARTA61051295062070703A016304C91B' },
      createdAt: new Date(Date.now() - 600000).toISOString(),
      updatedAt: new Date(Date.now() - 600000).toISOString(),
    }
  ];

  async findById(id: string): Promise<PaymentAttempt | null> {
    const item = this.mockAttempts.find((a) => a.id === id || a.attemptId === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findByPaymentOrderId(paymentOrderId: string): Promise<PaymentAttempt[]> {
    return this.mockAttempts
      .filter((a) => a.paymentOrderId === paymentOrderId)
      .sort((a, b) => a.attemptNumber - b.attemptNumber)
      .map((a) => JSON.parse(JSON.stringify(a)));
  }

  async findByIntentId(intentId: string): Promise<PaymentAttempt[]> {
    return this.mockAttempts
      .filter((a) => a.intentId === intentId)
      .sort((a, b) => a.attemptNumber - b.attemptNumber)
      .map((a) => JSON.parse(JSON.stringify(a)));
  }

  async findByProviderReference(providerReference: string): Promise<PaymentAttempt | null> {
    const item = this.mockAttempts.find((a) => a.providerReference === providerReference);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findAll(params?: PaginationParams): Promise<{ data: PaymentAttempt[]; meta: PaginationMeta }> {
    const total = this.mockAttempts.length;
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginated = this.mockAttempts.slice((page - 1) * limit, page * limit);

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

  async findMany(params?: PaginationParams): Promise<{ data: PaymentAttempt[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }

  async create(data: Omit<PaymentAttempt, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentAttempt> {
    const newAttempt: PaymentAttempt = {
      ...data,
      id: `pa_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockAttempts.unshift(newAttempt);
    return JSON.parse(JSON.stringify(newAttempt));
  }

  async update(id: string, data: Partial<PaymentAttempt>): Promise<PaymentAttempt> {
    const idx = this.mockAttempts.findIndex((a) => a.id === id || a.attemptId === id);
    if (idx === -1) {
      throw new Error(`PaymentAttempt with id ${id} not found`);
    }

    const updated = {
      ...this.mockAttempts[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.mockAttempts[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async delete(id: string): Promise<boolean> {
    const idx = this.mockAttempts.findIndex((a) => a.id === id || a.attemptId === id);
    if (idx === -1) return false;
    this.mockAttempts.splice(idx, 1);
    return true;
  }
}

export const paymentAttemptRepository = new PaymentAttemptRepository();
