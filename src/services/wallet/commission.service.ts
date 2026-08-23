import { commissionRepository } from '../../repositories/commission.repository';
import { walletService } from './wallet.service';
import { CommissionRule, CommissionTransaction, CommissionStatus, LedgerReferenceType } from '../../types/wallet';
import { ApiError } from '../../utils/errors/api-error';
import { auditLogService } from '../audit/audit-log.service';

export interface CalculateCommissionInput {
  userId: string;
  userRole: 'RESELLER' | 'AGENT' | 'MERCHANT' | 'PARTNER';
  transactionId: string;
  baseAmount: number;
  monthlyCumulativeVolume?: number;
  idempotencyKey?: string;
}

export class CommissionService {
  /**
   * Evaluates role-based and tier-based commission calculations
   */
  async calculateAndCreditCommission(input: CalculateCommissionInput): Promise<CommissionTransaction | null> {
    const rule = await commissionRepository.getRuleByRole(input.userRole);
    if (!rule || !rule.isActive) return null;

    const minorBase = Math.round(input.baseAmount);
    let commissionAmount = 0;
    let tierApplied = 1;

    if (rule.calculationType === 'FIXED') {
      commissionAmount = rule.fixedAmount || 1000;
    } else if (rule.calculationType === 'PERCENTAGE') {
      commissionAmount = Math.round((minorBase * (rule.basePercentage || 1)) / 100);
    } else if (rule.calculationType === 'TIERED' && rule.tiers) {
      const volume = input.monthlyCumulativeVolume || minorBase;
      const matchedTier = rule.tiers.find((t) => volume >= t.minVolume && volume < t.maxVolume) || rule.tiers[0];
      tierApplied = matchedTier.tier;
      commissionAmount = Math.round((minorBase * matchedTier.ratePercentage) / 100);
    }

    if (commissionAmount <= 0) return null;

    const idemKey = input.idempotencyKey || `idem_com_${input.transactionId}_${input.userId}`;
    const existing = await commissionRepository.findByIdempotencyKey(idemKey);
    if (existing) return existing;

    const wallet = await walletService.getWallet(input.userId);

    // 1. Post to Wallet via Immutable Ledger
    const { ledgerId } = await walletService.credit(
      input.userId,
      commissionAmount,
      LedgerReferenceType.COMMISSION,
      rule.code,
      `Payout Komisi ${input.userRole} (Tier ${tierApplied}): Rp${commissionAmount.toLocaleString('id-ID')}`,
      {
        idempotencyKey: idemKey,
        metadata: { ruleCode: rule.code, baseTransactionId: input.transactionId, tierApplied },
      }
    );

    // 2. Record Commission Transaction
    const comTx = await commissionRepository.create({
      userId: input.userId,
      walletId: wallet.id,
      transactionId: input.transactionId,
      ruleId: rule.id,
      ruleCode: rule.code,
      baseAmount: minorBase,
      commissionAmount,
      tierApplied,
      status: CommissionStatus.POSTED,
      idempotencyKey: idemKey,
      postedAt: new Date().toISOString(),
    });

    await auditLogService.recordEvent({
      actorUserId: input.userId,
      action: 'WALLET_COMMISSION_POSTED',
      resource: 'commission_transactions',
      resourceId: comTx.id,
      status: 'SUCCESS',
      description: `Komisi ${input.userRole} Tier ${tierApplied} Rp${commissionAmount.toLocaleString('id-ID')} berhasil dicairkan ke saldo.`,
    });

    return comTx;
  }

  async getCommissionHistory(userId: string) {
    return commissionRepository.findByUserId(userId);
  }

  async getRules(): Promise<CommissionRule[]> {
    return commissionRepository.getRules();
  }
}

export const commissionService = new CommissionService();
