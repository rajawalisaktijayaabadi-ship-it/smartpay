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

export class VirtualAccountPaymentMethodAdapter implements PaymentMethodAdapter {
  public readonly code = PaymentMethodCode.VIRTUAL_ACCOUNT;
  public readonly name = 'Virtual Account Multi-Bank';
  public readonly category = PaymentMethodCategory.BANKING;

  private readonly capabilities: PaymentCapability[] = [
    PaymentCapability.CREATE_PAYMENT,
    PaymentCapability.STATUS_INQUIRY,
    PaymentCapability.WEBHOOK,
    PaymentCapability.REFUND,
    PaymentCapability.VIRTUAL_ACCOUNT,
    PaymentCapability.CANCEL,
  ];

  private readonly bankDetails: Record<string, { name: string; prefix: string; code: string }> = {
    BCA: { name: 'Bank Central Asia', prefix: '70012', code: '014' },
    MANDIRI: { name: 'Bank Mandiri', prefix: '88701', code: '008' },
    BNI: { name: 'Bank Negara Indonesia', prefix: '82410', code: '009' },
    BRI: { name: 'Bank Rakyat Indonesia', prefix: '12800', code: '002' },
    PERMATA: { name: 'Bank Permata', prefix: '85220', code: '013' },
    CIMB: { name: 'CIMB Niaga', prefix: '59190', code: '022' },
    BSI: { name: 'Bank Syariah Indonesia', prefix: '45101', code: '451' },
  };

  public getCapabilities(): PaymentCapability[] {
    return [...this.capabilities];
  }

  public hasCapability(capability: PaymentCapability): boolean {
    return this.capabilities.includes(capability);
  }

  public async validate(context: PaymentMethodContext): Promise<PaymentValidationResult> {
    return PaymentMethodValidator.validateContext(context, [
      PaymentCapability.CREATE_PAYMENT,
      PaymentCapability.VIRTUAL_ACCOUNT,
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
        instructionType: 'VIRTUAL_ACCOUNT',
        status: 'FAILED',
        expiresAt: new Date().toISOString(),
        feeAmount: 0,
        totalPayable: context.amount,
        errorMessage: validation.errorMessage,
        errorCode: validation.errorCode,
      };
    }

    const routing = await SmartPaymentRouter.selectProvider(context);
    const selectedBank = (context.channel || 'BCA').toUpperCase();
    const bankInfo = this.bankDetails[selectedBank] || this.bankDetails['BCA'];

    // Generate deterministic VA Number
    const uniqueSuffix = Math.floor(1000000 + Math.random() * 9000000).toString();
    const vaNumber = `${bankInfo.prefix}${uniqueSuffix}`;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours TTL
    const providerRef = `VA-${routing.selectedProviderCode}-${selectedBank}-${Date.now().toString(36).toUpperCase()}`;

    return {
      success: true,
      paymentMethod: this.code,
      providerId: routing.selectedProviderId,
      providerReference: providerRef,
      instructionType: 'VIRTUAL_ACCOUNT',
      status: 'PENDING',
      expiresAt,
      virtualAccountNumber: vaNumber,
      bankCode: bankInfo.code,
      bankName: bankInfo.name,
      accountName: context.userName ? `NP - ${context.userName.toUpperCase()}` : 'NUSANTARA PAY REK GL',
      feeAmount: validation.calculatedFee || 0,
      totalPayable: validation.totalAmount || context.amount,
      rawResponse: {
        bank: selectedBank,
        vaNumber,
        routing,
      },
    };
  }

  public async getPaymentStatus(context: PaymentMethodStatusContext): Promise<PaymentStatusResult> {
    return {
      status: 'SUCCEEDED',
      paidAt: new Date().toISOString(),
      providerReference: context.providerReference || `VA-SETTLED-${Date.now()}`,
      rawStatus: 'COMPLETED',
    };
  }

  public async cancelPayment(context: PaymentMethodStatusContext): Promise<CancelPaymentResult> {
    return {
      success: true,
      cancelledAt: new Date().toISOString(),
      providerReference: context.providerReference,
      message: 'Virtual Account expired/cancelled on provider switch',
    };
  }

  public async refundPayment(context: PaymentMethodRefundContext): Promise<RefundPaymentResult> {
    return {
      success: true,
      refundId: context.refundId,
      refundedAmount: context.refundAmount,
      providerRefundReference: `REF-VA-${Date.now()}`,
      refundStatus: 'SUCCEEDED',
    };
  }

  public async handleWebhook(payload: any): Promise<NormalizedPaymentEvent> {
    return {
      eventId: payload.id || `evt_va_${Date.now()}`,
      eventType: payload.status === 'PAID' || payload.status === 'SUCCESS' ? 'PAYMENT_SUCCEEDED' : 'PAYMENT_FAILED',
      provider: 'VA_ROUTER',
      paymentMethod: this.code,
      paymentReference: payload.reference || payload.order_id || '',
      providerReference: payload.va_number || payload.trx_id || '',
      amount: Number(payload.amount || 0),
      currency: 'IDR',
      status: payload.status || 'PAID',
      occurredAt: new Date().toISOString(),
      rawPayload: payload,
    };
  }
}
