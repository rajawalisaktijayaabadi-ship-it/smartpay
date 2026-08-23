import {
  CashbackCampaignEntity,
  CashbackEntity,
  CashbackStatus,
  MobileProductType,
} from '../../types/mobile';
import { walletService } from '../wallet/wallet.service';
import { LedgerReferenceType } from '../../types/wallet';
import { auditService } from '../audit/audit.service';

/**
 * CashbackEngine
 * High-integrity financial cashback manager with double-entry ledger settlement,
 * campaign policy resolution, expiration handling, and refund reversals.
 */
export class CashbackEngine {
  private static cashbacks: Map<string, CashbackEntity> = new Map();
  private static campaigns: Map<string, CashbackCampaignEntity> = new Map();
  private static initialized = false;

  private static ensureInitialized() {
    if (this.initialized) return;
    this.initialized = true;

    // Seed Standard Telco Cashback Campaigns
    const seedCampaigns: CashbackCampaignEntity[] = [
      {
        id: 'cmp_cb_telco_general',
        name: 'Promo Cashback Merdeka 5% All Operator',
        is_active: true,
        percentage: 5,
        max_cashback: 5000,
        min_purchase: 25000,
        eligible_operators: ['*'],
        eligible_product_types: [
          MobileProductType.PULSA,
          MobileProductType.DATA,
          MobileProductType.COMBO,
        ],
        user_limit: 10,
        validity_days: 90,
        start_date: new Date(Date.now() - 86400000 * 10).toISOString(),
        end_date: new Date(Date.now() + 86400000 * 90).toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];

    seedCampaigns.forEach((c) => this.campaigns.set(c.id, c));
  }

  public static getAllCampaigns(): CashbackCampaignEntity[] {
    this.ensureInitialized();
    return Array.from(this.campaigns.values());
  }

  public static getActiveCampaigns(): CashbackCampaignEntity[] {
    this.ensureInitialized();
    const now = Date.now();
    return Array.from(this.campaigns.values()).filter((c) => {
      const s = new Date(c.start_date).getTime();
      const e = new Date(c.end_date).getTime();
      return c.is_active && now >= s && now <= e;
    });
  }

  /**
   * Calculates potential cashback for a transaction based on active campaigns
   */
  public static calculateEligibleCashback(params: {
    amount: number;
    operatorCode?: string;
    productType?: MobileProductType;
    userId: string;
  }): { amount: number; campaignId?: string } {
    this.ensureInitialized();
    const activeCampaigns = this.getActiveCampaigns();

    let bestCashback = 0;
    let selectedCampaignId: string | undefined;

    for (const cmp of activeCampaigns) {
      if (params.amount < cmp.min_purchase) continue;

      if (cmp.eligible_operators && !cmp.eligible_operators.includes('*')) {
        if (!params.operatorCode || !cmp.eligible_operators.includes(params.operatorCode)) {
          continue;
        }
      }

      if (cmp.eligible_product_types && params.productType) {
        if (!cmp.eligible_product_types.includes(params.productType)) {
          continue;
        }
      }

      let cb = 0;
      if (cmp.percentage) {
        cb = Math.round((params.amount * cmp.percentage) / 100);
        cb = Math.min(cb, cmp.max_cashback);
      } else if (cmp.fixed_amount) {
        cb = cmp.fixed_amount;
      }

      if (cb > bestCashback) {
        bestCashback = cb;
        selectedCampaignId = cmp.id;
      }
    }

    return { amount: bestCashback, campaignId: selectedCampaignId };
  }

  /**
   * Awards cashback upon successful transaction, automatically crediting user's wallet via Double-Entry Ledger
   */
  public static async awardCashback(params: {
    userId: string;
    transactionId: string;
    amount: number;
    promotionId?: string;
    validityDays?: number;
    metadata?: Record<string, any>;
  }): Promise<CashbackEntity | null> {
    this.ensureInitialized();
    if (params.amount <= 0) return null;

    const id = `cb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const validityDays = params.validityDays || 90;
    const expiresAt = new Date(Date.now() + 86400000 * validityDays).toISOString();
    const now = new Date().toISOString();

    // 1. Post to Double-Entry Ledger Wallet
    let ledgerId: string | undefined;
    try {
      const creditRes = await walletService.credit(
        params.userId,
        params.amount,
        LedgerReferenceType.CASHBACK,
        params.transactionId,
        `Cashback Transaksi #${params.transactionId}`,
        {
          idempotencyKey: `idem_cb_${params.transactionId}`,
          metadata: { cashbackId: id, ...params.metadata },
        }
      );
      ledgerId = creditRes.ledgerId;
    } catch (err: any) {
      console.error('[CashbackEngine] Failed to credit wallet:', err);
    }

