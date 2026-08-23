import { BaseRepository } from './base.repository';
import {
  LedgerEntry,
  EntryType,
  FinancialAccountType,
} from '../types/double-entry';
import { PaginationParams, PaginationMeta } from '../types/common';

export class LedgerEntryRepository implements BaseRepository<LedgerEntry> {
  private entries: Map<string, LedgerEntry> = new Map();
  private txIndex: Map<string, string[]> = new Map(); // transactionId -> entryIds
  private journalIndex: Map<string, string[]> = new Map(); // journalId -> entryIds
  private accountIndex: Map<string, string[]> = new Map(); // accountId -> entryIds

  constructor() {
    this.seedInitialEntries();
  }

  private seedInitialEntries(): void {
    const seeds: Array<Omit<LedgerEntry, 'id' | 'createdAt'>> = [
      // Journal 1: Deposit 2,000,000 IDR
      // Debit: PAYMENT_CLEARING (1200), Credit: USER_WALLET (fin_acc_wal_wal_cust_01)
      {
        ledgerTransactionId: 'ltx_ltx_2026_000101',
        journalId: 'jnl_jnl_2026_000101',
        financialAccountId: 'fin_acc_1200',
        accountCode: '1200',
        accountName: 'Payment Gateway Clearing Account',
        accountType: FinancialAccountType.ASSET,
        entryType: EntryType.DEBIT,
        amount: 2000000,
        currency: 'IDR',
        sequence: 1,
        balanceBefore: 0,
        balanceAfter: 2000000,
        description: 'Penerimaan dana deposit via QRIS Instant Settlement',
      },
      {
        ledgerTransactionId: 'ltx_ltx_2026_000101',
        journalId: 'jnl_jnl_2026_000101',
        financialAccountId: 'fin_acc_wal_wal_cust_01',
        accountCode: 'USER_WALLET:wal_cust_01',
        accountName: 'Dompet Utama - Budi Santoso',
        accountType: FinancialAccountType.LIABILITY,
        entryType: EntryType.CREDIT,
        amount: 2000000,
        currency: 'IDR',
        sequence: 2,
        balanceBefore: 12750000,
        balanceAfter: 14750000,
        description: 'Kredit saldo dompet pengguna via QRIS Top-Up',
      },

      // Journal 2: PPOB Purchase 250,000 IDR
      // Debit: USER_WALLET (wal_cust_01), Credit: PROVIDER_PAYABLE (2100)
      {
        ledgerTransactionId: 'ltx_ltx_2026_000102',
        journalId: 'jnl_jnl_2026_000102',
        financialAccountId: 'fin_acc_wal_wal_cust_01',
        accountCode: 'USER_WALLET:wal_cust_01',
        accountName: 'Dompet Utama - Budi Santoso',
        accountType: FinancialAccountType.LIABILITY,
        entryType: EntryType.DEBIT,
        amount: 250000,
        currency: 'IDR',
        sequence: 1,
        balanceBefore: 14750000,
        balanceAfter: 14500000,
        description: 'Debit saldo pembelian Token PLN Prabayar 250k',
      },
      {
        ledgerTransactionId: 'ltx_ltx_2026_000102',
        journalId: 'jnl_jnl_2026_000102',
        financialAccountId: 'fin_acc_2100',
        accountCode: '2100',
        accountName: 'Provider Payable Account (PPOB / Billers)',
        accountType: FinancialAccountType.LIABILITY,
        entryType: EntryType.CREDIT,
        amount: 250000,
        currency: 'IDR',
        sequence: 2,
        balanceBefore: 0,
        balanceAfter: 250000,
        description: 'Hutang settlement biller aggregator PLN',
      },

      // Journal 3: Commission 15,000 IDR
      // Debit: COMMISSION_EXPENSE (5100), Credit: USER_WALLET (wal_cust_03)
      {
        ledgerTransactionId: 'ltx_ltx_2026_000103',
        journalId: 'jnl_jnl_2026_000103',
        financialAccountId: 'fin_acc_5100',
        accountCode: '5100',
        accountName: 'Reseller & Affiliate Commission Expense',
        accountType: FinancialAccountType.EXPENSE,
        entryType: EntryType.DEBIT,
        amount: 15000,
        currency: 'IDR',
        sequence: 1,
        balanceBefore: 0,
        balanceAfter: 15000,
        description: 'Beban komisi afiliasi berjenjang tier Gold',
      },
      {
        ledgerTransactionId: 'ltx_ltx_2026_000103',
        journalId: 'jnl_jnl_2026_000103',
        financialAccountId: 'fin_acc_wal_wal_cust_03',
        accountCode: 'USER_WALLET:wal_cust_03',
        accountName: 'Dompet Reseller - Hendra Wijaya',
        accountType: FinancialAccountType.LIABILITY,
        entryType: EntryType.CREDIT,
        amount: 15000,
        currency: 'IDR',
        sequence: 2,
        balanceBefore: 22335000,
        balanceAfter: 22350000,
        description: 'Pemberian komisi bonus penjualan pulsa & PPOB',
      },
    ];

    seeds.forEach((e, idx) => {
      const id = `ent_seed_${idx + 1}`;
      const entity: LedgerEntry = {
        ...e,
        id,
        createdAt: new Date(Date.now() - 86400000 * (3 - idx * 0.5)).toISOString(),
      };
      this.entries.set(id, entity);
      this.indexEntry(entity);
    });
  }

