import { BaseEntity } from './common';
import { TransactionStatus } from '../constants/transaction-status';
import { PaymentMethodType } from '../constants/payment-status';

export enum TransactionCategory {
  DEPOSIT = 'DEPOSIT',
  PPOB_PULSA = 'PPOB_PULSA',
  PPOB_DATA = 'PPOB_DATA',
  PPOB_PLN = 'PPOB_PLN',
  PPOB_PDAM = 'PPOB_PDAM',
  PPOB_BPJS = 'PPOB_BPJS',
  PPOB_GAME = 'PPOB_GAME',
  PPOB_EWALLET = 'PPOB_EWALLET',
  PPOB_VOUCHER = 'PPOB_VOUCHER',
  TRAVEL_FLIGHT = 'TRAVEL_FLIGHT',
  TRAVEL_TRAIN = 'TRAVEL_TRAIN',
  PAYMENT_GATEWAY_CHARGE = 'PAYMENT_GATEWAY_CHARGE',
  PAYMENT_LINK = 'PAYMENT_LINK',
  SETTLEMENT = 'SETTLEMENT',
  REFUND = 'REFUND',
}

export interface Transaction extends BaseEntity {
  transactionNo: string;
  orderId: string;
  idempotencyKey?: string;
  userId: string;
  merchantId?: string;
  category: TransactionCategory;
  amount: number;
  fee: number;
  adminFee: number;
  totalAmount: number;
  status: TransactionStatus;
  paymentMethod: PaymentMethodType;
  providerCode?: string;
  providerReference?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAccountNo?: string;
  productCode?: string;
  productName?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}
