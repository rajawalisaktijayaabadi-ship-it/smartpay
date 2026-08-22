import { BaseRepository } from './base.repository';
import { Transaction, TransactionCategory } from '../types/transaction';
import { TransactionStatus } from '../constants/transaction-status';
import { PaymentMethodType } from '../constants/payment-status';
import { PaginationParams, PaginationMeta } from '../types/common';

export class TransactionRepository implements BaseRepository<Transaction> {
  private mockTransactions: Transaction[] = [
    {
      id: 'trx_01',
      transactionNo: 'TRX-20260821-0001',
      orderId: 'DEP-2026-001',
      userId: 'usr_cust_01',
      category: TransactionCategory.DEPOSIT,
      amount: 2000000,
      fee: 0,
      adminFee: 0,
      totalAmount: 2000000,
      status: TransactionStatus.SUCCESS,
      paymentMethod: PaymentMethodType.QRIS,
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'trx_02',
      transactionNo: 'TRX-20260821-0002',
      orderId: 'PPOB-PLN-001',
      userId: 'usr_cust_01',
      category: TransactionCategory.PPOB_PLN,
      amount: 250000,
      fee: 2500,
      adminFee: 0,
      totalAmount: 252500,
      status: TransactionStatus.SUCCESS,
      paymentMethod: PaymentMethodType.WALLET_BALANCE,
      productCode: 'PLN250',
      productName: 'PLN Prepaid Token 250.000',
      customerAccountNo: '542109876543',
      providerCode: 'IAK',
      providerReference: 'IAK-PLN-998822',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'trx_03',
      transactionNo: 'TRX-20260821-0003',
      orderId: 'PG-ORD-8871',
      userId: 'usr_merchant_01',
      merchantId: 'mer_01',
      category: TransactionCategory.PAYMENT_GATEWAY_CHARGE,
      amount: 1450000,
      fee: 10150,
      adminFee: 0,
      totalAmount: 1450000,
      status: TransactionStatus.SUCCESS,
      paymentMethod: PaymentMethodType.QRIS,
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
  ];

  async findById(id: string): Promise<Transaction | null> {
    return this.mockTransactions.find((t) => t.id === id || t.transactionNo === id || t.orderId === id) || null;
  }

  async findByIdempotencyKey(key: string): Promise<Transaction | null> {
    return this.mockTransactions.find((t) => t.idempotencyKey === key) || null;
  }

  async findByUserId(userId: string, params?: PaginationParams): Promise<{ data: Transaction[]; meta: PaginationMeta }> {
    let list = this.mockTransactions.filter((t) => t.userId === userId || t.merchantId === userId);
    const page = params?.page || 1;
    const limit = params?.limit || 20;

    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter((t) => t.transactionNo.toLowerCase().includes(q) || t.orderId.toLowerCase().includes(q));
    }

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
    let list = [...this.mockTransactions];
    const page = params?.page || 1;
    const limit = params?.limit || 20;

    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter((t) => t.transactionNo.toLowerCase().includes(q) || t.orderId.toLowerCase().includes(q));
    }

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

  async create(entity: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<Transaction> {
    const newTrx: Transaction = {
      ...entity,
      id: `trx_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockTransactions.unshift(newTrx);
    return newTrx;
  }

  async update(id: string, updates: Partial<Transaction>): Promise<Transaction> {
    const index = this.mockTransactions.findIndex((t) => t.id === id);
    if (index === -1) throw new Error('Transaction not found');
    this.mockTransactions[index] = {
      ...this.mockTransactions[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.mockTransactions[index];
  }

  async delete(id: string): Promise<boolean> {
    const len = this.mockTransactions.length;
    this.mockTransactions = this.mockTransactions.filter((t) => t.id !== id);
    return this.mockTransactions.length < len;
  }
}

export const transactionRepository = new TransactionRepository();
