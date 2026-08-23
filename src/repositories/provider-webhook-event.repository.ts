import { ProviderWebhookEvent } from '../types/transaction';

export class ProviderWebhookEventRepository {
  private events: ProviderWebhookEvent[] = [];

  async findByProviderAndEventId(providerId: string, eventId: string): Promise<ProviderWebhookEvent | null> {
    return this.events.find((e) => e.providerId === providerId && e.eventId === eventId) || null;
  }

  async save(event: Omit<ProviderWebhookEvent, 'id' | 'createdAt'>): Promise<ProviderWebhookEvent> {
    const existing = await this.findByProviderAndEventId(event.providerId, event.eventId);
    if (existing) return existing;

    const created: ProviderWebhookEvent = {
      ...event,
      id: `wh_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.events.push(created);
    return created;
  }

  async markProcessed(id: string): Promise<void> {
    const evt = this.events.find((e) => e.id === id);
    if (evt) {
      evt.processed = true;
      evt.processedAt = new Date().toISOString();
    }
  }

  async findMany(): Promise<ProviderWebhookEvent[]> {
    return [...this.events].reverse();
  }
}

export const providerWebhookEventRepository = new ProviderWebhookEventRepository();
