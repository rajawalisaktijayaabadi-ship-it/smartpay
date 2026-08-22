import { transactionRepository } from '../../repositories/transaction.repository';
import { Transaction, TransactionCategory } from '../../types/transaction';
import { TransactionStatus } from '../../constants/transaction-status';
import { PaymentMethodType } from '../../constants/payment-status';
import { ApiError } from '../../utils/errors/api-error';
import { generateIdempotencyKey } from '../../utils/security/idempotency';
import { logger } from '../../utils/logger/logger';
import { PaginationParams, PaginationMeta } from '../../types/common';

export interface CreateTransactionPayload {
  userId: string;
  merchantId?: string;
  category: TransactionCategory;
  amount: number;
  fee?: number;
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

export class TransactionService {
  async createTransaction(payload: CreateTransactionPayload): Promise<Transaction> {
    if (payload.amount <= 0) {
      throw ApiError.badRequest('Nominal transaksi harus lebih besar dari Rp 0');
    }

    const idemKey = payload.idempotencyKey || generateIdempotencyKey('TRX');

    // Check Idempotency
    const existing = await transactionRepository.findByIdempotencyKey(idemKey);
    if (existing) {
      logger.info('Duplicate idempotency key detected, returning existing transaction', { idemKey, id: existing.id });
      return existing;
    }

    const fee = payload.fee || 0;
    const adminFee = payload.adminFee || 0;
    const totalAmount = payload.amount + fee + adminFee;
    const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const transactionNo = `TRX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const trx = await transactionRepository.create({
      transactionNo,
      orderId,
      idempotencyKey: idemKey,
      userId: payload.userId,
      merchantId: payload.merchantId,
      category: payload.category,
      amount: payload.amount,
      fee,
      adminFee,
      totalAmount,
      status: TransactionStatus.INITIATED,
      paymentMethod: payload.paymentMethod,
      productCode: payload.productCode,
      productName: payload.productName,
      customerPhone: payload.customerPhone,
      customerEmail: payload.customerEmail,
      customerAccountNo: payload.customerAccountNo,
      metadata: payload.metadata,
    });

    logger.info('Transaction Initiated', { transactionNo, orderId, amount: payload.amount });
    return trx;
  }

  async getTransaction(id: string): Promise<Transaction> {
    const trx = await transactionRepository.findById(id);
    if (!trx) throw ApiError.notFound('Transaksi tidak ditemukan');
    return trx;
  }

  async getUserTransactions(userId: string, params?: PaginationParams): Promise<{ data: Transaction[]; meta: PaginationMeta }> {
    return transactionRepository.findByUserId(userId, params);
  }

  async updateStatus(id: string, status: TransactionStatus, providerReference?: string): Promise<Transaction> {
    const existing = await this.getTransaction(id);
    const updated = await transactionRepository.update(existing.id, {
      status,
      ...(providerReference ? { providerReference } : {}),
    });
    logger.info('Transaction Status Updated', { id, oldStatus: existing.status, newStatus: status });
    return updated;
  }
}

export const transactionService = new TransactionService();
