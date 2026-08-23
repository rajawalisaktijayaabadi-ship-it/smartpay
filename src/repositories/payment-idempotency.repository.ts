import { BaseRepository } from './base.repository';
import { PaymentIdempotencyRecord } from '../types/payment-gateway';
import { PaginationMeta, PaginationParams } from '../types/common';

export class PaymentIdempotencyRepository implements BaseRepository<PaymentIdempotencyRecord> {
  private mockIdempotencyKeys: PaymentIdempotencyRecord[] = [];

  async findById(id: string): Promise<PaymentIdempotencyRecord | null> {
    const item = this.mockIdempotencyKeys.find((i) => i.id === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findByKeyAndScope(key: string, scope: string): Promise<PaymentIdempotencyRecord | null> {
    const item = this.mockIdempotencyKeys.find((i) => i.key === key && i.scope === scope);
    if (!item) return null;

    // Check TTL expiration
    if (new Date(item.expiresAt).getTime() < Date.now()) {
      return null;
    }

    return JSON.parse(JSON.stringify(item));
  }

  async findAll(params?: PaginationParams): Promise<{ data: PaymentIdempotencyRecord[]; meta: PaginationMeta }> {
    const total = this.mockIdempotencyKeys.length;
    const page = params?.page || 1;
    const limit = params?.limit || 50;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginated = this.mockIdempotencyKeys.slice((page - 1) * limit, page * limit);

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

  async findMany(params?: PaginationParams): Promise<{ data: PaymentIdempotencyRecord[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }

  async create(data: Omit<PaymentIdempotencyRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentIdempotencyRecord> {
    const newRecord: PaymentIdempotencyRecord = {
      ...data,
      id: `idem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockIdempotencyKeys.unshift(newRecord);
    return JSON.parse(JSON.stringify(newRecord));
  }

  async update(id: string, data: Partial<PaymentIdempotencyRecord>): Promise<PaymentIdempotencyRecord> {
    const idx = this.mockIdempotencyKeys.findIndex((i) => i.id === id);
    if (idx === -1) {
      throw new Error(`PaymentIdempotencyRecord with id ${id} not found`);
    }

    const updated = {
      ...this.mockIdempotencyKeys[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.mockIdempotencyKeys[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async delete(id: string): Promise<boolean> {
    const idx = this.mockIdempotencyKeys.findIndex((i) => i.id === id);
    if (idx === -1) return false;
    this.mockIdempotencyKeys.splice(idx, 1);
    return true;
  }
}

export const paymentIdempotencyRepository = new PaymentIdempotencyRepository();
