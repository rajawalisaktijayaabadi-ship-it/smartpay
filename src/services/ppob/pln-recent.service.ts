import { RecentPLNAccount } from '../../types/pln';
import { PLNMeterValidationService } from './pln-validation.service';

/**
 * PLN Recent Accounts Service
 * Tracks recent meter and customer numbers per user with usage counters.
 */
export class PLNRecentService {
  private static recents: Map<string, RecentPLNAccount> = new Map();

  static {
    this.seedDefaultRecents();
  }

  private static seedDefaultRecents(): void {
    const now = new Date().toISOString();
    const defaults: RecentPLNAccount[] = [
      {
        id: 'rec_usr_customer_1_14234567890',
        user_id: 'usr_customer_1',
        account_reference: '14234567890',
        account_type: 'PREPAID',
        customer_name: 'BUDI SANTOSO',
        tariff_power: 'R1 / 1300 VA',
        last_used_at: now,
        usage_count: 5,
      },
      {
        id: 'rec_usr_customer_1_542109876543',
        user_id: 'usr_customer_1',
        account_reference: '542109876543',
        account_type: 'POSTPAID',
        customer_name: 'BUDI SANTOSO',
        tariff_power: 'R1 / 1300 VA',
        last_used_at: new Date(Date.now() - 86400000).toISOString(),
        usage_count: 3,
      },
    ];

    defaults.forEach((r) => this.recents.set(r.id, r));
  }

  /**
   * Returns recent accounts for user (RLS)
   */
  public static getRecents(userId: string): RecentPLNAccount[] {
    return Array.from(this.recents.values())
      .filter((r) => r.user_id === userId)
      .sort((a, b) => new Date(b.last_used_at).getTime() - new Date(a.last_used_at).getTime())
      .slice(0, 10);
  }

  /**
   * Records or increments recent usage
   */
  public static recordUsage(params: {
    userId: string;
    accountReference: string;
    accountType: 'PREPAID' | 'POSTPAID';
    customerName: string;
    tariffPower: string;
  }): RecentPLNAccount {
    const cleanRef = PLNMeterValidationService.normalize(params.accountReference);
    const key = `rec_${params.userId}_${cleanRef}`;
    const existing = this.recents.get(key);

    const now = new Date().toISOString();
    const entity: RecentPLNAccount = {
      id: key,
      user_id: params.userId,
      account_reference: cleanRef,
      account_type: params.accountType,
      customer_name: params.customerName,
      tariff_power: params.tariffPower,
      last_used_at: now,
      usage_count: (existing?.usage_count || 0) + 1,
    };

    this.recents.set(key, entity);
    return entity;
  }
}
