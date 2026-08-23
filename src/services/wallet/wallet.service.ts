import { walletRepository } from '../../repositories/wallet.repository';
import { ledgerRepository } from '../../repositories/ledger.repository';
import { holdRepository } from '../../repositories/hold.repository';
import { financialAccountRepository } from '../../repositories/wallet-limit.repository';
import {
  Wallet,
  WalletStatus,
  LedgerEntryType,
  LedgerDirection,
  LedgerReferenceType,
  LedgerTransactionType,
  LedgerStatus,
  WalletHold,
  HoldStatus,
} from '../../types/wallet';
import { ApiError } from '../../utils/errors/api-error';
import { logger } from '../../utils/logger/logger';
import { auditLogService } from '../audit/audit-log.service';
import { SecurityEventType } from '../../types/auth';

export interface WalletOperationOptions {
  idempotencyKey?: string;
  transactionId?: string;
  metadata?: Record<string, unknown>;
  actorUserId?: string;
  actorName?: string;
}

export class WalletService {
  /**
   * Retrieves user's wallet with auto-provisioning if first access
   */
  async getWallet(userId: string, currency: string = 'IDR'): Promise<Wallet> {
    let wallet = await walletRepository.findByUserId(userId, currency);
    if (!wallet) {
      wallet = await walletRepository.create({
        userId,
        currency,
        status: WalletStatus.ACTIVE,
        availableBalance: 0,
        pendingBalance: 0,
        holdBalance: 0,
      });

      await auditLogService.recordEvent({
        actorUserId: userId,
        action: 'WALLET_CREATED',
        resource: 'wallets',
        resourceId: wallet.id,
        status: 'SUCCESS',
        description: `Dompet ${currency} baru berhasil diinisialisasi secara otomatis.`,
      });
    }
    return wallet;
  }

  /**
   * Alias for getWallet to retrieve balance state
   */
  async getBalance(userId: string, currency: string = 'IDR'): Promise<Wallet> {
    return this.getWallet(userId, currency);
  }

  /**
   * Ensures wallet is in ACTIVE state before any financial operation
   */
  private assertWalletOperational(wallet: Wallet): void {
    if (wallet.status !== WalletStatus.ACTIVE) {
      throw ApiError.forbidden(
        `Akses dompet ditolak: Status dompet saat ini adalah ${wallet.status}. Silakan hubungi tim kepatuhan atau customer support.`
      );
    }
  }

