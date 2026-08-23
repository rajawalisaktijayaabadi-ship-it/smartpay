import {
  TransactionEngineService,
  transactionEngineService,
  CreateTransactionContract,
} from './transaction-engine.service';
import { Transaction, TransactionCategory, TransactionStatus, TransactionType, ServiceType } from '../../types/transaction';
import { PaymentMethodType } from '../../constants/payment-status';
import { PaginationParams, PaginationMeta } from '../../types/common';

export interface CreateTransactionPayload {
  userId: string;
  merchantId?: string;
  category?: TransactionCategory;
  transactionType?: TransactionType;
  serviceType?: ServiceType;
  amount: number;
  fee?: number;
  feeAmount?: number;
  adminFee?: number;
  paymentMethod: PaymentMethodType;
  productCode?: string;
  productName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAccountNo?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
}

export class TransactionServiceWrapper {
  async createTransaction(payload: CreateTransactionPayload): Promise<Transaction> {
    const trxType =
      payload.transactionType ||
      (payload.category === 'DEPOSIT'
        ? TransactionType.DEPOSIT
        : payload.category === 'REFUND'
        ? TransactionType.REFUND
        : payload.category === 'PAYMENT_GATEWAY_CHARGE'
        ? TransactionType.PAYMENT
        : payload.category === 'TRAVEL_FLIGHT' || payload.category === 'TRAVEL_TRAIN'
        ? TransactionType.TICKET
        : TransactionType.PPOB);

    const srvType =
      payload.serviceType ||
      (payload.category === 'DEPOSIT'
        ? ServiceType.DEPOSIT
        : payload.category === 'PPOB_PLN'
        ? ServiceType.PLN
        : payload.category === 'PPOB_PDAM'
        ? ServiceType.PDAM
        : payload.category === 'PPOB_BPJS'
        ? ServiceType.BPJS
        : payload.category === 'PPOB_DATA'
        ? ServiceType.DATA
        : payload.category === 'TRAVEL_TRAIN'
        ? ServiceType.TRAIN
        : payload.category === 'TRAVEL_FLIGHT'
        ? ServiceType.FLIGHT
        : payload.category === 'PPOB_EWALLET'
        ? ServiceType.EWALLET
        : payload.category === 'PPOB_GAME'
        ? ServiceType.GAME
        : payload.category === 'PPOB_VOUCHER'
        ? ServiceType.VOUCHER
        : ServiceType.PULSA);

    return transactionEngineService.createTransaction({
      userId: payload.userId,
      merchantId: payload.merchantId,
      transactionType: trxType,
      serviceType: srvType,
      amount: payload.amount,
      feeAmount: (payload.fee || payload.feeAmount || 0) + (payload.adminFee || 0),
      paymentMethod: payload.paymentMethod,
      productCode: payload.productCode,
      productName: payload.productName,
      customerPhone: payload.customerPhone,
      customerEmail: payload.customerEmail,
      customerAccountNo: payload.customerAccountNo,
      idempotencyKey: payload.idempotencyKey,
      metadata: payload.metadata,
    });
  }

  async getTransaction(id: string): Promise<Transaction> {
    const { transaction } = await transactionEngineService.getTransactionDetails(id);
    return transaction;
  }

  async getUserTransactions(
    userId: string,
    params?: PaginationParams
  ): Promise<{ data: Transaction[]; meta: PaginationMeta }> {
    return transactionEngineService.queryTransactions({ ...params, userId });
  }

  async updateStatus(
    id: string,
    status: TransactionStatus,
    providerReference?: string
  ): Promise<Transaction> {
    const { transactionRepository } = await import('../../repositories/transaction.repository');
    return transactionRepository.update(id, {
      status,
      ...(providerReference ? { providerReference } : {}),
    });
  }
}

export const transactionService = new TransactionServiceWrapper();
export { transactionEngineService };
