import {
  PaymentIntent,
  PaymentOrder,
  PaymentAttempt,
  PaymentProvider,
  PaymentProviderResult,
  PaymentStatusResult,
  CancelPaymentResult,
  RefundPaymentResult,
  PaymentMethodCategory,
} from '../../../types/payment-gateway';

export interface PaymentProviderAdapter {
  providerId: string;
  providerCode: string;

  /**
   * Create payment instruction and charge with provider
   */
  createPayment(params: {
    intent: PaymentIntent;
    order: PaymentOrder;
    attempt: PaymentAttempt;
    provider: PaymentProvider;
    method: PaymentMethodCategory;
  }): Promise<PaymentProviderResult>;

  /**
   * Query status from provider
   */
  getPaymentStatus(params: {
    providerReference: string;
    attempt: PaymentAttempt;
    provider: PaymentProvider;
  }): Promise<PaymentStatusResult>;

  /**
   * Cancel / void payment instruction with provider
   */
  cancelPayment(params: {
    providerReference: string;
    provider: PaymentProvider;
  }): Promise<CancelPaymentResult>;

  /**
   * Request refund with provider
   */
  refundPayment(params: {
    providerReference: string;
    amount: number;
    reason?: string;
    provider: PaymentProvider;
  }): Promise<RefundPaymentResult>;
}
