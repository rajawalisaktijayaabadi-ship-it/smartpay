import { BaseEntity } from './common';
import { PaymentMethodType, PaymentStatus } from '../constants/payment-status';

export interface PaymentMethodConfig {
  code: PaymentMethodType;
  name: string;
  category: 'QRIS' | 'VA' | 'E_WALLET' | 'CARD' | 'RETAIL' | 'DIRECT';
  feeFixed: number;
  feePercentage: number;
  minAmount: number;
  maxAmount: number;
  isActive: boolean;
  iconName: string;
}

export interface PaymentOrder extends BaseEntity {
  orderId: string;
  transactionId: string;
  amount: number;
  fee: number;
  total: number;
  method: PaymentMethodType;
  status: PaymentStatus;
  paymentUrl?: string;
  qrPayload?: string;
  vaNumber?: string;
  expiryTime: string;
  paidAt?: string | null;
}
