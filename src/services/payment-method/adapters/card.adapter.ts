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
  PaymentMethodCaptureContext,
  NormalizedPaymentEvent,
} from '../../../types/payment-method';
import { PaymentMethodValidator } from '../payment-method-validator';
import { SmartPaymentRouter } from '../smart-payment-router';

export class CardPaymentMethodAdapter implements PaymentMethodAdapter {
  public readonly code = PaymentMethodCode.CARD;
  public readonly name = 'Online Credit & Debit Card (3D-Secure)';
  public readonly category = PaymentMethodCategory.CARD;

  private readonly capabilities: PaymentCapability[] = [
    PaymentCapability.CREATE_PAYMENT,
    PaymentCapability.STATUS_INQUIRY,
    PaymentCapability.WEBHOOK,
    PaymentCapability.REFUND,
    PaymentCapability.PARTIAL_REFUND,
    PaymentCapability.AUTHORIZE,
    PaymentCapability.CAPTURE,
    PaymentCapability.VOID,
    PaymentCapability.TOKENIZATION,
    PaymentCapability.REDIRECT,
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
      PaymentCapability.TOKENIZATION,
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
        instructionType: 'CARD_3DS',
        status: 'FAILED',
        expiresAt: new Date().toISOString(),
        feeAmount: 0,
        totalPayable: context.amount,
        errorMessage: validation.errorMessage,
        errorCode: validation.errorCode,
      };
    }

    const routing = await SmartPaymentRouter.selectProvider(context);
    const authCode = `AUTH-${Math.floor(100000 + Math.random() * 900000)}`;
    const providerRef = `CARD-${routing.selectedProviderCode}-${Date.now().toString(36).toUpperCase()}`;
    const token = `card_tok_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const threeDsUrl = `https://api.${routing.selectedProviderCode.toLowerCase()}.com/v2/3ds/auth?token=${token}&ref=${providerRef}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    return {
      success: true,
      paymentMethod: this.code,
      providerId: routing.selectedProviderId,
      providerReference: providerRef,
      instructionType: 'CARD_3DS',
      status: 'REQUIRES_ACTION',
      expiresAt,
      redirectUrl: threeDsUrl,
      cardAction: {
        threeDsUrl,
        authCode,
        token,
      },
      feeAmount: validation.calculatedFee || 0,
      totalPayable: validation.totalAmount || context.amount,
      rawResponse: {
        routing,
        cardBrand: 'VISA',
        maskedCard: '4111-XXXX-XXXX-1111',
        threeDsEnforced: true,
        pciDssComplianceMode: 'SERVER_TOKENIZED',
      },
    };
  }

  public async authorize(context: PaymentMethodContext): Promise<PaymentMethodResult> {
    return this.createPayment(context);
  }

  public async capture(context: PaymentMethodCaptureContext): Promise<PaymentMethodResult> {
    return {
      success: true,
      paymentMethod: this.code,
      providerId: 'prv_card_capture',
      providerReference: context.authorizationId,
      instructionType: 'CARD_3DS',
      status: 'SUCCEEDED',
      expiresAt: new Date().toISOString(),
      feeAmount: 2500,
      totalPayable: context.amount,
      rawResponse: {
        capturedAmount: context.amount,
        capturedAt: new Date().toISOString(),
      },
    };
  }

  public async void(context: PaymentMethodStatusContext): Promise<CancelPaymentResult> {
    return {
      success: true,
      cancelledAt: new Date().toISOString(),
      providerReference: context.providerReference,
      message: 'Card pre-authorization hold successfully voided',
    };
  }

  public async getPaymentStatus(context: PaymentMethodStatusContext): Promise<PaymentStatusResult> {
    return {
      status: 'SUCCEEDED',
      paidAt: new Date().toISOString(),
      providerReference: context.providerReference,
      rawStatus: 'CAPTURED',
    };
  }

  public async cancelPayment(context: PaymentMethodStatusContext): Promise<CancelPaymentResult> {
    return this.void(context);
  }

  public async refundPayment(context: PaymentMethodRefundContext): Promise<RefundPaymentResult> {
    return {
      success: true,
      refundId: context.refundId,
      refundedAmount: context.refundAmount,
      providerRefundReference: `ARN-VISA-${Date.now()}`,
      refundStatus: 'SUCCEEDED',
    };
  }

  public async handleWebhook(payload: any): Promise<NormalizedPaymentEvent> {
    return {
      eventId: payload.id || `evt_card_${Date.now()}`,
      eventType: payload.status === 'CAPTURE' || payload.status === 'SUCCESS' ? 'PAYMENT_SUCCEEDED' : 'PAYMENT_FAILED',
      provider: 'CARD_GATEWAY_3DS',
      paymentMethod: this.code,
      paymentReference: payload.order_id || payload.ref || '',
      providerReference: payload.charge_id || payload.trx_id || '',
      amount: Number(payload.amount || 0),
      currency: 'IDR',
      status: payload.status || 'CAPTURED',
      occurredAt: new Date().toISOString(),
      rawPayload: payload,
    };
  }
}