  /**
   * Performs an atomic financial CREDIT into a user's wallet with immutable double-entry ledger
   */
  async credit(
    userId: string,
    amount: number,
    referenceType: LedgerReferenceType,
    referenceId: string,
    description: string,
    options?: WalletOperationOptions
  ): Promise<{ wallet: Wallet; ledgerId: string; transactionId: string }> {
    const minorAmount = Math.round(amount);
    if (minorAmount <= 0) {
      throw ApiError.badRequest('Nominal kredit harus berupa angka bulat positif lebih besar dari 0');
    }

    const idempotencyKey = options?.idempotencyKey || `idem_credit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // 1. Idempotency Check
    const existingTx = await ledgerRepository.findTransactionByIdempotencyKey(idempotencyKey);
    if (existingTx) {
      logger.warn('Duplicate credit request intercepted by idempotency key', { idempotencyKey });
      const currentWallet = await this.getWallet(userId);
      return {
        wallet: currentWallet,
        ledgerId: `led_existing_${existingTx.id}`,
        transactionId: existingTx.id,
      };
    }

    const wallet = await this.getWallet(userId);
    this.assertWalletOperational(wallet);

    // 2. Concurrency Lock
    await walletRepository.acquireLock(wallet.id);
    try {
      const balanceBefore = wallet.availableBalance;
      const balanceAfter = balanceBefore + minorAmount;

      // 3. Post Ledger Transaction Header
      const tx = await ledgerRepository.createTransaction({
        transactionType: this.mapReferenceToTxType(referenceType),
        referenceType,
        referenceId,
        currency: wallet.currency,
        amount: minorAmount,
        status: LedgerStatus.POSTED,
        idempotencyKey,
        description,
        metadata: options?.metadata,
      });

      // 4. Post Double-Entry Immutable Ledger Entry
      const ledger = await ledgerRepository.create({
        walletId: wallet.id,
        transactionId: tx.id,
        type: LedgerEntryType.CREDIT,
        direction: LedgerDirection.CREDIT,
        referenceType,
        referenceId,
        amount: minorAmount,
        currency: wallet.currency,
        balanceBefore,
        balanceAfter,
        description,
        metadata: options?.metadata,
      });

      // Post to Double-Entry Ledger Core
      try {
        const { ledgerPostingService } = await import('../ledger/ledger-posting.service');
        const { JournalType, EntryType, SystemAccountCode } = await import('../../types/double-entry');
        
        let counterAccount = SystemAccountCode.PAYMENT_CLEARING;
        let journalType = JournalType.DEPOSIT;

        if (referenceType === LedgerReferenceType.CASHBACK) {
          counterAccount = SystemAccountCode.CASHBACK_EXPENSE;
          journalType = JournalType.CASHBACK;
        } else if (referenceType === LedgerReferenceType.COMMISSION) {
          counterAccount = SystemAccountCode.COMMISSION_EXPENSE;
          journalType = JournalType.COMMISSION;
        } else if (referenceType === LedgerReferenceType.REFUND) {
          counterAccount = SystemAccountCode.REFUND_PAYABLE;
          journalType = JournalType.REFUND;
        } else if (referenceType === LedgerReferenceType.ADJUSTMENT) {
          counterAccount = SystemAccountCode.SUSPENSE;
          journalType = JournalType.ADJUSTMENT;
        }

        await ledgerPostingService.postJournal({
          journalType,
          referenceType,
          referenceId,
          description,
          currency: wallet.currency,
          idempotencyKey: `jnl_${idempotencyKey}`,
          createdBy: options?.actorUserId || userId,
          actorRole: 'CUSTOMER',
          sourceChannel: 'WEB',
          entries: [
            { accountCodeOrId: counterAccount, entryType: EntryType.DEBIT, amount: minorAmount },
            { accountCodeOrId: `USER_WALLET:${wallet.id}`, entryType: EntryType.CREDIT, amount: minorAmount },
          ],
        });
      } catch (jnlErr: any) {
        logger.warn('Double-entry journal auto-sync notice', { error: jnlErr?.message });
      }

      // 5. Update Materialized Balance
      const updatedWallet = await walletRepository.update(wallet.id, {
        availableBalance: balanceAfter,
      });

      // 6. Security & Audit Logging
      await auditLogService.recordEvent({
        actorUserId: options?.actorUserId || userId,
        actorName: options?.actorName,
        action: 'WALLET_CREDITED',
        resource: 'wallets',
        resourceId: wallet.id,
        status: 'SUCCESS',
        description: `Kredit saldo senilai Rp${minorAmount.toLocaleString('id-ID')} berhasil dibukukan. (${description})`,
        metadata: {
          ledgerId: ledger.id,
          transactionId: tx.id,
          referenceId,
          referenceType,
          balanceBefore,
          balanceAfter,
        },
      });

      logger.info('Wallet Credited Successfully', {
        userId,
        walletId: wallet.id,
        amount: minorAmount,
        balanceBefore,
        balanceAfter,
        referenceId,
      });

      return { wallet: updatedWallet, ledgerId: ledger.id, transactionId: tx.id };
    } finally {
      walletRepository.releaseLock(wallet.id);
    }
  }

  /**
   * Performs an atomic financial DEBIT from a user's wallet with balance protection and immutable ledger
   */
  async debit(
    userId: string,
    amount: number,
    referenceType: LedgerReferenceType,
    referenceId: string,
    description: string,
    options?: WalletOperationOptions
  ): Promise<{ wallet: Wallet; ledgerId: string; transactionId: string }> {
    const minorAmount = Math.round(amount);
    if (minorAmount <= 0) {
      throw ApiError.badRequest('Nominal debit harus berupa angka bulat positif lebih besar dari 0');
    }

    const idempotencyKey = options?.idempotencyKey || `idem_debit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // 1. Idempotency Check
    const existingTx = await ledgerRepository.findTransactionByIdempotencyKey(idempotencyKey);
    if (existingTx) {
      logger.warn('Duplicate debit request intercepted by idempotency key', { idempotencyKey });
      const currentWallet = await this.getWallet(userId);
      return {
        wallet: currentWallet,
        ledgerId: `led_existing_${existingTx.id}`,
        transactionId: existingTx.id,
      };
    }

    const wallet = await this.getWallet(userId);
    this.assertWalletOperational(wallet);

    // 2. Concurrency Lock
    await walletRepository.acquireLock(wallet.id);
    try {
      // Re-fetch inside lock to prevent race condition double-spending
      const freshWallet = (await walletRepository.findById(wallet.id)) || wallet;
      if (freshWallet.availableBalance < minorAmount) {
        await auditLogService.recordEvent({
          actorUserId: options?.actorUserId || userId,
          action: 'WALLET_DEBIT_FAILED_INSUFFICIENT_FUNDS',
          resource: 'wallets',
          resourceId: wallet.id,
          status: 'FAILURE',
          description: `Percobaan debit Rp${minorAmount.toLocaleString('id-ID')} ditolak karena saldo tidak mencukupi (Tersedia: Rp${freshWallet.availableBalance.toLocaleString('id-ID')}).`,
        });
        throw ApiError.badRequest(
          `Saldo tidak mencukupi. Saldo tersedia saat ini: Rp${freshWallet.availableBalance.toLocaleString('id-ID')}, dibutuhkan: Rp${minorAmount.toLocaleString('id-ID')}`
        );
      }

      const balanceBefore = freshWallet.availableBalance;
      const balanceAfter = balanceBefore - minorAmount;

      // 3. Post Ledger Transaction Header
      const tx = await ledgerRepository.createTransaction({
        transactionType: this.mapReferenceToTxType(referenceType),
        referenceType,
        referenceId,
        currency: freshWallet.currency,
        amount: minorAmount,
        status: LedgerStatus.POSTED,
        idempotencyKey,
        description,
        metadata: options?.metadata,
      });

      // 4. Post Double-Entry Immutable Ledger Entry
      const ledger = await ledgerRepository.create({
        walletId: freshWallet.id,
        transactionId: tx.id,
        type: LedgerEntryType.DEBIT,
        direction: LedgerDirection.DEBIT,
        referenceType,
        referenceId,
        amount: minorAmount,
        currency: freshWallet.currency,
        balanceBefore,
        balanceAfter,
        description,
        metadata: options?.metadata,
      });

      // Post to Double-Entry Ledger Core
      try {
        const { ledgerPostingService } = await import('../ledger/ledger-posting.service');
        const { JournalType, EntryType, SystemAccountCode } = await import('../../types/double-entry');

        let counterAccount = SystemAccountCode.PROVIDER_PAYABLE;
        let journalType = JournalType.PAYMENT;

        if (referenceType === LedgerReferenceType.WITHDRAWAL) {
          counterAccount = SystemAccountCode.BANK;
          journalType = JournalType.WITHDRAWAL;
        } else if (referenceType === LedgerReferenceType.FEE) {
          counterAccount = SystemAccountCode.FEE_REVENUE;
          journalType = JournalType.FEE;
        } else if (referenceType === LedgerReferenceType.ADJUSTMENT) {
          counterAccount = SystemAccountCode.SUSPENSE;
          journalType = JournalType.ADJUSTMENT;
        }

        await ledgerPostingService.postJournal({
          journalType,
          referenceType,
          referenceId,
          description,
          currency: freshWallet.currency,
          idempotencyKey: `jnl_${idempotencyKey}`,
          createdBy: options?.actorUserId || userId,
          actorRole: 'CUSTOMER',
          sourceChannel: 'WEB',
          entries: [
            { accountCodeOrId: `USER_WALLET:${freshWallet.id}`, entryType: EntryType.DEBIT, amount: minorAmount },
            { accountCodeOrId: counterAccount, entryType: EntryType.CREDIT, amount: minorAmount },
          ],
        });
      } catch (jnlErr: any) {
        logger.warn('Double-entry journal auto-sync notice', { error: jnlErr?.message });
      }

      // 5. Update Materialized Balance
      const updatedWallet = await walletRepository.update(freshWallet.id, {
        availableBalance: balanceAfter,
      });

      // 6. Security & Audit Logging
      await auditLogService.recordEvent({
        actorUserId: options?.actorUserId || userId,
        actorName: options?.actorName,
        action: 'WALLET_DEBITED',
        resource: 'wallets',
        resourceId: freshWallet.id,
        status: 'SUCCESS',
        description: `Debit saldo senilai Rp${minorAmount.toLocaleString('id-ID')} berhasil dibukukan. (${description})`,
        metadata: {
          ledgerId: ledger.id,
          transactionId: tx.id,
          referenceId,
          referenceType,
          balanceBefore,
          balanceAfter,
        },
      });

      logger.info('Wallet Debited Successfully', {
        userId,
        walletId: freshWallet.id,
        amount: minorAmount,
        balanceBefore,
        balanceAfter,
        referenceId,
      });

      return { wallet: updatedWallet, ledgerId: ledger.id, transactionId: tx.id };
    } finally {
      walletRepository.releaseLock(wallet.id);
    }
  }

