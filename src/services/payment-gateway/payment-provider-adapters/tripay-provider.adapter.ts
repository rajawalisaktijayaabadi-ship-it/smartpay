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

export class TripayProviderAdapter implements PaymentProviderAdapter {
  providerId = 'PRV-TRIPAY';
  providerCode = 'TRIPAY';

  async createPayment(params: {
    intent: PaymentIntent;
    order: PaymentOrder;
    attempt: PaymentAttempt;
    provider: PaymentProvider;
    method: PaymentMethodCategory;
  }): Promise<PaymentProviderResult> {
    const { intent, order, attempt, method } = params;
    const providerRef = `TP-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`;

    let instruction: any = {
      expiryTime: intent.expiresAt,
    };

    if (method === PaymentMethodCategory.QRIS) {
      instruction = {
        ...instruction,
        qrString: `00020101021226590014ID.LINKAJA.WWW01189360091100223344555204581253033605802ID5914SMARTPAY STORE6007JAKARTA61051295062070703A016304${Math.floor(
          1000 + Math.random() * 9000
        )}`,
        qrImage: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=SMARTPAY_QRIS_${intent.intentId}`,
        steps: [
          'Buka aplikasi e-wallet atau mobile banking yang mendukung QRIS (BCA Mobile, GoPay, OVO, DANA, Livin dll)',
          'Pindai (Scan) QR Code yang tertera di layar',
          'Pastikan nama merchant adalah SmartPay dan nominal sesuai',
          'Konfirmasi dan masukkan PIN Anda untuk menyelesaikan pembayaran',
        ],
      };
    } else if (method === PaymentMethodCategory.VIRTUAL_ACCOUNT) {
      instruction = {
        ...instruction,
        virtualAccountNumber: `7700${Math.floor(1000000000 + Math.random() * 9000000000)}`,
        bankCode: 'BCA',
        bankName: 'Bank BCA',
        accountName: 'SMARTPAY - ' + (intent.customerName || 'CUSTOMER'),
        steps: [
          'Login ke m-BCA atau KlikBCA',
          'Pilih menu Transfer > BCA Virtual Account',
          'Masukkan nomor Virtual Account yang tertera di layar',
          'Pastikan rincian tagihan sudah sesuai dan selesaikan transaksi',
        ],
      };
    } else if (method === PaymentMethodCategory.RETAIL) {
      instruction = {
        ...instruction,
        paymentCode: `IND-${Math.floor(10000000 + Math.random() * 90000000)}`,
        accountName: 'Indomaret / Alfamart',
        steps: [
          'Kunjungi gerai Indomaret atau Alfamart terdekat',
          'Informasikan ke kasir untuk melakukan pembayaran merchant SmartPay',
          'Tunjukkan kode pembayaran dan bayar sesuai nominal tunai/non-tunai',
          'Simpan struk pembayaran sebagai bukti transaksi',
        ],
      };
    } else {
      instruction = {
        ...instruction,
        checkoutUrl: `https://tripay.co.id/checkout/${providerRef}`,
        paymentUrl: `https://tripay.co.id/checkout/${providerRef}`,
      };
    }

    return {
      success: true,
      providerReference: providerRef,
      providerPaymentId: `TRIPAY_PAY_${intent.intentId}`,
      instruction,
      status: PaymentAttemptStatus.PROCESSING,
      rawResponse: {
        status: 'UNPAID',
        reference: providerRef,
        amount: intent.amount,
        merchant_ref: order.paymentOrderId,
      },
    };
  }

  async getPaymentStatus(params: {
    providerReference: string;
    attempt: PaymentAttempt;
    provider: PaymentProvider;
  }): Promise<PaymentStatusResult> {
    const { providerReference, attempt } = params;
    // In live system would be axios/fetch to Tripay API
    const rawStatus = attempt.status === PaymentAttemptStatus.SUCCEEDED ? 'PAID' : 'UNPAID';
    return {
      providerReference,
      providerStatus: rawStatus,
      normalizedStatus: PaymentStatusNormalizerService.normalize(this.providerId, rawStatus),
      amountPaid: attempt.amount,
      paidAt: attempt.completedAt,
      rawResponse: { reference: providerReference, status: rawStatus },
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
      providerRefundReference: `TP-REF-${Date.now()}`,
      status: RefundStatus.SUCCEEDED,
      refundedAmount: params.amount,
    };
  }
}