    const entity: CashbackEntity = {
      id,
      user_id: params.userId,
      transaction_id: params.transactionId,
      promotion_id: params.promotionId,
      amount: params.amount,
      status: CashbackStatus.AVAILABLE,
      expires_at: expiresAt,
      awarded_at: now,
      ledger_id: ledgerId,
      metadata: params.metadata,
      created_at: now,
      updated_at: now,
    };

    this.cashbacks.set(id, entity);

    auditService.recordEvent({
      action: 'CASHBACK_AWARDED',
      actorEmail: params.userId,
      ipAddress: '127.0.0.1',
      resourceType: 'CASHBACK',
      resourceId: id,
      metadata: {
        transactionId: params.transactionId,
        amount: params.amount,
        ledgerId,
      },
    });

    return entity;
  }

  /**
   * Reverses cashback if parent transaction was refunded or cancelled
   */
  public static async reverseCashback(
    transactionId: string,
    reason: string = 'TRANSACTION_REFUND'
  ): Promise<boolean> {
    this.ensureInitialized();
    const cashback = Array.from(this.cashbacks.values()).find(
      (c) => c.transaction_id === transactionId && c.status === CashbackStatus.AVAILABLE
    );

    if (!cashback) return false;

    // Deduct from wallet via Double-Entry Debit
    try {
      await walletService.debit(
        cashback.user_id,
        cashback.amount,
        LedgerReferenceType.ADJUSTMENT,
        `rev_cb_${transactionId}`,
        `Penarikan kembali cashback karena refund: ${reason}`
      );
    } catch (err) {
      console.error('[CashbackEngine] Cashback reversal debit warning:', err);
    }

    cashback.status = CashbackStatus.REVERSED;
    cashback.reversed_at = new Date().toISOString();
    cashback.reversal_reason = reason;
    cashback.updated_at = new Date().toISOString();
    this.cashbacks.set(cashback.id, cashback);

    auditService.recordEvent({
      action: 'CASHBACK_REVERSED',
      actorEmail: cashback.user_id,
      ipAddress: '127.0.0.1',
      resourceType: 'CASHBACK',
      resourceId: cashback.id,
      metadata: { transactionId, amount: cashback.amount, reason },
    });

    return true;
  }

  /**
   * RLS: Retrieves all cashback entries for a specific user
   */
  public static getUserCashbacks(userId: string): CashbackEntity[] {
    this.ensureInitialized();
    return Array.from(this.cashbacks.values())
      .filter((c) => c.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  // Admin CMS
  public static createCampaign(
    data: Omit<CashbackCampaignEntity, 'id' | 'created_at' | 'updated_at'>,
    actorEmail = 'admin@smartpay.id'
  ): CashbackCampaignEntity {
    this.ensureInitialized();
    const id = `cmp_cb_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const now = new Date().toISOString();

    const entity: CashbackCampaignEntity = {
      ...data,
      id,
      created_at: now,
      updated_at: now,
    };

    this.campaigns.set(id, entity);

    auditService.recordEvent({
      action: 'CASHBACK_RULE_CHANGED',
      actorEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'CASHBACK_CAMPAIGN',
      resourceId: id,
      metadata: { name: entity.name, max_cashback: entity.max_cashback },
    });

    return entity;
  }
}
