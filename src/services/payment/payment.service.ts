import { PaymentMethodType, PaymentStatus } from '../../constants/payment-status';
import { PaymentOrder } from '../../types/payment';
import { ApiError } from '../../utils/errors/api-error';
import { logger } from '../../utils/logger/logger';

export class PaymentService {
  async createPaymentOrder(
    orderId: string,
    transactionId: string,
    amount: number,
    method: PaymentMethodType
  ): Promise<PaymentOrder> {
    let fee = 0;
    if (method === PaymentMethodType.QRIS) {
      fee = Math.round(amount * 0.007); // 0.7% standard
    } else if (method === PaymentMethodType.VIRTUAL_ACCOUNT) {
      fee = 4000;
    }

    const total = amount + fee;
    const expiryTime = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour expiry

    let vaNumber: string | undefined;
    let qrPayload: string | undefined;

    if (method === PaymentMethodType.QRIS) {
      qrPayload = `00020101021226670014ID.LINKAJA.WWW01189360091100210000000215ID10200000000005204581253033605802ID5912SMARTPAY POS6007JAKARTA62070703A016304`;
    } else if (method === PaymentMethodType.VIRTUAL_ACCOUNT) {
      vaNumber = `8808${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    }

    const paymentOrder: PaymentOrder = {
      id: `pay_${Date.now()}`,
      orderId,
      transactionId,
      amount,
      fee,
      total,
      method,
      status: PaymentStatus.UNPAID,
      vaNumber,
      qrPayload,
      expiryTime,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    logger.info('Payment Order Created', { orderId, method, total });
    return paymentOrder;
  }
}

export const paymentService = new PaymentService();
