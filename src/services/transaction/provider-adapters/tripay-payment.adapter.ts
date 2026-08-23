import {
  IProviderAdapter,
  ProviderRequestPayload,
  ProviderResponseResult,
} from './provider-adapter.interface';
import { TransactionStatus } from '../../../types/transaction';

export class TripayPaymentAdapter implements IProviderAdapter {
  providerId = 'TRIPAY';
  providerName = 'Tripay Payment Gateway H2H';

  async createTransaction(payload: ProviderRequestPayload): Promise<ProviderResponseResult> {
    const providerRef = `TP-INV-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    return {
      success: true,
      status: TransactionStatus.SUCCESS,
      providerReference: providerRef,
      rawResponseCode: 'PAID',
      rawResponseMessage: 'Payment Settled via QRIS/VA',
      isRetryable: false,
      rawPayload: {
        reference: providerRef,
        merchant_ref: payload.orderId,
        payment_status: 'PAID',
        paid_amount: payload.amount,
      },
    };
  }

  async checkStatus(transactionId: string, providerReference?: string): Promise<ProviderResponseResult> {
    const ref = providerReference || `TP-INV-${Date.now()}`;
    return {
      success: true,
      status: TransactionStatus.SUCCESS,
      providerReference: ref,
      rawResponseCode: 'PAID',
      rawResponseMessage: 'Payment verified',
      isRetryable: false,
      rawPayload: { reference: ref, status: 'PAID' },
    };
  }

  async cancelTransaction(transactionId: string, providerReference?: string): Promise<ProviderResponseResult> {
    return {
      success: true,
      status: TransactionStatus.CANCELLED,
      providerReference: providerReference || `TP-CAN-${Date.now()}`,
      rawResponseCode: 'EXPIRED',
      rawResponseMessage: 'Payment Closed',
      isRetryable: false,
      rawPayload: { status: 'CANCELLED' },
    };
  }

  async refundTransaction(
    transactionId: string,
    providerReference: string,
    amount: number,
    reason: string
  ): Promise<ProviderResponseResult> {
    return {
      success: true,
      status: TransactionStatus.REFUNDED,
      providerReference: `TP-REF-${Date.now()}`,
      rawResponseCode: 'REFUNDED',
      rawResponseMessage: 'Funds Reversed to Source',
      isRetryable: false,
      rawPayload: { status: 'REFUNDED', amount, reason },
    };
  }
}

export const tripayPaymentAdapter = new TripayPaymentAdapter();