  private indexEntry(e: LedgerEntry): void {
    if (!this.txIndex.has(e.ledgerTransactionId)) {
      this.txIndex.set(e.ledgerTransactionId, []);
    }
    this.txIndex.get(e.ledgerTransactionId)!.push(e.id);

    if (e.journalId) {
      if (!this.journalIndex.has(e.journalId)) {
        this.journalIndex.set(e.journalId, []);
      }
      this.journalIndex.get(e.journalId)!.push(e.id);
    }

    if (!this.accountIndex.has(e.financialAccountId)) {
      this.accountIndex.set(e.financialAccountId, []);
    }
    this.accountIndex.get(e.financialAccountId)!.push(e.id);
  }

  async findById(id: string): Promise<LedgerEntry | null> {
    const item = this.entries.get(id);
    return item ? { ...item } : null;
  }

  async findByTransactionId(txId: string): Promise<LedgerEntry[]> {
    const ids = this.txIndex.get(txId) || [];
    return ids.map(id => ({ ...this.entries.get(id)! })).sort((a, b) => a.sequence - b.sequence);
  }

  async findByJournalId(journalId: string): Promise<LedgerEntry[]> {
    const ids = this.journalIndex.get(journalId) || [];
    return ids.map(id => ({ ...this.entries.get(id)! })).sort((a, b) => a.sequence - b.sequence);
  }

  async findByAccountId(accountId: string): Promise<LedgerEntry[]> {
    const ids = this.accountIndex.get(accountId) || [];
    return ids.map(id => ({ ...this.entries.get(id)! })).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async create(data: Omit<LedgerEntry, 'id' | 'createdAt'>): Promise<LedgerEntry> {
    const id = `ent_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const entity: LedgerEntry = {
      ...data,
      id,
      createdAt: now,
    };

    this.entries.set(id, entity);
    this.indexEntry(entity);

    return { ...entity };
  }

  async createMany(entries: Array<Omit<LedgerEntry, 'id' | 'createdAt'>>): Promise<LedgerEntry[]> {
    const results: LedgerEntry[] = [];
    for (const e of entries) {
      const created = await this.create(e);
      results.push(created);
    }
    return results;
  }

  async update(id: string, data: Partial<LedgerEntry>): Promise<LedgerEntry> {
    throw new Error('IMMUTABLE_LEDGER_VIOLATION: Cannot update posted ledger entry');
  }

  async delete(id: string): Promise<boolean> {
    throw new Error('IMMUTABLE_LEDGER_VIOLATION: Cannot delete posted ledger entry');
  }

  async findAll(params?: PaginationParams & {
    financialAccountId?: string;
    accountCode?: string;
    entryType?: EntryType;
    journalId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{ data: LedgerEntry[]; meta: PaginationMeta }> {
    let list = Array.from(this.entries.values());

    if (params?.financialAccountId) {
      list = list.filter(e => e.financialAccountId === params.financialAccountId);
    }
    if (params?.accountCode) {
      list = list.filter(e => e.accountCode === params.accountCode);
    }
    if (params?.entryType) {
      list = list.filter(e => e.entryType === params.entryType);
    }
    if (params?.journalId) {
      list = list.filter(e => e.journalId === params.journalId);
    }
    if (params?.dateFrom) {
      list = list.filter(e => new Date(e.createdAt) >= new Date(params.dateFrom!));
    }
    if (params?.dateTo) {
      list = list.filter(e => new Date(e.createdAt) <= new Date(params.dateTo!));
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = list.length;
    const page = params?.page || 1;
    const limit = params?.limit || 50;
    const offset = (page - 1) * limit;
    const paginated = list.slice(offset, offset + limit);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data: paginated.map(e => ({ ...e })),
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

  async findMany(params?: PaginationParams): Promise<{ data: LedgerEntry[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }
}

export const ledgerEntryRepository = new LedgerEntryRepository();
export const doubleEntryItemRepository = ledgerEntryRepository;
