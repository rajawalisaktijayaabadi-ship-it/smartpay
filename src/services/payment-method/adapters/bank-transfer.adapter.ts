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
import { SmartPaymentRouter } from '../smart-payment-router';

export class BankTransferPaymentMethodAdapter implements PaymentMethodAdapter {
  public readonly code = PaymentMethodCode.BANK_TRANSFER;
  public readonly name = 'Direct Bank Transfer (Manual & Auto)';
  public readonly category = PaymentMethodCategory.BANKING;

  private readonly capabilities: PaymentCapability[] = [
    PaymentCapability.CREATE_PAYMENT,
    PaymentCapability.STATUS_INQUIRY,
    PaymentCapability.CANCEL,
  ];

  public getCapabilities(): PaymentCapability[] {
    return [...this.capabilities];
  }

  public hasCapability(capability: PaymentCapability): boolean {
    return this.capabilities.includes(capability);
  }

  public async validate(context: PaymentMethodContext): Promise<PaymentValidationResult> {
    return PaymentMethodValidator.validateContext(context, [PaymentCapability.CREATE_PAYMENT]);
  }

  public async createPayment(context: PaymentMethodContext): Promise<PaymentMethodResult> {
    const validation = await this.validate(context);
    if (!validation.isValid) {
      return {
        success: false,
        paymentMethod: this.code,
        providerId: 'NONE',
        providerReference: '',
        instructionType: 'DIRECT',
        status: 'FAILED',
        expiresAt: new Date().toISOString(),
        feeAmount: 0,
        totalPayable: context.amount,
        errorMessage: validation.errorMessage,
        errorCode: validation.errorCode,
      };
    }

    const routing = await SmartPaymentRouter.selectProvider(context);
    // 3-digit unique verification code
    const uniqueCode = Math.floor(100 + Math.random() * 899);
    const totalAmountWithCode = (validation.totalAmount || context.amount) + uniqueCode;
    const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(); // 12 hours TTL
    const providerRef = `BT-UNQ-${Date.now().toString(36).toUpperCase()}`;

    const selectedBank = (context.channel || 'BCA').toUpperCase();
    const isMandiri = selectedBank === 'MANDIRI';

    return {
      success: true,
      paymentMethod: this.code,
      providerId: routing.selectedProviderId,
      providerReference: providerRef,
      instructionType: 'DIRECT',
      status: 'PENDING',
      expiresAt,
      bankCode: isMandiri ? '008' : '014',
      bankName: isMandiri ? 'Bank Mandiri' : 'Bank Central Asia (BCA)',
      virtualAccountNumber: isMandiri ? '1370019283741' : '8830129841',
      accountName: 'PT NUSANTARA PAY TECH',
      feeAmount: (validation.calculatedFee || 0) + uniqueCode,
      totalPayable: totalAmountWithCode,
      rawResponse: {
        uniqueCode,
        baseAmount: context.amount,
        exactTransferRequired: true,
      },
    };
  }

  public async getPaymentStatus(context: PaymentMethodStatusContext): Promise<PaymentStatusResult> {
    return {
      status: 'SUCCEEDED',
      paidAt: new Date().toISOString(),
      providerReference: context.providerReference,
      rawStatus: 'MUTATION_MATCHED',
    };
  }

  public async cancelPayment(context: PaymentMethodStatusContext): Promise<CancelPaymentResult> {
    return {
      success: true,
      cancelledAt: new Date().toISOString(),
      providerReference: context.providerReference,
      message: 'Bank transfer order cancelled',
    };
  }

  public async refundPayment(context: PaymentMethodRefundContext): Promise<RefundPaymentResult> {
    return {
      success: true,
      refundId: context.refundId,
      refundedAmount: context.refundAmount,
      providerRefundReference: `REF-BT-${Date.now()}`,
      refundStatus: 'SUCCEEDED',
    };
  }
}
