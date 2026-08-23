import { cashbackRepository } from '../../repositories/cashback.repository';
import { walletService } from './wallet.service';
import { CashbackRule, CashbackTransaction, CashbackStatus, LedgerReferenceType } from '../../types/wallet';
import { ApiError } from '../../utils/errors/api-error';
import { auditLogService } from '../audit/audit-log.service';

export interface EvaluateCashbackInput {
  userId: string;
  transactionId: string;
  grossAmount: number;
  productCode?: string;
  userRole?: string;
  idempotencyKey?: string;
}

export class CashbackService {
  /**
   * Evaluates active campaign rules and credits qualifying loyalty cashback
   */
  async evaluateAndCreditCashback(input: EvaluateCashbackInput): Promise<CashbackTransaction | null> {
    const rules = await cashbackRepository.getRules();
    const activeRules = rules.filter((r) => r.isActive);

    const minorGross = Math.round(input.grossAmount);

    for (const rule of activeRules) {
      // 1. Check minimum transaction
      if (minorGross < rule.minimumTransaction) continue;

      // 2. Check product eligibility
      if (rule.eligibleProducts && rule.eligibleProducts.length > 0 && input.productCode) {
        if (!rule.eligibleProducts.includes(input.productCode)) continue;
      }

      // 3. Check role eligibility
      if (rule.eligibleUserRoles && rule.eligibleUserRoles.length > 0 && input.userRole) {
        if (!rule.eligibleUserRoles.includes(input.userRole.toUpperCase())) continue;
      }

      // 4. Calculate Cashback
      let calculatedAmount = 0;
      if (rule.percentage) {
        calculatedAmount = Math.round((minorGross * rule.percentage) / 100);
      } else if (rule.fixedAmount) {
        calculatedAmount = rule.fixedAmount;
      }

      calculatedAmount = Math.min(calculatedAmount, rule.maximumCashback);
      if (calculatedAmount <= 0) continue;

      const idemKey = input.idempotencyKey || `idem_cb_${input.transactionId}_${rule.code}`;
      const existing = await cashbackRepository.findByIdempotencyKey(idemKey);
      if (existing) return existing;

      const wallet = await walletService.getWallet(input.userId);

      // 5. Post to Wallet via Immutable Ledger
      const { ledgerId } = await walletService.credit(
        input.userId,
        calculatedAmount,
        LedgerReferenceType.CASHBACK,
        rule.code,
        `Loyalty Cashback: ${rule.name}`,
        {
          idempotencyKey: idemKey,
          metadata: { ruleId: rule.id, ruleCode: rule.code, baseTransactionId: input.transactionId },
        }
      );

      // 6. Record Cashback Transaction
      const cbTx = await cashbackRepository.create({
        userId: input.userId,
        walletId: wallet.id,
        transactionId: input.transactionId,
        ruleId: rule.id,
        ruleCode: rule.code,
        grossAmount: minorGross,
        cashbackAmount: calculatedAmount,
        status: CashbackStatus.POSTED,
        idempotencyKey: idemKey,
        postedAt: new Date().toISOString(),
      });

      await auditLogService.recordEvent({
        actorUserId: input.userId,
        action: 'WALLET_CASHBACK_POSTED',
        resource: 'cashback_transactions',
        resourceId: cbTx.id,
        status: 'SUCCESS',
        description: `Cashback Rp${calculatedAmount.toLocaleString('id-ID')} dari promo '${rule.name}' berhasil dikreditkan ke saldo.`,
      });

      return cbTx;
    }

    return null;
  }

  async getCashbackHistory(userId: string) {
    return cashbackRepository.findByUserId(userId);
  }

  async getRules(): Promise<CashbackRule[]> {
    return cashbackRepository.getRules();
  }
}

export const cashbackService = new CashbackService();
