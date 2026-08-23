import { BaseRepository } from './base.repository';
import { PaymentRefund, RefundStatus } from '../types/payment-gateway';
import { PaginationMeta, PaginationParams } from '../types/common';

export class PaymentRefundRepository implements BaseRepository<PaymentRefund> {
  private mockRefunds: PaymentRefund[] = [];

  async findById(id: string): Promise<PaymentRefund | null> {
    const item = this.mockRefunds.find((r) => r.id === id || r.refundId === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findByIntentId(intentId: string): Promise<PaymentRefund[]> {
    return this.mockRefunds
      .filter((r) => r.paymentIntentId === intentId)
      .map((r) => JSON.parse(JSON.stringify(r)));
  }

  async findAll(params?: PaginationParams): Promise<{ data: PaymentRefund[]; meta: PaginationMeta }> {
    const total = this.mockRefunds.length;
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginated = this.mockRefunds.slice((page - 1) * limit, page * limit);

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

  async findMany(params?: PaginationParams): Promise<{ data: PaymentRefund[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }

  async create(data: Omit<PaymentRefund, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentRefund> {
    const newRefund: PaymentRefund = {
      ...data,
      id: `ref_db_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockRefunds.unshift(newRefund);
    return JSON.parse(JSON.stringify(newRefund));
  }

  async update(id: string, data: Partial<PaymentRefund>): Promise<PaymentRefund> {
    const idx = this.mockRefunds.findIndex((r) => r.id === id || r.refundId === id);
    if (idx === -1) {
      throw new Error(`PaymentRefund with id ${id} not found`);
    }

    const updated = {
      ...this.mockRefunds[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.mockRefunds[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async delete(id: string): Promise<boolean> {
    const idx = this.mockRefunds.findIndex((r) => r.id === id || r.refundId === id);
    if (idx === -1) return false;
    this.mockRefunds.splice(idx, 1);
    return true;
  }
}

export const paymentRefundRepository = new PaymentRefundRepository();
