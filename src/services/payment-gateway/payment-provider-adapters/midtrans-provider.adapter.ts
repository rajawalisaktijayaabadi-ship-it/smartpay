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

export class MidtransProviderAdapter implements PaymentProviderAdapter {
  providerId = 'PRV-MIDTRANS';
  providerCode = 'MIDTRANS';

  async createPayment(params: {
    intent: PaymentIntent;
    order: PaymentOrder;
    attempt: PaymentAttempt;
    provider: PaymentProvider;
    method: PaymentMethodCategory;
  }): Promise<PaymentProviderResult> {
    const { intent, order, attempt, method } = params;
    const providerRef = `MDT-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`;

    let instruction: any = {
      expiryTime: intent.expiresAt,
    };

    if (method === PaymentMethodCategory.VIRTUAL_ACCOUNT) {
      instruction = {
        ...instruction,
        virtualAccountNumber: `8800${Math.floor(1000000000 + Math.random() * 9000000000)}`,
        bankCode: 'BRI',
        bankName: 'Bank BRI (BRIVA)',
        accountName: 'SMARTPAY / ' + (intent.customerName || 'CUSTOMER'),
        steps: [
          'Buka aplikasi BRImo atau ATM BRI terdekat',
          'Pilih menu Pembayaran / BRIVA',
          'Masukkan nomor BRIVA Virtual Account',
          'Pastikan rincian tagihan sudah sesuai dan selesaikan transaksi',
        ],
      };
    } else if (method === PaymentMethodCategory.QRIS) {
      instruction = {
        ...instruction,
        qrString: `00020101021226590014ID.GOPAY.WWW01189360091100223344555204581253033605802ID5914SMARTPAY MIDTRANS6007JAKARTA61051295062070703A016304${Math.floor(
          1000 + Math.random() * 9000
        )}`,
        qrImage: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=SMARTPAY_MIDTRANS_QRIS_${intent.intentId}`,
        steps: [
          'Buka aplikasi GoPay atau Mobile Banking',
          'Pindai QR Code di layar',
          'Konfirmasi nominal dan bayar',
        ],
      };
    } else if (method === PaymentMethodCategory.CARD) {
      instruction = {
        ...instruction,
        checkoutUrl: `https://app.sandbox.midtrans.com/snap/v2/vtweb/${providerRef}`,
        paymentUrl: `https://app.sandbox.midtrans.com/snap/v2/vtweb/${providerRef}`,
        steps: [
          'Klik tombol menuju gerbang pembayaran aman 3D-Secure',
          'Masukkan 16 digit nomor kartu kredit/debit dan tanggal kedaluwarsa',
          'Masukkan OTP yang dikirimkan bank ke nomor ponsel Anda',
        ],
      };
    } else {
      instruction = {
        ...instruction,
        checkoutUrl: `https://app.sandbox.midtrans.com/snap/v2/vtweb/${providerRef}`,
        paymentUrl: `https://app.sandbox.midtrans.com/snap/v2/vtweb/${providerRef}`,
      };
    }

    return {
      success: true,
      providerReference: providerRef,
      providerPaymentId: `MIDTRANS_TX_${intent.intentId}`,
      instruction,
      status: PaymentAttemptStatus.PROCESSING,
      rawResponse: {
        transaction_status: 'pending',
        order_id: order.paymentOrderId,
        gross_amount: intent.amount,
      },
    };
  }

  async getPaymentStatus(params: {
    providerReference: string;
    attempt: PaymentAttempt;
    provider: PaymentProvider;
  }): Promise<PaymentStatusResult> {
    const { providerReference, attempt } = params;
    const rawStatus = attempt.status === PaymentAttemptStatus.SUCCEEDED ? 'settlement' : 'pending';
    return {
      providerReference,
      providerStatus: rawStatus,
      normalizedStatus: PaymentStatusNormalizerService.normalize(this.providerId, rawStatus),
      amountPaid: attempt.amount,
      paidAt: attempt.completedAt,
      rawResponse: { transaction_id: providerReference, transaction_status: rawStatus },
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
      providerRefundReference: `MDT-REF-${Date.now()}`,
      status: RefundStatus.SUCCEEDED,
      refundedAmount: params.amount,
    };
  }
}
