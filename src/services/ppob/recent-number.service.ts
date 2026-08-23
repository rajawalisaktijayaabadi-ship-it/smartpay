import { RecentMobileNumberEntity } from '../../types/mobile';
import { OperatorDetectionEngine } from './operator-detection.engine';

/**
 * RecentNumberService
 * Tracks recently used phone numbers per customer account with RLS and usage counters.
 */
export class RecentNumberService {
  private static recents: Map<string, RecentMobileNumberEntity> = new Map();
  private static initialized = false;

  private static ensureInitialized() {
    if (this.initialized) return;
    this.initialized = true;

    // Seed some initial recent numbers for default demo users
    const seedRecents: RecentMobileNumberEntity[] = [
      {
        id: 'rec_1',
        user_id: 'usr_customer_demo',
        phone_number: '6281234567890',
        operator_id: 'op_tsel',
        last_product_id: 'prod_tsel_10gb',
        last_sku: 'TSEL-DATA-10GB-30D',
        last_product_name: 'Telkomsel Flash Unlimited 10GB',
        last_amount: 50500,
        last_used_at: new Date(Date.now() - 3600000 * 2).toISOString(),
        usage_count: 5,
      },
      {
        id: 'rec_2',
        user_id: 'usr_customer_demo',
        phone_number: '6285712345678',
        operator_id: 'op_isat',
        last_product_id: 'prod_isat_15gb',
        last_sku: 'ISAT-DATA-15GB-30D',
        last_product_name: 'Indosat Freedom Internet 15GB',
        last_amount: 49500,
        last_used_at: new Date(Date.now() - 86400000 * 2).toISOString(),
        usage_count: 2,
      },
      {
        id: 'rec_3',
        user_id: 'usr_customer_demo',
        phone_number: '6287899887766',
        operator_id: 'op_xl',
        last_product_id: 'prod_xl_pulsa_50k',
        last_sku: 'XL-PULSA-50K',
        last_product_name: 'XL Pulsa 50.000',
        last_amount: 51100,
        last_used_at: new Date(Date.now() - 86400000 * 4).toISOString(),
        usage_count: 1,
      },
    ];

    seedRecents.forEach((r) => this.recents.set(r.id, r));
  }

  /**
   * RLS: Retrieves recent numbers belonging strictly to the requesting user
   */
  public static getRecentNumbers(userId: string, limit = 10): RecentMobileNumberEntity[] {
    this.ensureInitialized();
    return Array.from(this.recents.values())
      .filter((r) => r.user_id === userId)
      .sort((a, b) => new Date(b.last_used_at).getTime() - new Date(a.last_used_at).getTime())
      .slice(0, limit);
  }

  /**
   * Records a phone number usage after successful purchase
   */
  public static recordUsage(
    userId: string,
    phoneNumber: string,
    operatorId: string,
    productInfo?: {
      productId?: string;
      sku?: string;
      productName?: string;
      amount?: number;
    }
  ): RecentMobileNumberEntity {
    this.ensureInitialized();
    const normalized = OperatorDetectionEngine.normalizeNumber(phoneNumber);

    // Find if record already exists for this user and number
    const existing = Array.from(this.recents.values()).find(
      (r) => r.user_id === userId && r.phone_number === normalized
    );

    const now = new Date().toISOString();

    if (existing) {
      existing.usage_count += 1;
      existing.last_used_at = now;
      existing.operator_id = operatorId || existing.operator_id;
      if (productInfo) {
        existing.last_product_id = productInfo.productId || existing.last_product_id;
        existing.last_sku = productInfo.sku || existing.last_sku;
        existing.last_product_name = productInfo.productName || existing.last_product_name;
        existing.last_amount = productInfo.amount || existing.last_amount;
      }
      this.recents.set(existing.id, existing);
      return existing;
    }

    const id = `rec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const entity: RecentMobileNumberEntity = {
      id,
      user_id: userId,
      phone_number: normalized,
      operator_id: operatorId,
      last_product_id: productInfo?.productId,
      last_sku: productInfo?.sku,
      last_product_name: productInfo?.productName,
      last_amount: productInfo?.amount,
      last_used_at: now,
      usage_count: 1,
    };

    this.recents.set(id, entity);
    return entity;
  }
}
