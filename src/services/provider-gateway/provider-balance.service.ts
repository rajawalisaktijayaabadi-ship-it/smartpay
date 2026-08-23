import {
  Environment,
  ProviderBalanceEntity,
} from '../../types/provider-gateway';

const BALANCES = new Map<string, ProviderBalanceEntity>();

export class ProviderBalanceService {
  /**
   * Initializes default mock provider balances
   */
  public static initializeDefaults(): void {
    if (BALANCES.size > 0) return;

    const defaultBalances: ProviderBalanceEntity[] = [
      {
        provider_id: 'prov_iak_ppob',
        provider_code: 'IAK_PPOB',
        environment: Environment.SANDBOX,
        current_balance: 45750000,
        currency: 'IDR',
        low_balance_threshold: 10000000,
        critical_balance_threshold: 3000000,
        balance_status: 'NORMAL',
        last_updated: new Date().toISOString(),
      },
      {
        provider_id: 'prov_digiflazz_ppob',
        provider_code: 'DIGIFLAZZ_PPOB',
        environment: Environment.SANDBOX,
        current_balance: 28500000,
        currency: 'IDR',
        low_balance_threshold: 15000000,
        critical_balance_threshold: 5000000,
        balance_status: 'NORMAL',
        last_updated: new Date().toISOString(),
      },
      {
        provider_id: 'prov_vip_payment',
        provider_code: 'VIP_PAYMENT',
        environment: Environment.SANDBOX,
        current_balance: 14200000,
        currency: 'IDR',
        low_balance_threshold: 5000000,
        critical_balance_threshold: 1500000,
        balance_status: 'NORMAL',
        last_updated: new Date().toISOString(),
      },
      {
        provider_id: 'prov_tripay',
        provider_code: 'TRIPAY',
        environment: Environment.SANDBOX,
        current_balance: 89000000,
        currency: 'IDR',
        low_balance_threshold: 20000000,
        critical_balance_threshold: 5000000,
        balance_status: 'NORMAL',
        last_updated: new Date().toISOString(),
      },
    ];

    defaultBalances.forEach((b) => BALANCES.set(b.provider_id, b));
  }

  /**
   * Gets balance for a specific provider
   */
  public static getBalance(providerId: string): ProviderBalanceEntity | null {
    this.initializeDefaults();
    return BALANCES.get(providerId) || null;
  }

  /**
   * Gets all provider balances
   */
  public static getAllBalances(): ProviderBalanceEntity[] {
    this.initializeDefaults();
    return Array.from(BALANCES.values());
  }

  /**
   * Updates balance and checks low/critical alert thresholds
   */
  public static updateBalance(
    providerId: string,
    newBalance: number
  ): ProviderBalanceEntity {
    this.initializeDefaults();
    const existing = BALANCES.get(providerId);

    const thresholdLow = existing?.low_balance_threshold || 10000000;
    const thresholdCrit = existing?.critical_balance_threshold || 3000000;

    let balance_status: 'NORMAL' | 'LOW' | 'CRITICAL' = 'NORMAL';
    if (newBalance <= thresholdCrit) {
      balance_status = 'CRITICAL';
    } else if (newBalance <= thresholdLow) {
      balance_status = 'LOW';
    }

    const updated: ProviderBalanceEntity = {
      provider_id: providerId,
      provider_code: existing?.provider_code || providerId,
      environment: existing?.environment || Environment.SANDBOX,
      current_balance: newBalance,
      currency: 'IDR',
      low_balance_threshold: thresholdLow,
      critical_balance_threshold: thresholdCrit,
      balance_status,
      last_updated: new Date().toISOString(),
    };

    BALANCES.set(providerId, updated);
    return updated;
  }

  /**
   * Deducts balance for simulated PPOB/Payment settlement
   */
  public static deductBalance(providerId: string, amount: number): ProviderBalanceEntity {
    const curr = this.getBalance(providerId);
    if (!curr) {
      return this.updateBalance(providerId, 50000000 - amount);
    }
    const newBal = Math.max(0, curr.current_balance - amount);
    return this.updateBalance(providerId, newBal);
  }
}
