import { TransactionAttempt } from '../types/transaction';

export class TransactionAttemptRepository {
  private attempts: TransactionAttempt[] = [
    {
      id: 'att_01',
      transactionId: 'TRX-20260821-0002',
      attemptNumber: 1,
      providerId: 'IAK',
      providerReference: 'IAK-PLN-998822',
      requestPayload: { customerNo: '542109876543', productCode: 'PLN250' },
      responsePayload: { rc: '00', status: 'SUCCESS', sn: '4532-9012-4411-8890' },
      status: 'SUCCESS' as any,
      startedAt: new Date(Date.now() - 86400000).toISOString(),
      completedAt: new Date(Date.now() - 86400000 + 1200).toISOString(),
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  async findByTransactionId(transactionId: string): Promise<TransactionAttempt[]> {
    return this.attempts
      .filter((a) => a.transactionId === transactionId)
      .sort((a, b) => a.attemptNumber - b.attemptNumber);
  }

  async getLatestAttempt(transactionId: string): Promise<TransactionAttempt | null> {
    const list = await this.findByTransactionId(transactionId);
    return list.length > 0 ? list[list.length - 1] : null;
  }

  async create(attempt: Omit<TransactionAttempt, 'id' | 'createdAt'>): Promise<TransactionAttempt> {
    const created: TransactionAttempt = {
      ...attempt,
      id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.attempts.push(created);
    return created;
  }

  async update(id: string, updates: Partial<TransactionAttempt>): Promise<TransactionAttempt> {
    const index = this.attempts.findIndex((a) => a.id === id);
    if (index === -1) throw new Error(`Transaction attempt ${id} not found`);
    this.attempts[index] = {
      ...this.attempts[index],
      ...updates,
    };
    return this.attempts[index];
  }
}

export const transactionAttemptRepository = new TransactionAttemptRepository();
