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

export class EWalletPaymentMethodAdapter implements PaymentMethodAdapter {
  public readonly code = PaymentMethodCode.EWALLET;
  public readonly name = 'E-Wallet Multi-Channel (GoPay, OVO, DANA, ShopeePay)';
  public readonly category = PaymentMethodCategory.EWALLET;

  private readonly capabilities: PaymentCapability[] = [
    PaymentCapability.CREATE_PAYMENT,
    PaymentCapability.STATUS_INQUIRY,
    PaymentCapability.WEBHOOK,
    PaymentCapability.REFUND,
    PaymentCapability.DEEPLINK,
    PaymentCapability.REDIRECT,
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
      PaymentCapability.DEEPLINK,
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
        instructionType: 'DEEPLINK',
        status: 'FAILED',
        expiresAt: new Date().toISOString(),
        feeAmount: 0,
        totalPayable: context.amount,
        errorMessage: validation.errorMessage,
        errorCode: validation.errorCode,
      };
    }

    const routing = await SmartPaymentRouter.selectProvider(context);
    const channel = (context.channel || 'GOPAY').toUpperCase();
    const expiresAt = new Date(Date.now() + 20 * 60 * 1000).toISOString(); // 20 minutes TTL
    const providerRef = `EWL-${routing.selectedProviderCode}-${channel}-${Date.now().toString(36).toUpperCase()}`;

    // App Switch & Deeplink Scheme definitions
    const schemeMap: Record<string, { deeplink: string; redirect: string }> = {
      GOPAY: {
        deeplink: `gojek://gopay/merchantpayment?id=${providerRef}&amount=${validation.totalAmount}`,
        redirect: `https://gopay.co.id/app/pay?trx_id=${providerRef}`,
      },
      OVO: {
        deeplink: `ovo://payment?orderId=${providerRef}&amount=${validation.totalAmount}`,
        redirect: `https://api.ovo.id/v1.0/api/checkout?trx=${providerRef}`,
      },
      DANA: {
        deeplink: `dana://pay?orderId=${providerRef}&amount=${validation.totalAmount}`,
        redirect: `https://m.dana.id/d/ipg/pay?bizNo=${providerRef}`,
      },
      SHOPEEPAY: {
        deeplink: `shopeeid://shopeepay/payment?id=${providerRef}`,
        redirect: `https://wsa.wallet.airpay.co.id/qr/redirect?id=${providerRef}`,
      },
      LINKAJA: {
        deeplink: `linkaja://pay?token=${providerRef}`,
        redirect: `https://payment.linkaja.id/checkout/${providerRef}`,
      },
    };

    const targetScheme = schemeMap[channel] || schemeMap['GOPAY'];

    return {
      success: true,
      paymentMethod: this.code,
      providerId: routing.selectedProviderId,
      providerReference: providerRef,
      instructionType: 'DEEPLINK',
      status: 'REQUIRES_ACTION',
      expiresAt,
      deepLinkUrl: targetScheme.deeplink,
      redirectUrl: targetScheme.redirect,
      feeAmount: validation.calculatedFee || 0,
      totalPayable: validation.totalAmount || context.amount,
      rawResponse: {
        channel,
        routing,
        supportsAppSwitch: true,
      },
    };
  }

  public async getPaymentStatus(context: PaymentMethodStatusContext): Promise<PaymentStatusResult> {
    return {
      status: 'SUCCEEDED',
      paidAt: new Date().toISOString(),
      providerReference: context.providerReference || `EWL-SETTLED-${Date.now()}`,
      rawStatus: 'SUCCESS',
    };
  }

  public async cancelPayment(context: PaymentMethodStatusContext): Promise<CancelPaymentResult> {
    return {
      success: true,
      cancelledAt: new Date().toISOString(),
      providerReference: context.providerReference,
      message: 'E-Wallet checkout session closed',
    };
  }

  public async refundPayment(context: PaymentMethodRefundContext): Promise<RefundPaymentResult> {
    return {
      success: true,
      refundId: context.refundId,
      refundedAmount: context.refundAmount,
      providerRefundReference: `REF-EWL-${Date.now()}`,
      refundStatus: 'SUCCEEDED',
    };
  }

  public async handleWebhook(payload: any): Promise<NormalizedPaymentEvent> {
    return {
      eventId: payload.id || `evt_ewl_${Date.now()}`,
      eventType: payload.status === 'SUCCESS' || payload.status === 'PAID' ? 'PAYMENT_SUCCEEDED' : 'PAYMENT_FAILED',
      provider: 'EWALLET_SWITCH',
      paymentMethod: this.code,
      paymentReference: payload.order_id || payload.reference || '',
      providerReference: payload.transaction_id || payload.trx_id || '',
      amount: Number(payload.amount || 0),
      currency: 'IDR',
      status: payload.status || 'PAID',
      occurredAt: new Date().toISOString(),
      rawPayload: payload,
    };
  }
}
