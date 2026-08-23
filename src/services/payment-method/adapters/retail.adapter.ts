import {
  PaymentMethodAdapter,
  PaymentMethodCode,
  PaymentMethodCategory,
  PaymentCapability,
  PaymentMethodContext,
  PaymentMethodResult,
  PaymentStatusResult,
  CancelPaymentResult,
  RefundPaymentResult,
  PaymentValidationResult,
  PaymentMethodStatusContext,
  PaymentMethodRefundContext,
  NormalizedPaymentEvent,
} from '../../../types/payment-method';
import { PaymentMethodValidator } from '../payment-method-validator';
import { SmartPaymentRouter } from '../smart-payment-router';

export class RetailPaymentMethodAdapter implements PaymentMethodAdapter {
  public readonly code = PaymentMethodCode.RETAIL;
  public readonly name = 'Retail Outlet Payment (Indomaret & Alfamart)';
  public readonly category = PaymentMethodCategory.RETAIL;

  private readonly capabilities: PaymentCapability[] = [
    PaymentCapability.CREATE_PAYMENT,
    PaymentCapability.STATUS_INQUIRY,
    PaymentCapability.WEBHOOK,
    PaymentCapability.PAYMENT_CODE,
    PaymentCapability.CANCEL,
  ];

  public getCapabilities(): PaymentCapability[] {
    return [...this.capabilities];
  }

  public hasCapability(capability: PaymentCapability): boolean {
    return this.capabilities.includes(capability);
  }

  public async validate(context: PaymentMethodContext): Promise<PaymentValidationResult> {
    return PaymentMethodValidator.validateContext(context, [
      PaymentCapability.CREATE_PAYMENT,
      PaymentCapability.PAYMENT_CODE,
    ]);
  }

  public async createPayment(context: PaymentMethodContext): Promise<PaymentMethodResult> {
    const validation = await this.validate(context);
    if (!validation.isValid) {
      return {
        success: false,
        paymentMethod: this.code,
        providerId: 'NONE',
        providerReference: '',
        instructionType: 'PAYMENT_CODE',
        status: 'FAILED',
        expiresAt: new Date().toISOString(),
        feeAmount: 0,
        totalPayable: context.amount,
        errorMessage: validation.errorMessage,
        errorCode: validation.errorCode,
      };
    }

    const routing = await SmartPaymentRouter.selectProvider(context);
    const outlet = (context.channel || 'INDOMARET').toUpperCase();
    const prefix = outlet === 'ALFAMART' ? 'ALFA' : 'INDO';
    const randomCode = Math.floor(100000000 + Math.random() * 900000000).toString();
    const paymentCode = `${prefix}-${randomCode}`;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours
    const providerRef = `RTL-${routing.selectedProviderCode}-${paymentCode}`;

    return {
      success: true,
      paymentMethod: this.code,
      providerId: routing.selectedProviderId,
      providerReference: providerRef,
      instructionType: 'PAYMENT_CODE',
      status: 'PENDING',
      expiresAt,
      paymentCode,
      retailOutlet: outlet === 'ALFAMART' ? 'Alfamart / Alfamidi / Dan+Dan' : 'Indomaret / Ceriamart',
      feeAmount: validation.calculatedFee || 0,
      totalPayable: validation.totalAmount || context.amount,
      rawResponse: {
        outlet,
        paymentCode,
        barcodeString: `99281${randomCode}`,
        routing,
      },
    };
  }

  public async getPaymentStatus(context: PaymentMethodStatusContext): Promise<PaymentStatusResult> {
    return {
      status: 'SUCCEEDED',
      paidAt: new Date().toISOString(),
      providerReference: context.providerReference || `RTL-SETTLED-${Date.now()}`,
      rawStatus: 'PAID_AT_COUNTER',
    };
  }

  public async cancelPayment(context: PaymentMethodStatusContext): Promise<CancelPaymentResult> {
    return {
      success: true,
      cancelledAt: new Date().toISOString(),
      providerReference: context.providerReference,
      message: 'Retail payment code invalidated',
    };
  }

  public async refundPayment(context: PaymentMethodRefundContext): Promise<RefundPaymentResult> {
    return {
      success: true,
      refundId: context.refundId,
      refundedAmount: context.refundAmount,
      providerRefundReference: `REF-RTL-${Date.now()}`,
      refundStatus: 'SUCCEEDED',
    };
  }

  public async handleWebhook(payload: any): Promise<NormalizedPaymentEvent> {
    return {
      eventId: payload.id || `evt_rtl_${Date.now()}`,
      eventType: payload.status === 'PAID' ? 'PAYMENT_SUCCEEDED' : 'PAYMENT_FAILED',
      provider: 'RETAIL_SWITCH',
      paymentMethod: this.code,
      paymentReference: payload.order_id || payload.ref || '',
      providerReference: payload.payment_code || payload.trx_id || '',
      amount: Number(payload.amount || 0),
      currency: 'IDR',
      status: payload.status || 'PAID',
      occurredAt: new Date().toISOString(),
      rawPayload: payload,
    };
  }
}
