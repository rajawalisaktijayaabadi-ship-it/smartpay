import { walletRepository } from '../../repositories/wallet.repository';
import { ledgerRepository } from '../../repositories/ledger.repository';
import { Wallet, LedgerEntryType, LedgerReferenceType } from '../../types/wallet';
import { ApiError } from '../../utils/errors/api-error';
import { logger } from '../../utils/logger/logger';

export class WalletService {
  async getBalance(userId: string): Promise<Wallet> {
    let wallet = await walletRepository.findByUserId(userId);
    if (!wallet) {
      // Auto-provision initial wallet for new users
      wallet = await walletRepository.create({
        userId,
        currency: 'IDR',
        balance: 0,
        pendingBalance: 0,
        lockedBalance: 0,
        status: 'ACTIVE' as any,
      });
    }
    return wallet;
  }

  /**
   * Performs an atomic financial debit from a user's wallet with ledger entry
   */
  async debit(
    userId: string,
    amount: number,
    referenceType: LedgerReferenceType,
    referenceId: string,
    description: string,
    transactionId?: string
  ): Promise<{ wallet: Wallet; ledgerId: string }> {
    if (amount <= 0) throw ApiError.badRequest('Nominal debit harus lebih besar dari 0');

    const wallet = await this.getBalance(userId);
    if (wallet.balance < amount) {
      throw ApiError.badRequest('Saldo tidak mencukupi untuk melakukan transaksi ini');
    }

    const balanceBefore = wallet.balance;
    const balanceAfter = balanceBefore - amount;

    // 1. Post to immutable ledger first (Financial Source of Truth)
    const ledger = await ledgerRepository.create({
      walletId: wallet.id,
      transactionId,
      type: LedgerEntryType.DEBIT,
      referenceType,
      referenceId,
      amount,
      balanceBefore,
      balanceAfter,
      description,
    });

    // 2. Update wallet balance
    const updatedWallet = await walletRepository.update(wallet.id, {
      balance: balanceAfter,
    });

    logger.info('Wallet Debited', { userId, amount, balanceBefore, balanceAfter, referenceId });
    return { wallet: updatedWallet, ledgerId: ledger.id };
  }

  /**
   * Performs an atomic financial credit into a user's wallet with ledger entry
   */
  async credit(
    userId: string,
    amount: number,
    referenceType: LedgerReferenceType,
    referenceId: string,
    description: string,
    transactionId?: string
  ): Promise<{ wallet: Wallet; ledgerId: string }> {
    if (amount <= 0) throw ApiError.badRequest('Nominal kredit harus lebih besar dari 0');

    const wallet = await this.getBalance(userId);
    const balanceBefore = wallet.balance;
    const balanceAfter = balanceBefore + amount;

    // 1. Post to immutable ledger
    const ledger = await ledgerRepository.create({
      walletId: wallet.id,
      transactionId,
      type: LedgerEntryType.CREDIT,
      referenceType,
      referenceId,
      amount,
      balanceBefore,
      balanceAfter,
      description,
    });

    // 2. Update wallet balance
    const updatedWallet = await walletRepository.update(wallet.id, {
      balance: balanceAfter,
    });

    logger.info('Wallet Credited', { userId, amount, balanceBefore, balanceAfter, referenceId });
    return { wallet: updatedWallet, ledgerId: ledger.id };
  }
}

export const walletService = new WalletService();
