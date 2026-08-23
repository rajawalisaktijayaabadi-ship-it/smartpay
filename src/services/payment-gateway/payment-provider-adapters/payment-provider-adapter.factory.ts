import { PaymentProviderAdapter } from './payment-provider-adapter.interface';
import { TripayProviderAdapter } from './tripay-provider.adapter';
import { MidtransProviderAdapter } from './midtrans-provider.adapter';
import { XenditProviderAdapter } from './xendit-provider.adapter';

export class PaymentProviderAdapterFactory {
  private static adapters: Map<string, PaymentProviderAdapter> = new Map([
    ['PRV-TRIPAY', new TripayProviderAdapter()],
    ['TRIPAY', new TripayProviderAdapter()],
    ['PRV-MIDTRANS', new MidtransProviderAdapter()],
    ['MIDTRANS', new MidtransProviderAdapter()],
    ['PRV-XENDIT', new XenditProviderAdapter()],
    ['XENDIT', new XenditProviderAdapter()],
  ]);

  static getAdapter(providerIdOrCode: string): PaymentProviderAdapter {
    const key = providerIdOrCode.toUpperCase();
    const adapter = this.adapters.get(key) || this.adapters.get(`PRV-${key}`);
    if (!adapter) {
      // Fallback default to TriPay adapter for generic sandbox operations
      return new TripayProviderAdapter();
    }
    return adapter;
  }
}
