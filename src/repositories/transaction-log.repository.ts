import { TransactionLog, TransactionEventType, TransactionStatus } from '../types/transaction';

export class TransactionLogRepository {
  private logs: TransactionLog[] = [
    {
      id: 'log_01',
      transactionId: 'TRX-20260821-0002',
      eventType: TransactionEventType.TRANSACTION_CREATED,
      newStatus: TransactionStatus.INITIATED,
      message: 'Transaksi PLN Prabayar dibuat oleh customer',
      source: 'API',
      actorType: 'USER',
      actorId: 'usr_cust_01',
      metadata: { product: 'PLN250', amount: 250000 },
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'log_02',
      transactionId: 'TRX-20260821-0002',
      eventType: TransactionEventType.STATUS_CHANGED,
      previousStatus: TransactionStatus.INITIATED,
      newStatus: TransactionStatus.PROCESSING,
      message: 'Transaksi diteruskan ke Provider IAK',
      source: 'TRANSACTION_ENGINE',
      actorType: 'SYSTEM',
      metadata: { provider: 'IAK' },
      createdAt: new Date(Date.now() - 86400000 + 400).toISOString(),
    },
    {
      id: 'log_03',
      transactionId: 'TRX-20260821-0002',
      eventType: TransactionEventType.TRANSACTION_SUCCESS,
      previousStatus: TransactionStatus.PROCESSING,
      newStatus: TransactionStatus.SUCCESS,
      message: 'Provider mengembalikan kode RC 00 (SUCCESS). SN Token diterbitkan.',
      source: 'PROVIDER_ADAPTER',
      actorType: 'PROVIDER',
      actorId: 'IAK',
      metadata: { sn: '4532-9012-4411-8890', providerRef: 'IAK-PLN-998822' },
      createdAt: new Date(Date.now() - 86400000 + 1200).toISOString(),
    },
    {
      id: 'log_04',
      transactionId: 'TRX-20260821-0002',
      eventType: TransactionEventType.LEDGER_POSTED,
      previousStatus: TransactionStatus.SUCCESS,
      newStatus: TransactionStatus.SUCCESS,
      message: 'Double-entry journal diposting ke Buku Besar secara imutabel.',
      source: 'LEDGER_ENGINE',
      actorType: 'SYSTEM',
      metadata: { journalId: 'JRN-20260821-0002' },
      createdAt: new Date(Date.now() - 86400000 + 1400).toISOString(),
    },
  ];

  async findByTransactionId(transactionId: string): Promise<TransactionLog[]> {
    return this.logs
      .filter((l) => l.transactionId === transactionId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async append(log: Omit<TransactionLog, 'id' | 'createdAt'>): Promise<TransactionLog> {
    const created: TransactionLog = {
      ...log,
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.logs.push(created);
    return created;
  }

  async findMany(limit = 100): Promise<TransactionLog[]> {
    return [...this.logs]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }
}

export const transactionLogRepository = new TransactionLogRepository();
