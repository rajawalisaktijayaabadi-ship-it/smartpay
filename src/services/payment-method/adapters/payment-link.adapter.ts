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
} from '../../../types/payment-method';
import { PaymentMethodValidator } from '../payment-method-validator';
import { paymentLinkRepository } from '../../../repositories/payment-link.repository';

export class PaymentLinkAdapter implements PaymentMethodAdapter {
  public readonly code = PaymentMethodCode.PAYMENT_LINK;
  public readonly name = 'Public Payment Link Hub';
  public readonly category = PaymentMethodCategory.PAYMENT_LINK;

  private readonly capabilities: PaymentCapability[] = [
    PaymentCapability.CREATE_PAYMENT,
    PaymentCapability.STATUS_INQUIRY,
    PaymentCapability.WEBHOOK,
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
      PaymentCapability.REDIRECT,
    ]);
  }

  public async createPayment(context: PaymentMethodContext): Promise<PaymentMethodResult> {
    const validation = await this.validate(context);
    if (!validation.isValid) {
      return {
        success: false,
        paymentMethod: this.code,
        providerId: 'INTERNAL',
        providerReference: '',
        instructionType: 'PAYMENT_LINK',
        status: 'FAILED',
        expiresAt: new Date().toISOString(),
        feeAmount: 0,
        totalPayable: context.amount,
        errorMessage: validation.errorMessage,
        errorCode: validation.errorCode,
      };
    }

    const shortCode = `PAY-${Math.floor(10000 + Math.random() * 90000)}`;
    const safeToken = `pay_tok_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(); // 48 hours

    // Persist link record in repository
    await paymentLinkRepository.create({
      token: safeToken,
      shortCode,
      title: (context.metadata?.title as string) || `Invoice Pembayaran #${context.orderId || shortCode}`,
      description: (context.metadata?.description as string) || 'Pembayaran aman melalui Nusantara Pay Gateway',
      amount: validation.totalAmount || context.amount,
      currency: context.currency || 'IDR',
      merchantId: context.merchantId || 'mch_default',
      merchantName: (context.metadata?.merchantName as string) || 'Nusantara Merchant Store',
      allowedPaymentMethods: [
        PaymentMethodCode.QRIS,
        PaymentMethodCode.VIRTUAL_ACCOUNT,
        PaymentMethodCode.EWALLET,
        PaymentMethodCode.CARD,
        PaymentMethodCode.RETAIL,
      ],
      expiresAt,
      status: 'ACTIVE',
      customerEmail: context.userEmail,
      customerName: context.userName,
      customerPhone: context.userPhone,
    });

    const paymentLinkUrl = `${window?.location?.origin || ''}/pay/${safeToken}`;

    return {
      success: true,
      paymentMethod: this.code,
      providerId: 'prv_internal_checkout',
      providerReference: safeToken,
      instructionType: 'PAYMENT_LINK',
      status: 'REQUIRES_ACTION',
      expiresAt,
      paymentLinkUrl,
      redirectUrl: paymentLinkUrl,
      feeAmount: validation.calculatedFee || 0,
      totalPayable: validation.totalAmount || context.amount,
      rawResponse: {
        token: safeToken,
        shortCode,
        url: paymentLinkUrl,
      },
    };
  }

  public async getPaymentStatus(context: PaymentMethodStatusContext): Promise<PaymentStatusResult> {
    const link = await paymentLinkRepository.findByToken(context.providerReference || '');
    return {
      status: link?.status === 'PAID' ? 'SUCCEEDED' : link?.status === 'EXPIRED' ? 'EXPIRED' : 'PENDING',
      paidAt: link?.status === 'PAID' ? link.updatedAt : undefined,
      providerReference: context.providerReference,
      rawStatus: link?.status || 'UNKNOWN',
    };
  }

  public async cancelPayment(context: PaymentMethodStatusContext): Promise<CancelPaymentResult> {
    const link = await paymentLinkRepository.findByToken(context.providerReference || '');
    if (link) {
      await paymentLinkRepository.update(link.id, { status: 'CANCELLED' });
    }
    return {
      success: true,
      cancelledAt: new Date().toISOString(),
      providerReference: context.providerReference,
      message: 'Payment link has been invalidated/cancelled',
    };
  }

  public async refundPayment(context: PaymentMethodRefundContext): Promise<RefundPaymentResult> {
    return {
      success: true,
      refundId: context.refundId,
      refundedAmount: context.refundAmount,
      providerRefundReference: `REF-LINK-${Date.now()}`,
      refundStatus: 'SUCCEEDED',
    };
  }
}
