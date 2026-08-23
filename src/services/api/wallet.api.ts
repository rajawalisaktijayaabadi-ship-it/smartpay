import { apiClient } from './client';
import {
  Wallet,
  LedgerEntry,
  WalletDeposit,
  WalletWithdrawal,
  WalletAdjustment,
  CashbackRule,
  CommissionRule,
  WalletLimits,
  FinancialAccount,
  ReconciliationReport,
  FinancialTestStepResult,
} from '../../types/wallet';

export const walletApi = {
  getWallet: async (userId?: string): Promise<Wallet> => {
    const res = await apiClient.get<Wallet>('/wallet', { params: { userId } });
    return res.data;
  },

  getAllWallets: async (): Promise<Wallet[]> => {
    const res = await apiClient.get<Wallet[]>('/wallets');
    return res.data;
  },

  getLedger: async (params?: { walletId?: string; direction?: string; referenceType?: string }): Promise<{ data: LedgerEntry[]; meta: any }> => {
    const res = await apiClient.get<LedgerEntry[]>('/ledger', { params });
    return { data: res.data, meta: res.meta };
  },

  credit: async (payload: { userId: string; amount: number; referenceType: string; referenceId: string; description: string; idempotencyKey?: string }) => {
    const res = await apiClient.post<{ wallet: Wallet; ledgerId: string; transactionId: string }>('/wallet/credit', payload);
    return res.data;
  },

  debit: async (payload: { userId: string; amount: number; referenceType: string; referenceId: string; description: string; idempotencyKey?: string }) => {
    const res = await apiClient.post<{ wallet: Wallet; ledgerId: string; transactionId: string }>('/wallet/debit', payload);
    return res.data;
  },

  initiateDeposit: async (payload: { userId: string; amount: number; paymentMethod: string; idempotencyKey?: string }): Promise<WalletDeposit> => {
    const res = await apiClient.post<WalletDeposit>('/wallet/deposit/initiate', payload);
    return res.data;
  },

  simulateDepositCallback: async (payload: { paymentReference: string; amountReceived: number; status: 'PAID' | 'FAILED' | 'EXPIRED'; externalReference?: string }): Promise<WalletDeposit> => {
    const res = await apiClient.post<WalletDeposit>('/wallet/deposit/callback', payload);
    return res.data;
  },

  getDeposits: async (userId?: string): Promise<WalletDeposit[]> => {
    const res = await apiClient.get<WalletDeposit[]>('/wallet/deposits', { params: { userId } });
    return res.data;
  },

  requestWithdrawal: async (payload: {
    userId: string;
    amount: number;
    destinationType: 'BANK_ACCOUNT' | 'EWALLET';
    destinationBank: string;
    destinationAccount: string;
    destinationName: string;
    pin: string;
    idempotencyKey?: string;
  }): Promise<WalletWithdrawal> => {
    const res = await apiClient.post<WalletWithdrawal>('/wallet/withdrawal/request', payload);
    return res.data;
  },

  completeWithdrawal: async (payload: { withdrawalId: string; notes?: string }): Promise<WalletWithdrawal> => {
    const res = await apiClient.post<WalletWithdrawal>('/wallet/withdrawal/complete', payload);
    return res.data;
  },

  rejectWithdrawal: async (payload: { withdrawalId: string; reason: string; adminUserId?: string; adminName?: string }): Promise<WalletWithdrawal> => {
    const res = await apiClient.post<WalletWithdrawal>('/wallet/withdrawal/reject', payload);
    return res.data;
  },

  getWithdrawals: async (userId?: string): Promise<WalletWithdrawal[]> => {
    const res = await apiClient.get<WalletWithdrawal[]>('/wallet/withdrawals', { params: { userId } });
    return res.data;
  },

  getAdjustments: async (): Promise<WalletAdjustment[]> => {
    const res = await apiClient.get<WalletAdjustment[]>('/wallet/adjustments');
    return res.data;
  },

  requestAdjustment: async (payload: {
    walletId: string;
    userId: string;
    amount: number;
    direction: 'CREDIT' | 'DEBIT';
    reasonCode: string;
    reason: string;
    referenceId: string;
    makerUserId: string;
    makerName: string;
    idempotencyKey?: string;
  }): Promise<WalletAdjustment> => {
    const res = await apiClient.post<WalletAdjustment>('/wallet/adjustments/request', payload);
    return res.data;
  },

  approveAdjustment: async (payload: { adjustmentId: string; checkerUserId: string; checkerName: string; notes?: string }): Promise<WalletAdjustment> => {
    const res = await apiClient.post<WalletAdjustment>('/wallet/adjustments/approve', payload);
    return res.data;
  },

  rejectAdjustment: async (payload: { adjustmentId: string; checkerUserId: string; checkerName: string; reason: string }): Promise<WalletAdjustment> => {
    const res = await apiClient.post<WalletAdjustment>('/wallet/adjustments/reject', payload);
    return res.data;
  },

  getCashbackRules: async (): Promise<CashbackRule[]> => {
    const res = await apiClient.get<CashbackRule[]>('/wallet/cashback/rules');
    return res.data;
  },

  getCommissionRules: async (): Promise<CommissionRule[]> => {
    const res = await apiClient.get<CommissionRule[]>('/wallet/commission/rules');
    return res.data;
  },

  getLimits: async (): Promise<WalletLimits[]> => {
    const res = await apiClient.get<WalletLimits[]>('/wallet/limits');
    return res.data;
  },

  getAccounts: async (): Promise<FinancialAccount[]> => {
    const res = await apiClient.get<FinancialAccount[]>('/wallet/accounts');
    return res.data;
  },

  getReconciliation: async (): Promise<ReconciliationReport> => {
    const res = await apiClient.get<ReconciliationReport>('/wallet/reconciliation');
    return res.data;
  },

  runTestSuite: async (): Promise<FinancialTestStepResult[]> => {
    const res = await apiClient.post<FinancialTestStepResult[]>('/wallet/test-suite/run', {});
    return res.data;
  },

  askAiAssistant: async (query: string, userId?: string): Promise<{ answer: string; insights: any }> => {
    const res = await apiClient.post<{ answer: string; insights: any }>('/wallet/ai-assistant', { query, userId });
    return res.data;
  },
};
