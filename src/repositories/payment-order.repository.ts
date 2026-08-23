import { BaseRepository } from './base.repository';
import { PaymentOrder, PaymentOrderStatus } from '../types/payment-gateway';
import { PaginationMeta, PaginationParams } from '../types/common';

export class PaymentOrderRepository implements BaseRepository<PaymentOrder> {
  private mockOrders: PaymentOrder[] = [
    {
      id: 'po_db_001',
      paymentOrderId: 'PO-20260823-77101',
      intentId: 'PI-20260823-88901',
      transactionId: 'TRX-20260821-0001',
      merchantId: 'mch_smartpay_main',
      amount: 100000,
      currency: 'IDR',
      status: PaymentOrderStatus.SUCCEEDED,
      reference: 'ORD-INV-2026-001',
      expiresAt: new Date(Date.now() - 3600000).toISOString(),
      createdAt: new Date(Date.now() - 7200000).toISOString(),
      updatedAt: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'po_db_002',
      paymentOrderId: 'PO-20260823-77102',
      intentId: 'PI-20260823-88902',
      transactionId: 'TRX-20260821-0002',
      merchantId: 'mch_smartpay_main',
      amount: 250000,
      currency: 'IDR',
      status: PaymentOrderStatus.SUCCEEDED,
      reference: 'ORD-INV-2026-002',
      expiresAt: new Date(Date.now() - 1800000).toISOString(),
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      updatedAt: new Date(Date.now() - 1800000).toISOString(),
    },
    {
      id: 'po_db_003',
      paymentOrderId: 'PO-20260823-77103',
      intentId: 'PI-20260823-88903',
      merchantId: 'mch_smartpay_main',
      amount: 500000,
      currency: 'IDR',
      status: PaymentOrderStatus.PENDING,
      reference: 'ORD-INV-2026-003',
      expiresAt: new Date(Date.now() + 1800000).toISOString(),
      createdAt: new Date(Date.now() - 600000).toISOString(),
      updatedAt: new Date(Date.now() - 600000).toISOString(),
    }
  ];

  async findById(id: string): Promise<PaymentOrder | null> {
    const item = this.mockOrders.find((o) => o.id === id || o.paymentOrderId === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findByIntentId(intentId: string): Promise<PaymentOrder | null> {
    const item = this.mockOrders.find((o) => o.intentId === intentId);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findAll(params?: PaginationParams): Promise<{ data: PaymentOrder[]; meta: PaginationMeta }> {
    const total = this.mockOrders.length;
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginated = this.mockOrders.slice((page - 1) * limit, page * limit);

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

  async findMany(params?: PaginationParams): Promise<{ data: PaymentOrder[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }

  async create(data: Omit<PaymentOrder, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentOrder> {
    const newOrder: PaymentOrder = {
      ...data,
      id: `po_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockOrders.unshift(newOrder);
    return JSON.parse(JSON.stringify(newOrder));
  }

  async update(id: string, data: Partial<PaymentOrder>): Promise<PaymentOrder> {
    const idx = this.mockOrders.findIndex((o) => o.id === id || o.paymentOrderId === id);
    if (idx === -1) {
      throw new Error(`PaymentOrder with id ${id} not found`);
    }

    const updated = {
      ...this.mockOrders[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.mockOrders[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async delete(id: string): Promise<boolean> {
    const idx = this.mockOrders.findIndex((o) => o.id === id || o.paymentOrderId === id);
    if (idx === -1) return false;
    this.mockOrders.splice(idx, 1);
    return true;
  }
}

export const paymentOrderRepository = new PaymentOrderRepository();
