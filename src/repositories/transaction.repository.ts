import { BaseRepository } from './base.repository';
import {
  Transaction,
  TransactionStatus,
  TransactionType,
  ServiceType,
  TransactionCategory,
  TransactionQueryParams,
  TransactionMetrics,
} from '../types/transaction';
import { PaymentMethodType } from '../constants/payment-status';
import { PaginationParams, PaginationMeta } from '../types/common';

export class TransactionRepository implements BaseRepository<Transaction> {
  // In-memory persistent mock database table
  private mockTransactions: Transaction[] = [
    {
      id: 'trx_01',
      transactionId: 'TRX-20260821-0001',
      transactionNo: 'TRX-20260821-0001',
      orderId: 'DEP-2026-001',
      userId: 'usr_cust_01',
      transactionType: TransactionType.DEPOSIT,
      serviceType: ServiceType.DEPOSIT,
      category: TransactionCategory.DEPOSIT,
      amount: 2000000,
      feeAmount: 0,
      discountAmount: 0,
      cashbackAmount: 0,
      commissionAmount: 0,
      totalAmount: 2000000,
      refundedAmount: 0,
      currency: 'IDR',
      status: TransactionStatus.SUCCESS,
      paymentMethod: PaymentMethodType.QRIS,
      paymentReference: 'PAY-QRIS-991122',
      attemptCount: 1,
      maxAttempts: 3,
      completedAt: new Date(Date.now() - 86400000 * 2 + 3000).toISOString(),
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'trx_02',
      transactionId: 'TRX-20260821-0002',
      transactionNo: 'TRX-20260821-0002',
      orderId: 'PPOB-PLN-001',
      userId: 'usr_cust_01',
      transactionType: TransactionType.PPOB,
      serviceType: ServiceType.PLN,
      category: TransactionCategory.PPOB_PLN,
      amount: 250000,
      feeAmount: 2500,
      discountAmount: 0,
      cashbackAmount: 500,
      commissionAmount: 1000,
      totalAmount: 252500,
      refundedAmount: 0,
      currency: 'IDR',
      status: TransactionStatus.SUCCESS,
      paymentMethod: PaymentMethodType.WALLET_BALANCE,
      productCode: 'PLN250',
      productName: 'PLN Prepaid Token 250.000',
      customerAccountNo: '542109876543',
      customerPhone: '081234567890',
      providerId: 'IAK',
      providerReference: 'IAK-PLN-998822',
      attemptCount: 1,
      maxAttempts: 3,
      processedAt: new Date(Date.now() - 86400000 + 400).toISOString(),
      completedAt: new Date(Date.now() - 86400000 + 1200).toISOString(),
      metadata: { sn: '4532-9012-4411-8890', kwh: '148.2' },
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'trx_03',
      transactionId: 'TRX-20260821-0003',
      transactionNo: 'TRX-20260821-0003',
      orderId: 'PG-ORD-8871',
      userId: 'usr_merchant_01',
      merchantId: 'mer_01',
      transactionType: TransactionType.PAYMENT,
      serviceType: ServiceType.PAYMENT,
      category: TransactionCategory.PAYMENT_GATEWAY_CHARGE,
      amount: 1450000,
      feeAmount: 10150,
      discountAmount: 0,
      cashbackAmount: 0,
      commissionAmount: 0,
      totalAmount: 1450000,
      refundedAmount: 0,
      currency: 'IDR',
      status: TransactionStatus.SUCCESS,
      paymentMethod: PaymentMethodType.QRIS,
      paymentReference: 'TRIPAY-QR-8871',
      providerId: 'TRIPAY',
      providerReference: 'TP-INV-992211',
      customerEmail: 'customer@tokoroti.com',
      attemptCount: 1,
      maxAttempts: 3,
      processedAt: new Date(Date.now() - 3600000 * 4 + 300).toISOString(),
      completedAt: new Date(Date.now() - 3600000 * 4 + 1100).toISOString(),
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
    {
      id: 'trx_04',
      transactionId: 'TRX-20260822-0004',
      transactionNo: 'TRX-20260822-0004',
      orderId: 'PPOB-TEL-004',
      userId: 'usr_cust_01',
      transactionType: TransactionType.PPOB,
      serviceType: ServiceType.PULSA,
      category: TransactionCategory.PPOB_PULSA,
      amount: 50000,
      feeAmount: 1000,
      discountAmount: 2000,
      cashbackAmount: 500,
      commissionAmount: 500,
      totalAmount: 49000,
      refundedAmount: 0,
      currency: 'IDR',
      status: TransactionStatus.SUCCESS,
      paymentMethod: PaymentMethodType.WALLET_BALANCE,
      productCode: 'TELKOMSEL50K',
      productName: 'Pulsa Telkomsel 50.000 Reguler',
      customerPhone: '081234567890',
      providerId: 'IAK',
      providerReference: 'IAK-PULSA-11029',
      attemptCount: 1,
      maxAttempts: 3,
      processedAt: new Date(Date.now() - 3600000 * 2 + 200).toISOString(),
      completedAt: new Date(Date.now() - 3600000 * 2 + 800).toISOString(),
      metadata: { sn: 'SN08123456789-20260822' },
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
    {
      id: 'trx_05',
      transactionId: 'TRX-20260822-0005',
      transactionNo: 'TRX-20260822-0005',
      orderId: 'TRAIN-KAI-005',
      userId: 'usr_cust_01',
      transactionType: TransactionType.TICKET,
      serviceType: ServiceType.TRAIN,
      category: TransactionCategory.TRAVEL_TRAIN,
      amount: 380000,
      feeAmount: 7500,
      discountAmount: 0,
      cashbackAmount: 0,
      commissionAmount: 5000,
      totalAmount: 387500,
      refundedAmount: 0,
      currency: 'IDR',
      status: TransactionStatus.PROCESSING,
      paymentMethod: PaymentMethodType.VIRTUAL_ACCOUNT,
      productCode: 'KAI_ARGO_PARAHYANGAN',
      productName: 'Kereta Argo Parahyangan Exec (GMR-BDG)',
      customerPhone: '081234567890',
      customerEmail: 'budi.santoso@smartpay.id',
      providerId: 'KAI_TRAVEL',
      providerReference: 'KAI-BOOK-7711',
      attemptCount: 1,
      maxAttempts: 3,
      processedAt: new Date(Date.now() - 1800000).toISOString(),
      createdAt: new Date(Date.now() - 1800000).toISOString(),
      updatedAt: new Date(Date.now() - 1800000).toISOString(),
    },
  ];

  // In-memory mutex map for atomic row locks (simulating SELECT ... FOR UPDATE)
  private locks: Map<string, Promise<void>> = new Map();

  async acquireLock(key: string): Promise<() => void> {
    while (this.locks.has(key)) {
      await this.locks.get(key);
    }
    let resolveLock!: () => void;
    const lockPromise = new Promise<void>((resolve) => {
      resolveLock = resolve;
    });
    this.locks.set(key, lockPromise);

    return () => {
      this.locks.delete(key);
      resolveLock();
    };
  }

  async findById(id: string): Promise<Transaction | null> {
    return (
      this.mockTransactions.find(
        (t) => t.id === id || t.transactionId === id || t.transactionNo === id || t.orderId === id
      ) || null
    );
  }

  async findByTransactionId(transactionId: string): Promise<Transaction | null> {
    return this.mockTransactions.find((t) => t.transactionId === transactionId || t.id === transactionId) || null;
  }

  async findByOrderId(orderId: string): Promise<Transaction | null> {
    return this.mockTransactions.find((t) => t.orderId === orderId) || null;
  }

  async findByProviderReference(providerId: string, providerReference: string): Promise<Transaction | null> {
    return (
      this.mockTransactions.find(
        (t) => t.providerId === providerId && t.providerReference === providerReference
      ) || null
    );
  }

  async findByPaymentReference(paymentReference: string): Promise<Transaction | null> {
    return this.mockTransactions.find((t) => t.paymentReference === paymentReference) || null;
  }

  async findByIdempotencyKey(key: string): Promise<Transaction | null> {
    return this.mockTransactions.find((t) => t.idempotencyKey === key) || null;
  }

  async findByUserId(userId: string, params?: PaginationParams): Promise<{ data: Transaction[]; meta: PaginationMeta }> {
    return this.findWithFilters({ ...params, userId });
  }

  async findWithFilters(params?: TransactionQueryParams): Promise<{ data: Transaction[]; meta: PaginationMeta }> {
    let list = [...this.mockTransactions];

    if (params?.status) {
      list = list.filter((t) => t.status === params.status);
    }

    if (params?.serviceType) {
      list = list.filter((t) => t.serviceType === params.serviceType);
    }

    if (params?.transactionType) {
      list = list.filter((t) => t.transactionType === params.transactionType);
    }

    if (params?.providerId) {
      list = list.filter((t) => t.providerId === params.providerId);
    }

    if (params?.userId) {
      list = list.filter((t) => t.userId === params.userId || t.merchantId === params.userId || t.resellerId === params.userId);
    }

    if (params?.merchantId) {
      list = list.filter((t) => t.merchantId === params.merchantId);
    }

    if (params?.resellerId) {
      list = list.filter((t) => t.resellerId === params.resellerId);
    }

    if (params?.agentId) {
      list = list.filter((t) => t.agentId === params.agentId);
    }

    if (params?.minAmount !== undefined) {
      list = list.filter((t) => t.amount >= params.minAmount!);
    }

    if (params?.maxAmount !== undefined) {
      list = list.filter((t) => t.amount <= params.maxAmount!);
    }

    if (params?.startDate) {
      const startMs = new Date(params.startDate).getTime();
      list = list.filter((t) => new Date(t.createdAt).getTime() >= startMs);
    }

    if (params?.endDate) {
      const endMs = new Date(params.endDate).getTime();
      list = list.filter((t) => new Date(t.createdAt).getTime() <= endMs);
    }

    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (t) =>
          t.transactionId.toLowerCase().includes(q) ||
          t.orderId.toLowerCase().includes(q) ||
          (t.providerReference && t.providerReference.toLowerCase().includes(q)) ||
          (t.paymentReference && t.paymentReference.toLowerCase().includes(q)) ||
          (t.customerPhone && t.customerPhone.includes(q)) ||
          (t.customerEmail && t.customerEmail.toLowerCase().includes(q)) ||
          (t.customerAccountNo && t.customerAccountNo.includes(q)) ||
          (t.productName && t.productName.toLowerCase().includes(q)) ||
          (t.productCode && t.productCode.toLowerCase().includes(q))
      );
    }

    // Sort newest first
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const page = Math.max(1, params?.page || 1);
    const limit = Math.max(1, params?.limit || 20);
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

  async findMany(params?: PaginationParams): Promise<{ data: Transaction[]; meta: PaginationMeta }> {
    return this.findWithFilters(params);
  }

  async create(entity: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<Transaction> {
    const id = `trx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const transactionId = entity.transactionId || `TRX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(10000000 + Math.random() * 90000000)}`;

    const newTrx: Transaction = {
      ...entity,
      id,
      transactionId,
      transactionNo: transactionId,
      refundedAmount: entity.refundedAmount || 0,
      attemptCount: entity.attemptCount || 0,
      maxAttempts: entity.maxAttempts || 3,
      currency: entity.currency || 'IDR',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.mockTransactions.unshift(newTrx);
    return newTrx;
  }

  async update(id: string, updates: Partial<Transaction>): Promise<Transaction> {
    const index = this.mockTransactions.findIndex((t) => t.id === id || t.transactionId === id);
    if (index === -1) throw new Error(`Transaction ${id} not found`);

    this.mockTransactions[index] = {
      ...this.mockTransactions[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.mockTransactions[index];
  }

  async incrementAttempt(id: string): Promise<Transaction> {
    const trx = await this.findById(id);
    if (!trx) throw new Error(`Transaction ${id} not found`);
    return this.update(trx.id, {
      attemptCount: trx.attemptCount + 1,
    });
  }

  async delete(id: string): Promise<boolean> {
    const len = this.mockTransactions.length;
    this.mockTransactions = this.mockTransactions.filter((t) => t.id !== id && t.transactionId !== id);
    return this.mockTransactions.length < len;
  }

  async getMetrics(): Promise<TransactionMetrics> {
    const list = this.mockTransactions;
    const totalCount = list.length;
    const totalVolume = list.reduce((sum, t) => sum + t.totalAmount, 0);

    const successList = list.filter((t) => t.status === TransactionStatus.SUCCESS);
    const successCount = successList.length;
    const successVolume = successList.reduce((sum, t) => sum + t.totalAmount, 0);

    const pendingCount = list.filter((t) => t.status === TransactionStatus.PENDING).length;
    const processingCount = list.filter((t) => t.status === TransactionStatus.PROCESSING).length;
    const failedCount = list.filter((t) => t.status === TransactionStatus.FAILED).length;
    const expiredCount = list.filter((t) => t.status === TransactionStatus.EXPIRED).length;
    const cancelledCount = list.filter((t) => t.status === TransactionStatus.CANCELLED).length;
    const refundedList = list.filter((t) => t.status === TransactionStatus.REFUNDED);
    const partiallyRefundedList = list.filter((t) => t.status === TransactionStatus.PARTIALLY_REFUNDED);
    const refundedVolume = list.reduce((sum, t) => sum + (t.refundedAmount || 0), 0);

    const retryCount = list.reduce((sum, t) => sum + Math.max(0, t.attemptCount - 1), 0);

    return {
      totalCount,
      totalVolume,
      successCount,
      successVolume,
      pendingCount,
      processingCount,
      failedCount,
      expiredCount,
      cancelledCount,
      refundedCount: refundedList.length,
      partiallyRefundedCount: partiallyRefundedList.length,
      refundedVolume,
      successRate: totalCount > 0 ? (successCount / totalCount) * 100 : 100,
      failureRate: totalCount > 0 ? (failedCount / totalCount) * 100 : 0,
      pendingRate: totalCount > 0 ? ((pendingCount + processingCount) / totalCount) * 100 : 0,
      avgProcessingTimeMs: 1420,
      p95ProcessingTimeMs: 2850,
      p99ProcessingTimeMs: 4100,
      retryCount,
      webhookCount: totalCount * 2,
    };
  }

  // Find transactions stuck in PROCESSING or PENDING for longer than timeoutMs
  async findStuckTransactions(timeoutMs = 60000): Promise<Transaction[]> {
    const cutoff = Date.now() - timeoutMs;
    return this.mockTransactions.filter((t) => {
      if (t.status !== TransactionStatus.PROCESSING && t.status !== TransactionStatus.PENDING) {
        return false;
      }
      const refTime = t.processedAt ? new Date(t.processedAt).getTime() : new Date(t.createdAt).getTime();
      return refTime < cutoff;
    });
  }
}

export const transactionRepository = new TransactionRepository();
