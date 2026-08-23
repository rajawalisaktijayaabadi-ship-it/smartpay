import { ReconciliationLog } from '../types/wallet';

export class ReconciliationRepository {
  private mockLogs: ReconciliationLog[] = [
    {
      id: 'rec_01',
      walletId: 'wal_cust_01',
      userId: 'usr_cust_01',
      userEmail: 'budi.santoso@example.com',
      ledgerBalance: 1750000,
      materializedBalance: 1750000,
      difference: 0,
      status: 'MATCH',
      notes: 'Rekonsiliasi otomatis harian ISO 27001 - Konsisten',
      checkedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    },
    {
      id: 'rec_02',
      walletId: 'wal_merchant_01',
      userId: 'usr_merchant_01',
      userEmail: 'merchant@tokoberkah.com',
      ledgerBalance: 45850000,
      materializedBalance: 45850000,
      difference: 0,
      status: 'MATCH',
      notes: 'Rekonsiliasi otomatis settlement QRIS - Konsisten',
      checkedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    },
    {
      id: 'rec_03',
      walletId: 'wal_reseller_01',
      userId: 'usr_reseller_01',
      userEmail: 'reseller.top@digitalmedia.id',
      ledgerBalance: 12400000,
      materializedBalance: 12400000,
      difference: 0,
      status: 'MATCH',
      notes: 'Rekonsiliasi harian wallet reseller - Konsisten',
      checkedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    },
  ];

  async getLogs(): Promise<ReconciliationLog[]> {
    return [...this.mockLogs];
  }

  async addLog(log: Omit<ReconciliationLog, 'id' | 'createdAt' | 'updatedAt'>): Promise<ReconciliationLog> {
    const newLog: ReconciliationLog = {
      ...log,
      id: `rec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockLogs.unshift(newLog);
    return newLog;
  }
}

export const reconciliationRepository = new ReconciliationRepository();
