import { PaymentProviderAdapter } from './payment-provider-adapter.interface';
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
  PaymentAttemptStatus,
  RefundStatus,
} from '../../../types/payment-gateway';
import { PaymentStatusNormalizerService } from '../payment-status-normalizer.service';

export class XenditProviderAdapter implements PaymentProviderAdapter {
  providerId = 'PRV-XENDIT';
  providerCode = 'XENDIT';

  async createPayment(params: {
    intent: PaymentIntent;
    order: PaymentOrder;
    attempt: PaymentAttempt;
    provider: PaymentProvider;
    method: PaymentMethodCategory;
  }): Promise<PaymentProviderResult> {
    const { intent, order, attempt, method } = params;
    const providerRef = `XND-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`;

    let instruction: any = {
      expiryTime: intent.expiresAt,
    };

    if (method === PaymentMethodCategory.VIRTUAL_ACCOUNT) {
      instruction = {
        ...instruction,
        virtualAccountNumber: `9900${Math.floor(1000000000 + Math.random() * 9000000000)}`,
        bankCode: 'BNI',
        bankName: 'Bank BNI',
        accountName: 'SMARTPAY / ' + (intent.customerName || 'CUSTOMER'),
        steps: [
          'Buka aplikasi BNI Mobile Banking atau ATM BNI',
          'Pilih menu Transfer > Virtual Account Billing',
          'Masukkan nomor Virtual Account BNI yang tertera',
          'Konfirmasi transaksi dan simpan bukti pembayaran',
        ],
      };
    } else if (method === PaymentMethodCategory.QRIS) {
      instruction = {
        ...instruction,
        qrString: `00020101021226590014ID.XENDIT.WWW01189360091100223344555204581253033605802ID5914SMARTPAY XENDIT6007JAKARTA61051295062070703A016304${Math.floor(
          1000 + Math.random() * 9000
        )}`,
        qrImage: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=SMARTPAY_XENDIT_QRIS_${intent.intentId}`,
        steps: [
          'Buka aplikasi e-wallet favorit Anda (ShopeePay, OVO, DANA, BCA)',
          'Pindai QR Code di atas dan selesaikan pembayaran',
        ],
      };
    } else {
      instruction = {
        ...instruction,
        checkoutUrl: `https://checkout.xendit.co/web/${providerRef}`,
        paymentUrl: `https://checkout.xendit.co/web/${providerRef}`,
      };
    }

    return {
      success: true,
      providerReference: providerRef,
      providerPaymentId: `XENDIT_INV_${intent.intentId}`,
      instruction,
      status: PaymentAttemptStatus.PROCESSING,
      rawResponse: {
        id: providerRef,
        status: 'PENDING',
        external_id: order.paymentOrderId,
        amount: intent.amount,
      },
    };
  }

  async getPaymentStatus(params: {
    providerReference: string;
    attempt: PaymentAttempt;
    provider: PaymentProvider;
  }): Promise<PaymentStatusResult> {
    const { providerReference, attempt } = params;
    const rawStatus = attempt.status === PaymentAttemptStatus.SUCCEEDED ? 'PAID' : 'PENDING';
    return {
      providerReference,
      providerStatus: rawStatus,
      normalizedStatus: PaymentStatusNormalizerService.normalize(this.providerId, rawStatus),
      amountPaid: attempt.amount,
      paidAt: attempt.completedAt,
      rawResponse: { id: providerReference, status: rawStatus },
    };
  }

  async cancelPayment(params: {
    providerReference: string;
    provider: PaymentProvider;
  }): Promise<CancelPaymentResult> {
    return {
      success: true,
      providerReference: params.providerReference,
      status: 'CANCELLED',
    };
  }

  async refundPayment(params: {
    providerReference: string;
    amount: number;
    reason?: string;
    provider: PaymentProvider;
  }): Promise<RefundPaymentResult> {
    return {
      success: true,
      providerRefundReference: `XND-REF-${Date.now()}`,
      status: RefundStatus.SUCCEEDED,
      refundedAmount: params.amount,
    };
  }
}
