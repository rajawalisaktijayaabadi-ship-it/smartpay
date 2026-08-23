import { IdempotencyRecord } from '../types/transaction';

export class IdempotencyRepository {
  private records: Map<string, IdempotencyRecord> = new Map();

  private getCompositeKey(scope: string, key: string): string {
    return `${scope}::${key}`;
  }

  async find(scope: string, key: string): Promise<IdempotencyRecord | null> {
    const composite = this.getCompositeKey(scope, key);
    const found = this.records.get(composite);
    if (!found) return null;

    // Check expiration
    if (new Date(found.expiresAt).getTime() < Date.now()) {
      this.records.delete(composite);
      return null;
    }
    return found;
  }

  async save(record: Omit<IdempotencyRecord, 'id' | 'createdAt'>): Promise<IdempotencyRecord> {
    const composite = this.getCompositeKey(record.scope, record.key);
    const existing = this.records.get(composite);
    if (existing && new Date(existing.expiresAt).getTime() >= Date.now()) {
      return existing;
    }

    const created: IdempotencyRecord = {
      ...record,
      id: `idem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    this.records.set(composite, created);
    return created;
  }

  async delete(scope: string, key: string): Promise<boolean> {
    return this.records.delete(this.getCompositeKey(scope, key));
  }

  async clear(): Promise<void> {
    this.records.clear();
  }
}

export const idempotencyRepository = new IdempotencyRepository();