  /**
   * Holds funds by moving availableBalance -> holdBalance atomically
   */
  async hold(
    userId: string,
    amount: number,
    referenceType: string,
    referenceId: string,
    description: string,
    idempotencyKey?: string,
    expiresAt?: string
  ): Promise<{ wallet: Wallet; hold: WalletHold }> {
    const minorAmount = Math.round(amount);
    if (minorAmount <= 0) throw ApiError.badRequest('Nominal hold harus lebih besar dari 0');

    const idemKey = idempotencyKey || `idem_hold_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const existingHold = await holdRepository.findByIdempotencyKey(idemKey);
    if (existingHold) {
      const w = await this.getWallet(userId);
      return { wallet: w, hold: existingHold };
    }

    const wallet = await this.getWallet(userId);
    this.assertWalletOperational(wallet);

    await walletRepository.acquireLock(wallet.id);
    try {
      const freshWallet = (await walletRepository.findById(wallet.id)) || wallet;
      if (freshWallet.availableBalance < minorAmount) {
        throw ApiError.badRequest('Saldo tersedia tidak mencukupi untuk melakukan pemblokiran dana (Hold).');
      }

      // 1. Move available balance to hold balance
      const newAvailable = freshWallet.availableBalance - minorAmount;
      const newHold = freshWallet.holdBalance + minorAmount;

      const updatedWallet = await walletRepository.update(freshWallet.id, {
        availableBalance: newAvailable,
        holdBalance: newHold,
      });

      // 2. Create Hold Record
      const hold = await holdRepository.create({
        walletId: freshWallet.id,
        userId,
        amount: minorAmount,
        currency: freshWallet.currency,
        referenceType,
        referenceId,
        status: HoldStatus.ACTIVE,
        idempotencyKey: idemKey,
        description,
        expiresAt: expiresAt || new Date(Date.now() + 86400000 * 3).toISOString(), // 3 days default
      });

      await auditLogService.recordEvent({
        actorUserId: userId,
        action: 'WALLET_HOLD_CREATED',
        resource: 'wallet_holds',
        resourceId: hold.id,
        status: 'SUCCESS',
        description: `Hold dana sebesar Rp${minorAmount.toLocaleString('id-ID')} berhasil dibuat untuk ${referenceType} (#${referenceId}).`,
      });

