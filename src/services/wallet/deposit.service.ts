import { depositRepository } from '../../repositories/deposit.repository';
import { walletService } from './wallet.service';
import { walletLimitRepository } from '../../repositories/wallet-limit.repository';
import { WalletDeposit, DepositStatus, LedgerReferenceType } from '../../types/wallet';
import { ApiError } from '../../utils/errors/api-error';
import { auditLogService } from '../audit/audit-log.service';
import { logger } from '../../utils/logger/logger';

export interface InitiateDepositInput {
  userId: string;
  amount: number;
  paymentMethod: string; // QRIS, VA_BCA, VA_MANDIRI, VA_BRI, VA_BNI, EWALLET_GOPAY, EWALLET_OVO, EWALLET_DANA
  idempotencyKey?: string;
}

export interface DepositCallbackPayload {
  paymentReference: string;
  externalReference?: string;
  amountReceived: number;
  status: 'PAID' | 'FAILED' | 'EXPIRED';
  signature?: string;
}

export class DepositService {
  /**
   * Calculates deterministic payment channel fees (server-side only)
   */
  calculateFee(amount: number, method: string): number {
    switch (method.toUpperCase()) {
      case 'QRIS':
        // Bank Indonesia standard QRIS MDR 0.7% for regular merchants, or free for promotional tier
        return Math.round(amount * 0.007);
      case 'VA_BCA':
      case 'VA_MANDIRI':
      case 'VA_BRI':
      case 'VA_BNI':
        return 2500; // Flat Rp2.500 bank switching fee
      case 'EWALLET_GOPAY':
      case 'EWALLET_OVO':
      case 'EWALLET_DANA':
        return Math.round(amount * 0.015); // 1.5% e-wallet processing fee
      default:
        return 0;
    }
  }

  /**
   * Initiates a new deposit order with deterministic payment reference and expiration
   */
  async initiateDeposit(input: InitiateDepositInput): Promise<WalletDeposit> {
    const minorAmount = Math.round(input.amount);
    if (minorAmount < 10000) {
      throw ApiError.badRequest('Minimal deposit adalah Rp10.000');
    }
    if (minorAmount > 500000000) {
      throw ApiError.badRequest('Maksimal deposit per transaksi adalah Rp500.000.000');
    }

    const idemKey = input.idempotencyKey || `idem_dep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const existing = await depositRepository.findByIdempotencyKey(idemKey);
    if (existing) {
      return existing;
    }

    const wallet = await walletService.getWallet(input.userId);
    const fee = this.calculateFee(minorAmount, input.paymentMethod);
    const netAmount = minorAmount; // Standard wallet deposit: user gets full amount or minus fee depending on channel

    const prefix = input.paymentMethod.toUpperCase().startsWith('VA') ? 'VA' : (input.paymentMethod.toUpperCase() === 'QRIS' ? 'QRIS' : 'DEP');
    const paymentRef = `${prefix}-${Date.now().toString().slice(-8)}-${Math.floor(1000 + Math.random() * 9000)}`;

    const deposit = await depositRepository.create({
      walletId: wallet.id,
      userId: input.userId,
      amount: minorAmount,
      fee,
      netAmount,
      currency: wallet.currency,
      paymentMethod: input.paymentMethod,
      paymentReference: paymentRef,
      status: DepositStatus.INITIATED,
      idempotencyKey: idemKey,
      expiredAt: new Date(Date.now() + 86400000).toISOString(), // 24h
      metadata: {
        channelType: input.paymentMethod,
        vaNumber: input.paymentMethod.includes('VA') ? `88001${input.userId.replace(/\D/g, '').padEnd(8, '0').slice(0, 8)}` : undefined,
        qrString: input.paymentMethod === 'QRIS' ? `00020101021226590014ID.LINKAJA.WWW01189360000000000000005204581253033605802ID5914SMARTPAY GW6007JAKARTA61051219062070703A016304${paymentRef}` : undefined,
      },
    });

    await auditLogService.recordEvent({
      actorUserId: input.userId,
      action: 'WALLET_DEPOSIT_INITIATED',
      resource: 'wallet_deposits',
      resourceId: deposit.id,
      status: 'SUCCESS',
      description: `Inisiasi deposit Rp${minorAmount.toLocaleString('id-ID')} via ${input.paymentMethod} (Ref: ${paymentRef}).`,
    });

    return deposit;
  }

  /**
   * Processes bank / payment gateway callback webhook with strict idempotency and double-entry credit
   */
  async processDepositCallback(payload: DepositCallbackPayload): Promise<WalletDeposit> {
    const deposit = await depositRepository.findByPaymentReference(payload.paymentReference);
    if (!deposit) {
      throw ApiError.notFound(`Deposit record dengan referensi '${payload.paymentReference}' tidak ditemukan.`);
    }

    // 1. Check current state - if already success, do not process twice
    if (deposit.status === DepositStatus.SUCCESS) {
      logger.info('Duplicate deposit callback ignored (Already SUCCESS)', { ref: payload.paymentReference });
      return deposit;
    }

    if (deposit.status === DepositStatus.EXPIRED || deposit.status === DepositStatus.CANCELLED) {
      throw ApiError.badRequest(`Deposit #${payload.paymentReference} sudah ${deposit.status} dan tidak dapat diproses.`);
    }

    if (payload.status === 'PAID') {
      // 2. Credit the wallet atomically
      const { ledgerId, transactionId } = await walletService.credit(
        deposit.userId,
        deposit.netAmount,
        LedgerReferenceType.DEPOSIT,
        deposit.paymentReference,
        `Deposit Saldo via ${deposit.paymentMethod} (${deposit.paymentReference})`,
        {
          idempotencyKey: `callback_${deposit.idempotencyKey}`,
          metadata: {
            externalReference: payload.externalReference,
            channel: deposit.paymentMethod,
          },
        }
      );

      // 3. Mark deposit as SUCCESS
      const updatedDeposit = await depositRepository.update(deposit.id, {
        status: DepositStatus.SUCCESS,
        externalReference: payload.externalReference,
        completedAt: new Date().toISOString(),
      });

      await auditLogService.recordEvent({
        actorUserId: deposit.userId,
        action: 'WALLET_DEPOSIT_SUCCESS',
        resource: 'wallet_deposits',
        resourceId: deposit.id,
        status: 'SUCCESS',
        description: `Deposit Rp${deposit.netAmount.toLocaleString('id-ID')} via ${deposit.paymentMethod} berhasil diselesaikan.`,
        metadata: { ledgerId, transactionId, externalReference: payload.externalReference },
      });

      return updatedDeposit;
    } else if (payload.status === 'EXPIRED') {
      const updated = await depositRepository.update(deposit.id, { status: DepositStatus.EXPIRED });
      return updated;
    } else {
      const updated = await depositRepository.update(deposit.id, { status: DepositStatus.FAILED });
      return updated;
    }
  }

  async getDepositHistory(userId: string) {
    return depositRepository.findByUserId(userId);
  }
}

export const depositService = new DepositService();
