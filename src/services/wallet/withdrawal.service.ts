import { withdrawalRepository } from '../../repositories/withdrawal.repository';
import { walletService } from './wallet.service';
import { accountSecurityService } from '../security/account-security.service';
import { walletLimitRepository } from '../../repositories/wallet-limit.repository';
import { WalletWithdrawal, WithdrawalStatus } from '../../types/wallet';
import { ApiError } from '../../utils/errors/api-error';
import { auditLogService } from '../audit/audit-log.service';
import { logger } from '../../utils/logger/logger';

export interface RequestWithdrawalInput {
  userId: string;
  amount: number;
  destinationType: 'BANK_ACCOUNT' | 'EWALLET';
  destinationBank: string;
  destinationAccount: string;
  destinationName: string;
  pin: string;
  idempotencyKey?: string;
}

export class WithdrawalService {
  /**
   * Calculates deterministic withdrawal disbursement fee
   */
  calculateFee(amount: number, destinationType: 'BANK_ACCOUNT' | 'EWALLET'): number {
    if (destinationType === 'BANK_ACCOUNT') {
      return 4500; // BI-FAST network fee
    }
    return 2500; // E-wallet disbursement
  }

  /**
   * Evaluates withdrawal risk score (0 - 100) based on velocity and amount
   */
  calculateRiskScore(amount: number, isNewDestination: boolean): number {
    let score = 5;
    if (amount > 10000000) score += 20;
    if (amount > 50000000) score += 35;
    if (isNewDestination) score += 15;
    return Math.min(100, score);
  }

  /**
   * Requests a new withdrawal with PIN verification and atomic funds hold
   */
  async requestWithdrawal(input: RequestWithdrawalInput): Promise<WalletWithdrawal> {
    const minorAmount = Math.round(input.amount);
    if (minorAmount < 50000) {
      throw ApiError.badRequest('Minimal penarikan dana adalah Rp50.000');
    }

    // 1. PIN verification
    const pinCheck = await accountSecurityService.verifyPin(input.userId, input.pin);
    if (!pinCheck.isValid) {
      throw ApiError.badRequest(pinCheck.error || 'PIN Transaksi salah.');
    }

    const idemKey = input.idempotencyKey || `idem_wd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const existing = await withdrawalRepository.findByIdempotencyKey(idemKey);
    if (existing) return existing;

    const wallet = await walletService.getWallet(input.userId);
    const fee = this.calculateFee(minorAmount, input.destinationType);
    const totalRequired = minorAmount + fee;

    if (wallet.availableBalance < totalRequired) {
      throw ApiError.badRequest(
        `Saldo tidak mencukupi untuk penarikan sebesar Rp${minorAmount.toLocaleString('id-ID')} + biaya transfer Rp${fee.toLocaleString('id-ID')}. Total dibutuhkan: Rp${totalRequired.toLocaleString('id-ID')}`
      );
    }

    // 2. Atomic Hold of funds
    const { hold } = await walletService.hold(
      input.userId,
      totalRequired,
      'WITHDRAWAL',
      `WD-${Date.now().toString().slice(-6)}`,
      `Hold Penarikan ke ${input.destinationBank} ${input.destinationAccount} (${input.destinationName})`,
      `hold_${idemKey}`
    );

    const riskScore = this.calculateRiskScore(minorAmount, false);

    // 3. Create Withdrawal Record
    const withdrawal = await withdrawalRepository.create({
      walletId: wallet.id,
      userId: input.userId,
      amount: minorAmount,
      fee,
      netAmount: minorAmount,
      currency: wallet.currency,
      destinationType: input.destinationType,
      destinationBank: input.destinationBank.toUpperCase(),
      destinationAccount: input.destinationAccount,
      destinationName: input.destinationName.toUpperCase(),
      status: riskScore > 50 ? WithdrawalStatus.PENDING : WithdrawalStatus.PROCESSING,
      idempotencyKey: idemKey,
      holdId: hold.id,
      riskScore,
      requestedAt: new Date().toISOString(),
    });

    await auditLogService.recordEvent({
      actorUserId: input.userId,
      action: 'WALLET_WITHDRAWAL_REQUESTED',
      resource: 'wallet_withdrawals',
      resourceId: withdrawal.id,
      status: 'SUCCESS',
      description: `Permintaan penarikan dana Rp${minorAmount.toLocaleString('id-ID')} ke ${input.destinationBank} ${input.destinationAccount} berhasil diajukan (Hold #${hold.id}).`,
      metadata: { riskScore, fee, holdId: hold.id },
    });

