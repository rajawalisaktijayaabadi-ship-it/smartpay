import { BaseRepository } from './base.repository';
import {
  FinancialAccount,
  FinancialAccountType,
  AccountStatus,
  OwnerType,
  SystemAccountCode,
} from '../types/double-entry';
import { PaginationParams, PaginationMeta } from '../types/common';

export class FinancialAccountRepository implements BaseRepository<FinancialAccount> {
  private accounts: Map<string, FinancialAccount> = new Map();
  private codeIndex: Map<string, string> = new Map(); // code -> id
  private walletIndex: Map<string, string> = new Map(); // walletId -> id

  constructor() {
    this.seedSystemAccounts();
  }

  private seedSystemAccounts(): void {
    const defaultAccounts: Array<Omit<FinancialAccount, 'id' | 'createdAt' | 'updatedAt'>> = [
      {
        accountCode: SystemAccountCode.CASH,
        accountName: 'Kas & Setara Kas (Cash on Hand)',
        accountType: FinancialAccountType.ASSET,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 5000000000, // 5 Miliar IDR petty cash pool
        description: 'Physical & petty cash operational pool',
      },
      {
        accountCode: SystemAccountCode.BANK,
        accountName: 'Bank Settlement Account (BI-FAST / RTGS Liquidity)',
        accountType: FinancialAccountType.ASSET,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 25000000000, // 25 Miliar IDR bank reserve
        description: 'Direct bank settlement & liquidity holding account',
      },
      {
        accountCode: SystemAccountCode.PAYMENT_CLEARING,
        accountName: 'Payment Gateway Clearing Account',
        accountType: FinancialAccountType.ASSET,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 0,
        description: 'In-transit incoming deposits and settlement clearing pool',
      },
      {
        accountCode: SystemAccountCode.USER_WALLET,
        accountName: 'Master User Wallets Liability',
        accountType: FinancialAccountType.LIABILITY,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 14750000, // Initial customer balances aggregate
        description: 'Master parent liability account for all customer stored values',
      },
      {
        accountCode: SystemAccountCode.PROVIDER_PAYABLE,
        accountName: 'Provider Payable Account (PPOB / Billers)',
        accountType: FinancialAccountType.LIABILITY,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 0,
        description: 'Payables to PPOB and telco service providers',
      },
      {
        accountCode: SystemAccountCode.MERCHANT_PAYABLE,
        accountName: 'Merchant Settlement Payable',
        accountType: FinancialAccountType.LIABILITY,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 0,
        description: 'Pending payout obligations to payment merchants',
      },
      {
        accountCode: SystemAccountCode.COMMISSION_PAYABLE,
        accountName: 'Commission Payable Pool',
        accountType: FinancialAccountType.LIABILITY,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 0,
        description: 'Accrued reseller and partner affiliate commissions',
      },
      {
        accountCode: SystemAccountCode.REFUND_PAYABLE,
        accountName: 'Disputed & Refund Payable Pool',
        accountType: FinancialAccountType.LIABILITY,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 0,
        description: 'Reserved funds for customer disputed refunds',
      },
      {
        accountCode: SystemAccountCode.EQUITY_RETAINED,
        accountName: 'Modal Ditempatkan & Laba Ditahan',
        accountType: FinancialAccountType.EQUITY,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 30000000000,
        description: 'Platform retained capital and equity surplus',
      },
      {
        accountCode: SystemAccountCode.PLATFORM_REVENUE,
        accountName: 'Platform Processing & Markup Revenue',
        accountType: FinancialAccountType.REVENUE,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 0,
        description: 'Core processing and gateway service markup revenue',
      },
      {
        accountCode: SystemAccountCode.FEE_REVENUE,
        accountName: 'Transaction Processing Fee Revenue',
        accountType: FinancialAccountType.REVENUE,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 0,
        description: 'Customer processing fees and convenience surcharges',
      },
      {
        accountCode: SystemAccountCode.CASHBACK_EXPENSE,
        accountName: 'Cashback & Promo Marketing Expense',
        accountType: FinancialAccountType.EXPENSE,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 0,
        description: 'Platform loyalty and promo cashback disbursements',
      },
      {
        accountCode: SystemAccountCode.COMMISSION_EXPENSE,
        accountName: 'Reseller & Affiliate Commission Expense',
        accountType: FinancialAccountType.EXPENSE,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 0,
        description: 'Disbursed multi-tier reseller commissions',
      },
      {
        accountCode: SystemAccountCode.SUSPENSE,
        accountName: 'Suspense & Reconciliation Clearing',
        accountType: FinancialAccountType.ASSET,
        ownerType: OwnerType.SYSTEM,
        currency: 'IDR',
        status: AccountStatus.ACTIVE,
        balance: 0,
        description: 'Temporary holding account for reconciliation discrepancies',
      },
    ];

    defaultAccounts.forEach((acc, index) => {
      const id = `fin_acc_${acc.accountCode}`;
      const now = new Date().toISOString();
      const entity: FinancialAccount = {
        ...acc,
        id,
        createdAt: now,
        updatedAt: now,
      };
      this.accounts.set(id, entity);
      this.codeIndex.set(acc.accountCode, id);
    });

    // Seed default customer wallet accounts
    this.findOrCreateForWallet('wal_cust_01', 'Dompet Utama - Budi Santoso', 14750000);
    this.findOrCreateForWallet('wal_cust_02', 'Dompet Mitra - Siti Rahma', 8500000);
    this.findOrCreateForWallet('wal_cust_03', 'Dompet Reseller - Hendra Wijaya', 22350000);
  }

