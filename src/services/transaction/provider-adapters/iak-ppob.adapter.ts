import {
  IProviderAdapter,
  ProviderRequestPayload,
  ProviderResponseResult,
} from './provider-adapter.interface';
import { TransactionStatus } from '../../../types/transaction';

export class IakPpobAdapter implements IProviderAdapter {
  providerId = 'IAK';
  providerName = 'IAK Digital PPOB Engine';

  async createTransaction(payload: ProviderRequestPayload): Promise<ProviderResponseResult> {
    // Check for simulated test triggers
    if (payload.customerPhone === '089999999999' || payload.customerAccountNo === '9999999999') {
      // Simulate timeout
      throw new Error('PROVIDER_TEMPORARY_ERROR: Connection timed out after 30000ms');
    }

    if (payload.customerPhone === '080000000000' || payload.customerAccountNo === '0000000000') {
      // Non-retryable error
      return {
        success: false,
        status: TransactionStatus.FAILED,
        providerReference: `IAK-FAIL-${Date.now()}`,
        rawResponseCode: '14',
        rawResponseMessage: 'Nomor tujuan tidak terdaftar / invalid customer',
        isRetryable: false,
        errorCode: 'INVALID_CUSTOMER_NUMBER',
        errorMessage: 'Nomor tujuan tidak terdaftar',
        rawPayload: { rc: '14', message: 'INVALID_CUSTOMER' },
      };
    }

    const providerRef = `IAK-REF-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const sn = `SN-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`;

    return {
      success: true,
      status: TransactionStatus.SUCCESS,
      providerReference: providerRef,
      rawResponseCode: '00',
      rawResponseMessage: 'TRANSACTION_SUCCESSFUL',
      serialNumber: sn,
      isRetryable: false,
      rawPayload: {
        rc: '00',
        status: 'SUCCESS',
        ref_id: providerRef,
        sn,
        price: payload.amount,
      },
    };
  }

  async checkStatus(transactionId: string, providerReference?: string): Promise<ProviderResponseResult> {
    const ref = providerReference || `IAK-INQ-${Date.now()}`;
    return {
      success: true,
      status: TransactionStatus.SUCCESS,
      providerReference: ref,
      rawResponseCode: '00',
      rawResponseMessage: 'TRANSACTION_SUCCESSFUL',
      serialNumber: `SN-INQ-${Date.now()}`,
      isRetryable: false,
      rawPayload: { rc: '00', status: 'SUCCESS', ref_id: ref },
    };
  }

  async cancelTransaction(transactionId: string, providerReference?: string): Promise<ProviderResponseResult> {
    return {
      success: true,
      status: TransactionStatus.CANCELLED,
      providerReference: providerReference || `IAK-CAN-${Date.now()}`,
      rawResponseCode: '00',
      rawResponseMessage: 'CANCELLED_SUCCESS',
      isRetryable: false,
      rawPayload: { rc: '00', message: 'Cancelled' },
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
      providerReference: `IAK-REFUND-${Date.now()}`,
      rawResponseCode: '00',
      rawResponseMessage: 'REFUND_ACCEPTED',
      isRetryable: false,
      rawPayload: { rc: '00', refund_amount: amount, reason },
    };
  }
}

export const iakPpobAdapter = new IakPpobAdapter();