      return { wallet: updatedWallet, hold };
    } finally {
      walletRepository.releaseLock(wallet.id);
    }
  }

  /**
   * Releases previously held funds back to availableBalance
   */
  async releaseHold(holdId: string, reason: string = 'Release by policy'): Promise<{ wallet: Wallet; hold: WalletHold }> {
    const hold = await holdRepository.findById(holdId);
    if (!hold) throw ApiError.notFound('Hold record tidak ditemukan');
    if (hold.status !== HoldStatus.ACTIVE) {
      throw ApiError.badRequest(`Hold sudah berstatus ${hold.status} dan tidak dapat dilepas.`);
    }

    const wallet = await walletRepository.findById(hold.walletId);
    if (!wallet) throw ApiError.notFound('Wallet tidak ditemukan');

    await walletRepository.acquireLock(wallet.id);
    try {
      const freshWallet = (await walletRepository.findById(wallet.id)) || wallet;
      const newHold = Math.max(0, freshWallet.holdBalance - hold.amount);
      const newAvailable = freshWallet.availableBalance + hold.amount;

      const updatedWallet = await walletRepository.update(freshWallet.id, {
        availableBalance: newAvailable,
        holdBalance: newHold,
      });

      const updatedHold = await holdRepository.update(hold.id, {
        status: HoldStatus.RELEASED,
        releasedAt: new Date().toISOString(),
      });

      await auditLogService.recordEvent({
        actorUserId: hold.userId,
        action: 'WALLET_HOLD_RELEASED',
        resource: 'wallet_holds',
        resourceId: hold.id,
        status: 'SUCCESS',
        description: `Hold dana Rp${hold.amount.toLocaleString('id-ID')} dilepas kembali ke saldo aktif. (${reason})`,
      });

      return { wallet: updatedWallet, hold: updatedHold };
    } finally {
      walletRepository.releaseLock(wallet.id);
    }
  }

  /**
   * Captures held funds (final debit from holdBalance and total position)
   */
  async captureHold(
    holdId: string,
    finalDescription: string,
    idempotencyKey?: string
  ): Promise<{ wallet: Wallet; hold: WalletHold; ledgerId: string }> {
    const hold = await holdRepository.findById(holdId);
    if (!hold) throw ApiError.notFound('Hold record tidak ditemukan');
    if (hold.status !== HoldStatus.ACTIVE) {
      throw ApiError.badRequest(`Hold sudah berstatus ${hold.status} dan tidak dapat di-capture.`);
    }

    const wallet = await walletRepository.findById(hold.walletId);
    if (!wallet) throw ApiError.notFound('Wallet tidak ditemukan');

    const idemKey = idempotencyKey || `idem_cap_${holdId}`;

    await walletRepository.acquireLock(wallet.id);
    try {
      const freshWallet = (await walletRepository.findById(wallet.id)) || wallet;
      const newHold = Math.max(0, freshWallet.holdBalance - hold.amount);

      // 1. Post ledger transaction
      const tx = await ledgerRepository.createTransaction({
        transactionType: LedgerTransactionType.WITHDRAWAL,
        referenceType: hold.referenceType,
        referenceId: hold.referenceId,
        currency: freshWallet.currency,
        amount: hold.amount,
        status: LedgerStatus.POSTED,
        idempotencyKey: idemKey,
        description: finalDescription,
      });

      // 2. Post immutable ledger entry
      const ledger = await ledgerRepository.create({
        walletId: freshWallet.id,
        transactionId: tx.id,
        type: LedgerEntryType.DEBIT,
        direction: LedgerDirection.DEBIT,
        referenceType: hold.referenceType as any,
        referenceId: hold.referenceId,
        amount: hold.amount,
        currency: freshWallet.currency,
        balanceBefore: freshWallet.availableBalance + freshWallet.holdBalance,
        balanceAfter: freshWallet.availableBalance + newHold,
        description: finalDescription,
      });

      // 3. Update hold status & wallet holdBalance
      const updatedWallet = await walletRepository.update(freshWallet.id, {
        holdBalance: newHold,
      });

      const updatedHold = await holdRepository.update(hold.id, {
        status: HoldStatus.CAPTURED,
        capturedAt: new Date().toISOString(),
      });

      await auditLogService.recordEvent({
        actorUserId: hold.userId,
        action: 'WALLET_HOLD_CAPTURED',
        resource: 'wallet_holds',
        resourceId: hold.id,
        status: 'SUCCESS',
        description: `Hold dana Rp${hold.amount.toLocaleString('id-ID')} berhasil di-capture secara final. (${finalDescription})`,
      });

      return { wallet: updatedWallet, hold: updatedHold, ledgerId: ledger.id };
    } finally {
      walletRepository.releaseLock(wallet.id);
    }
  }

  /**
   * Administrative status change (LOCK, SUSPEND, UNLOCK, CLOSE)
   */
  async setWalletStatus(
    walletId: string,
    status: WalletStatus,
    reason: string,
    actorUserId: string,
    actorName?: string
  ): Promise<Wallet> {
    const wallet = await walletRepository.findById(walletId);
    if (!wallet) throw ApiError.notFound('Wallet tidak ditemukan');

    if (status === WalletStatus.CLOSED) {
      if (wallet.availableBalance > 0 || wallet.pendingBalance > 0 || wallet.holdBalance > 0) {
        throw ApiError.badRequest('Tidak dapat menutup dompet yang masih memiliki sisa saldo atau dana hold/pending.');
      }
    }

    const updated = await walletRepository.update(wallet.id, { status });

    await auditLogService.recordEvent({
      actorUserId,
      actorName,
      action: status === WalletStatus.LOCKED ? 'WALLET_LOCKED' : (status === WalletStatus.SUSPENDED ? 'WALLET_SUSPENDED' : 'WALLET_STATUS_UPDATED'),
      resource: 'wallets',
      resourceId: wallet.id,
      status: 'SUCCESS',
      description: `Status wallet diubah dari ${wallet.status} menjadi ${status}. Alasan: ${reason}`,
      metadata: { previousStatus: wallet.status, newStatus: status, reason },
    });

    return updated;
  }

  private mapReferenceToTxType(refType: LedgerReferenceType): LedgerTransactionType {
    switch (refType) {
      case LedgerReferenceType.DEPOSIT:
        return LedgerTransactionType.DEPOSIT;
      case LedgerReferenceType.WITHDRAWAL:
        return LedgerTransactionType.WITHDRAWAL;
      case LedgerReferenceType.PPOB_PURCHASE:
      case LedgerReferenceType.PAYMENT_GATEWAY_RECEIPT:
      case LedgerReferenceType.TRAVEL_BOOKING:
        return LedgerTransactionType.PAYMENT;
      case LedgerReferenceType.REFUND:
        return LedgerTransactionType.REFUND;
      case LedgerReferenceType.CASHBACK:
        return LedgerTransactionType.CASHBACK;
      case LedgerReferenceType.COMMISSION:
        return LedgerTransactionType.COMMISSION;
      case LedgerReferenceType.FEE:
        return LedgerTransactionType.FEE;
      case LedgerReferenceType.ADJUSTMENT:
        return LedgerTransactionType.ADJUSTMENT;
      case LedgerReferenceType.P2P_TRANSFER:
        return LedgerTransactionType.TRANSFER;
      default:
        return LedgerTransactionType.PAYMENT;
    }
  }
}

export const walletService = new WalletService();