    // If low risk, auto-complete simulation
    if (riskScore <= 50) {
      setTimeout(async () => {
        try {
          await this.completeWithdrawal(withdrawal.id, 'System Auto-Disbursement');
        } catch (e) {
          logger.error('Auto-disbursement failed', e);
        }
      }, 800);
    }

    return withdrawal;
  }

  /**
   * Finalizes / completes withdrawal by capturing the hold
   */
  async completeWithdrawal(withdrawalId: string, processorNotes?: string): Promise<WalletWithdrawal> {
    const wd = await withdrawalRepository.findById(withdrawalId);
    if (!wd) throw ApiError.notFound('Withdrawal record tidak ditemukan');
    if (wd.status === WithdrawalStatus.SUCCESS) return wd;

    if (!wd.holdId) {
      throw ApiError.badRequest('Hold ID tidak ditemukan pada data penarikan');
    }

    // Capture the hold
    await walletService.captureHold(
      wd.holdId,
      `Penarikan Dana ke ${wd.destinationBank} ${wd.destinationAccount} a.n. ${wd.destinationName}`,
      `cap_${wd.idempotencyKey}`
    );

    const updated = await withdrawalRepository.update(wd.id, {
      status: WithdrawalStatus.SUCCESS,
      processedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      reviewerNotes: processorNotes,
    });

    await auditLogService.recordEvent({
      actorUserId: wd.userId,
      action: 'WALLET_WITHDRAWAL_COMPLETED',
      resource: 'wallet_withdrawals',
      resourceId: wd.id,
      status: 'SUCCESS',
      description: `Penarikan dana Rp${wd.amount.toLocaleString('id-ID')} ke ${wd.destinationBank} ${wd.destinationAccount} berhasil ditransfer.`,
    });

    return updated;
  }

  /**
   * Rejects withdrawal and returns held funds back to available balance
   */
  async rejectWithdrawal(withdrawalId: string, reason: string, adminUserId?: string, adminName?: string): Promise<WalletWithdrawal> {
    const wd = await withdrawalRepository.findById(withdrawalId);
    if (!wd) throw ApiError.notFound('Withdrawal record tidak ditemukan');
    if (wd.status === WithdrawalStatus.SUCCESS || wd.status === WithdrawalStatus.REJECTED) {
      throw ApiError.badRequest(`Penarikan sudah berstatus ${wd.status}`);
    }

    if (wd.holdId) {
      await walletService.releaseHold(wd.holdId, `Penarikan ditolak: ${reason}`);
    }

    const updated = await withdrawalRepository.update(wd.id, {
      status: WithdrawalStatus.REJECTED,
      failureReason: reason,
      reviewerId: adminUserId,
      reviewerNotes: `${adminName ? adminName + ': ' : ''}${reason}`,
      failedAt: new Date().toISOString(),
    });

    await auditLogService.recordEvent({
      actorUserId: adminUserId || wd.userId,
      actorName: adminName,
      action: 'WALLET_WITHDRAWAL_REJECTED',
      resource: 'wallet_withdrawals',
      resourceId: wd.id,
      status: 'SUCCESS',
      description: `Penarikan dana Rp${wd.amount.toLocaleString('id-ID')} ditolak. Alasan: ${reason}`,
    });

    return updated;
  }

  async getWithdrawalHistory(userId: string) {
    return withdrawalRepository.findByUserId(userId);
  }
}

export const withdrawalService = new WithdrawalService();