  async findById(id: string): Promise<FinancialAccount | null> {
    const acc = this.accounts.get(id);
    return acc ? { ...acc } : null;
  }

  async findByCode(code: string): Promise<FinancialAccount | null> {
    const id = this.codeIndex.get(code);
    if (!id) return null;
    return this.findById(id);
  }

  async findByWalletId(walletId: string): Promise<FinancialAccount | null> {
    const id = this.walletIndex.get(walletId);
    if (!id) {
      // Check code matching USER_WALLET:walletId
      const code = `USER_WALLET:${walletId}`;
      const accId = this.codeIndex.get(code);
      if (accId) return this.findById(accId);
      return null;
    }
    return this.findById(id);
  }

  async findOrCreateForWallet(walletId: string, walletName?: string, initialBalance = 0): Promise<FinancialAccount> {
    const existing = await this.findByWalletId(walletId);
    if (existing) return existing;

    const id = `fin_acc_wal_${walletId}`;
    const code = `USER_WALLET:${walletId}`;
    const parent = await this.findByCode(SystemAccountCode.USER_WALLET);
    const now = new Date().toISOString();

    const newAcc: FinancialAccount = {
      id,
      accountCode: code,
      accountName: walletName || `Sub-Account Wallet (${walletId})`,
      accountType: FinancialAccountType.LIABILITY,
      ownerType: OwnerType.WALLET,
      ownerId: walletId,
      currency: 'IDR',
      status: AccountStatus.ACTIVE,
      parentAccountId: parent?.id,
      balance: initialBalance,
      description: `Customer wallet financial account linked to ${walletId}`,
      createdAt: now,
      updatedAt: now,
    };

    this.accounts.set(id, newAcc);
    this.codeIndex.set(code, id);
    this.walletIndex.set(walletId, id);

    return { ...newAcc };
  }

  async create(data: Omit<FinancialAccount, 'id' | 'createdAt' | 'updatedAt'>): Promise<FinancialAccount> {
    if (this.codeIndex.has(data.accountCode)) {
      throw new Error(`Financial account code '${data.accountCode}' already exists`);
    }

    const id = `fin_acc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    const newAcc: FinancialAccount = {
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    };

    this.accounts.set(id, newAcc);
    this.codeIndex.set(data.accountCode, id);
    if (data.ownerType === OwnerType.WALLET && data.ownerId) {
      this.walletIndex.set(data.ownerId, id);
    }

    return { ...newAcc };
  }

  async update(id: string, data: Partial<FinancialAccount>): Promise<FinancialAccount> {
    const existing = this.accounts.get(id);
    if (!existing) {
      throw new Error(`Financial account '${id}' not found`);
    }

    const updated: FinancialAccount = {
      ...existing,
      ...data,
      updatedAt: new Date().toISOString(),
    };

    this.accounts.set(id, updated);
    return { ...updated };
  }

  async updateBalance(id: string, newBalance: number): Promise<FinancialAccount> {
    const existing = this.accounts.get(id);
    if (!existing) {
      throw new Error(`Financial account '${id}' not found`);
    }

    const updated: FinancialAccount = {
      ...existing,
      balance: Math.round(newBalance),
      updatedAt: new Date().toISOString(),
    };

    this.accounts.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    const acc = this.accounts.get(id);
    if (!acc) return false;
    if (acc.ownerType === OwnerType.SYSTEM) {
      throw new Error(`Cannot delete system account '${acc.accountCode}'`);
    }
    this.codeIndex.delete(acc.accountCode);
    if (acc.ownerId) this.walletIndex.delete(acc.ownerId);
    return this.accounts.delete(id);
  }

  async findAll(params?: PaginationParams & {
    accountType?: FinancialAccountType;
    status?: AccountStatus;
    ownerType?: OwnerType;
    search?: string;
  }): Promise<{ data: FinancialAccount[]; meta: PaginationMeta }> {
    let result = Array.from(this.accounts.values());

    if (params?.accountType) {
      result = result.filter(a => a.accountType === params.accountType);
    }
    if (params?.status) {
      result = result.filter(a => a.status === params.status);
    }
    if (params?.ownerType) {
      result = result.filter(a => a.ownerType === params.ownerType);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      result = result.filter(a =>
        a.accountCode.toLowerCase().includes(q) ||
        a.accountName.toLowerCase().includes(q) ||
        (a.description && a.description.toLowerCase().includes(q))
      );
    }

    // Sort by code naturally
    result.sort((a, b) => a.accountCode.localeCompare(b.accountCode));

    const total = result.length;
    const page = params?.page || 1;
    const limit = params?.limit || 50;
    const offset = (page - 1) * limit;
    const paginated = result.slice(offset, offset + limit);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data: paginated.map(a => ({ ...a })),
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

  async findMany(params?: PaginationParams): Promise<{ data: FinancialAccount[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }
}

export const financialAccountRepository = new FinancialAccountRepository();
