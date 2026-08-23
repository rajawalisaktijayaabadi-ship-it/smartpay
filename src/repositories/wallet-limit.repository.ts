import { WalletLimits, FinancialAccount, FinancialAccountType } from '../types/wallet';

export class WalletLimitRepository {
  private mockLimits: WalletLimits[] = [
    {
      id: 'lim_cust',
      role: 'CUSTOMER',
      minimumDeposit: 10000,
      maximumDeposit: 10000000,
      minimumWithdrawal: 50000,
      maximumWithdrawal: 10000000,
      dailyWithdrawalLimit: 25000000,
      monthlyWithdrawalLimit: 100000000,
      dailyTransactionLimit: 50000000,
      singleTransactionLimit: 10000000,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'lim_agent',
      role: 'AGENT',
      minimumDeposit: 25000,
      maximumDeposit: 50000000,
      minimumWithdrawal: 50000,
      maximumWithdrawal: 50000000,
      dailyWithdrawalLimit: 100000000,
      monthlyWithdrawalLimit: 500000000,
      dailyTransactionLimit: 250000000,
      singleTransactionLimit: 50000000,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'lim_reseller',
      role: 'RESELLER',
      minimumDeposit: 50000,
      maximumDeposit: 100000000,
      minimumWithdrawal: 50000,
      maximumWithdrawal: 100000000,
      dailyWithdrawalLimit: 200000000,
      monthlyWithdrawalLimit: 1000000000,
      dailyTransactionLimit: 500000000,
      singleTransactionLimit: 100000000,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'lim_merchant',
      role: 'MERCHANT',
      minimumDeposit: 100000,
      maximumDeposit: 500000000,
      minimumWithdrawal: 100000,
      maximumWithdrawal: 500000000,
      dailyWithdrawalLimit: 500000000,
      monthlyWithdrawalLimit: 2500000000,
      dailyTransactionLimit: 1000000000,
      singleTransactionLimit: 500000000,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ];

  async getLimitByRole(role: string): Promise<WalletLimits> {
    const lim = this.mockLimits.find((l) => l.role.toUpperCase() === role.toUpperCase());
    if (lim) return lim;
    return this.mockLimits[0]; // fallback to customer
  }

  async getAllLimits(): Promise<WalletLimits[]> {
    return this.mockLimits;
  }
}

export const walletLimitRepository = new WalletLimitRepository();

export class FinancialAccountRepository {
  private mockAccounts: FinancialAccount[] = [
    {
      id: 'acc_01',
      code: 'USER_WALLETS',
      name: 'Liabilitas Saldo Pengguna & Mitra',
      accountType: FinancialAccountType.LIABILITY,
      currency: 'IDR',
      balance: 68250000,
      description: 'Total saldo tersimpan di seluruh wallet',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'acc_02',
      code: 'PLATFORM_REVENUE',
      name: 'Pendapatan Fee Platform SmartPay',
      accountType: FinancialAccountType.REVENUE,
      currency: 'IDR',
      balance: 14250000,
      description: 'Fee transaksi & margin keuntungan',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'acc_03',
      code: 'COMMISSION_POOL',
      name: 'Alokasi Beban Komisi Reseller/Agen',
      accountType: FinancialAccountType.EXPENSE,
      currency: 'IDR',
      balance: 450000,
      description: 'Beban komisi transaksi berjenjang',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'acc_04',
      code: 'CASHBACK_POOL',
      name: 'Alokasi Loyalty & Promosi Cashback',
      accountType: FinancialAccountType.EXPENSE,
      currency: 'IDR',
      balance: 12500,
      description: 'Beban cashback reward pengguna',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'acc_05',
      code: 'SUSPENSE_HOLD',
      name: 'Rekening Penampungan Escrow & Hold',
      accountType: FinancialAccountType.LIABILITY,
      currency: 'IDR',
      balance: 500000,
      description: 'Dana yang sedang dikunci untuk penarikan/order',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: new Date().toISOString(),
    },
  ];

  async getAccounts(): Promise<FinancialAccount[]> {
    return this.mockAccounts;
  }

  async getByCode(code: string): Promise<FinancialAccount | null> {
    return this.mockAccounts.find((a) => a.code === code) || null;
  }
}

export const financialAccountRepository = new FinancialAccountRepository();
