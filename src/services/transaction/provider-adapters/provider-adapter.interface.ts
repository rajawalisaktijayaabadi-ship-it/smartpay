import { Transaction, TransactionStatus } from '../../../types/transaction';

export interface ProviderRequestPayload {
  transactionId: string;
  orderId: string;
  productCode?: string;
  customerAccountNo?: string;
  customerPhone?: string;
  customerEmail?: string;
  amount: number;
  paymentMethod?: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface ProviderResponseResult {
  success: boolean;
  status: TransactionStatus;
  providerReference: string;
  rawResponseCode?: string;
  rawResponseMessage?: string;
  serialNumber?: string;       // SN / Token / Booking code
  isRetryable: boolean;
  errorCode?: string;
  errorMessage?: string;
  rawPayload: Record<string, unknown>;
}

export interface IProviderAdapter {
  providerId: string;
  providerName: string;

  /**
   * Execute Transaction with Upstream Provider
   */
  createTransaction(payload: ProviderRequestPayload): Promise<ProviderResponseResult>;

  /**
   * Inquire Status of an existing transaction with Upstream Provider
   */
  checkStatus(transactionId: string, providerReference?: string): Promise<ProviderResponseResult>;

  /**
   * Cancel transaction with Upstream Provider
   */
  cancelTransaction(transactionId: string, providerReference?: string): Promise<ProviderResponseResult>;

  /**
   * Refund transaction with Upstream Provider
   */
  refundTransaction(transactionId: string, providerReference: string, amount: number, reason: string): Promise<ProviderResponseResult>;
}
