import { BaseRepository } from './base.repository';
import { PaymentWebhookEvent } from '../types/payment-gateway';
import { PaginationMeta, PaginationParams } from '../types/common';

export class PaymentWebhookRepository implements BaseRepository<PaymentWebhookEvent> {
  private mockEvents: PaymentWebhookEvent[] = [];

  async findById(id: string): Promise<PaymentWebhookEvent | null> {
    const item = this.mockEvents.find((e) => e.id === id || e.eventId === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findByProviderAndEventId(providerId: string, eventId: string): Promise<PaymentWebhookEvent | null> {
    const item = this.mockEvents.find((e) => e.providerId === providerId && e.eventId === eventId);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findAll(params?: PaginationParams): Promise<{ data: PaymentWebhookEvent[]; meta: PaginationMeta }> {
    const total = this.mockEvents.length;
    const page = params?.page || 1;
    const limit = params?.limit || 50;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginated = this.mockEvents.slice((page - 1) * limit, page * limit);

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

  async findMany(params?: PaginationParams): Promise<{ data: PaymentWebhookEvent[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }

  async create(data: Omit<PaymentWebhookEvent, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentWebhookEvent> {
    const newEvent: PaymentWebhookEvent = {
      ...data,
      id: `wh_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockEvents.unshift(newEvent);
    return JSON.parse(JSON.stringify(newEvent));
  }

  async update(id: string, data: Partial<PaymentWebhookEvent>): Promise<PaymentWebhookEvent> {
    const idx = this.mockEvents.findIndex((e) => e.id === id || e.eventId === id);
    if (idx === -1) {
      throw new Error(`PaymentWebhookEvent with id ${id} not found`);
    }

    const updated = {
      ...this.mockEvents[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.mockEvents[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async delete(id: string): Promise<boolean> {
    const idx = this.mockEvents.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    this.mockEvents.splice(idx, 1);
    return true;
  }
}

export const paymentWebhookRepository = new PaymentWebhookRepository();
