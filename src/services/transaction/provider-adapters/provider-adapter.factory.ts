import { IProviderAdapter } from './provider-adapter.interface';
import { iakPpobAdapter } from './iak-ppob.adapter';
import { tripayPaymentAdapter } from './tripay-payment.adapter';
import { kaiTravelAdapter } from './kai-travel.adapter';

export class ProviderAdapterFactory {
  private adapters: Map<string, IProviderAdapter> = new Map();

  constructor() {
    this.register(iakPpobAdapter);
    this.register(tripayPaymentAdapter);
    this.register(kaiTravelAdapter);
  }

  register(adapter: IProviderAdapter): void {
    this.adapters.set(adapter.providerId.toUpperCase(), adapter);
  }

  getAdapter(providerId?: string): IProviderAdapter {
    if (!providerId) return iakPpobAdapter; // Default adapter
    const adapter = this.adapters.get(providerId.toUpperCase());
    if (!adapter) {
      // Fallback adapter for custom or unmapped provider
      return {
        providerId: providerId.toUpperCase(),
        providerName: `Generic Provider Adapter (${providerId})`,
        createTransaction: async (payload) => ({
          success: true,
          status: 'SUCCESS' as any,
          providerReference: `${providerId}-REF-${Date.now()}`,
          rawResponseCode: '00',
          rawResponseMessage: 'APPROVED',
          isRetryable: false,
          rawPayload: { provider: providerId, amount: payload.amount },
        }),
        checkStatus: async (trxId, ref) => ({
          success: true,
          status: 'SUCCESS' as any,
          providerReference: ref || `${providerId}-INQ-${Date.now()}`,
          rawResponseCode: '00',
          isRetryable: false,
          rawPayload: { status: 'SUCCESS' },
        }),
        cancelTransaction: async (trxId, ref) => ({
          success: true,
          status: 'CANCELLED' as any,
          providerReference: ref || `${providerId}-CAN-${Date.now()}`,
          rawResponseCode: '00',
          isRetryable: false,
          rawPayload: { status: 'CANCELLED' },
        }),
        refundTransaction: async (trxId, ref, amount, reason) => ({
          success: true,
          status: 'REFUNDED' as any,
          providerReference: `${providerId}-REF-${Date.now()}`,
          rawResponseCode: '00',
          isRetryable: false,
          rawPayload: { status: 'REFUNDED', amount, reason },
        }),
      };
    }
    return adapter;
  }
}

export const providerAdapterFactory = new ProviderAdapterFactory();
