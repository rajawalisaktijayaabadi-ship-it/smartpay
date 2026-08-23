import {
  IProviderAdapter,
  ProviderRequestPayload,
  ProviderResponseResult,
} from './provider-adapter.interface';
import { TransactionStatus } from '../../../types/transaction';

export class KaiTravelAdapter implements IProviderAdapter {
  providerId = 'KAI_TRAVEL';
  providerName = 'KAI & Flight Ticketing Connector';

  async createTransaction(payload: ProviderRequestPayload): Promise<ProviderResponseResult> {
    const providerRef = `KAI-BOOK-${Date.now()}`;
    const bookingCode = `KAI${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    return {
      success: true,
      status: TransactionStatus.SUCCESS,
      providerReference: providerRef,
      rawResponseCode: 'ISSUED',
      rawResponseMessage: 'Ticket E-Pass Issued',
      serialNumber: bookingCode,
      isRetryable: false,
      rawPayload: {
        booking_code: bookingCode,
        provider_ref: providerRef,
        status: 'ISSUED',
        seats: ['E1-12A'],
      },
    };
  }

  async checkStatus(transactionId: string, providerReference?: string): Promise<ProviderResponseResult> {
    return {
      success: true,
      status: TransactionStatus.SUCCESS,
      providerReference: providerReference || `KAI-INQ-${Date.now()}`,
      rawResponseCode: 'ISSUED',
      rawResponseMessage: 'Ticket Active',
      isRetryable: false,
      rawPayload: { status: 'ISSUED' },
    };
  }

  async cancelTransaction(transactionId: string, providerReference?: string): Promise<ProviderResponseResult> {
    return {
      success: true,
      status: TransactionStatus.CANCELLED,
      providerReference: providerReference || `KAI-CAN-${Date.now()}`,
      rawResponseCode: 'CANCELLED',
      rawResponseMessage: 'Seat Released',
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
      providerReference: `KAI-REF-${Date.now()}`,
      rawResponseCode: 'REFUNDED',
      rawResponseMessage: 'Ticket Cancellation & Refund Processed',
      isRetryable: false,
      rawPayload: { status: 'REFUNDED', amount, reason },
    };
  }
}

export const kaiTravelAdapter = new KaiTravelAdapter();
