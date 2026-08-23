import { FavoritePLNAccount } from '../../types/pln';
import { PLNMeterValidationService } from './pln-validation.service';
import { auditService } from '../audit/audit.service';

/**
 * PLN Favorite Accounts Service
 * Row-Level Security (RLS) isolated management of saved customer PLN meters & IDPELs.
 */
export class PLNFavoriteService {
  private static favorites: Map<string, FavoritePLNAccount> = new Map();

  static {
    this.seedDefaultFavorites();
  }

  private static seedDefaultFavorites(): void {
    const now = new Date().toISOString();
    const defaults: FavoritePLNAccount[] = [
      {
        id: 'fav_pln_1',
        user_id: 'usr_customer_1',
        label: '🏠 Rumah Utama',
        meter_number: '14234567890',
        customer_number: '542109876543',
        account_type: 'PREPAID',
        customer_name_snapshot: 'BUDI SANTOSO',
        tariff_class: 'R1',
        power: '1300 VA',
        is_default: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: 'fav_pln_2',
        user_id: 'usr_customer_1',
        label: '🏢 Kantor & Studio',
        meter_number: '32109876543',
        customer_number: '543210987654',
        account_type: 'POSTPAID',
        customer_name_snapshot: 'SMART DIGITAL INDONESIA',
        tariff_class: 'B1',
        power: '2200 VA',
        is_default: false,
        created_at: now,
        updated_at: now,
      },
    ];

    defaults.forEach((fav) => this.favorites.set(fav.id, fav));
  }

  /**
   * Returns favorite accounts belonging to the authenticated user (RLS)
   */
  public static getFavorites(userId: string): FavoritePLNAccount[] {
    return Array.from(this.favorites.values()).filter(
      (f) => f.user_id === userId && !f.deleted_at
    );
  }

  /**
   * Adds a new favorite account
   */
  public static addFavorite(params: {
    userId: string;
    label: string;
    meterNumber?: string;
    customerNumber: string;
    accountType: 'PREPAID' | 'POSTPAID';
    customerNameSnapshot?: string;
    tariffClass?: string;
    power?: string;
    isDefault?: boolean;
    notes?: string;
  }): FavoritePLNAccount {
    const now = new Date().toISOString();
    const id = `FAV-PLN-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const cleanCust = PLNMeterValidationService.normalize(params.customerNumber);
    const cleanMeter = params.meterNumber ? PLNMeterValidationService.normalize(params.meterNumber) : undefined;

    // Check if user wants this as default -> unset other defaults
    if (params.isDefault) {
      this.unsetDefault(params.userId);
    }

    const fav: FavoritePLNAccount = {
      id,
      user_id: params.userId,
      label: params.label.trim(),
      meter_number: cleanMeter,
      customer_number: cleanCust,
      account_type: params.accountType,
      customer_name_snapshot: params.customerNameSnapshot,
      tariff_class: params.tariffClass,
      power: params.power,
      is_default: !!params.isDefault,
      notes: params.notes,
      created_at: now,
      updated_at: now,
    };

    this.favorites.set(id, fav);

    auditService.recordEvent({
      action: 'PLN_FAVORITE_CREATED',
      actorEmail: params.userId,
      ipAddress: '127.0.0.1',
      resourceType: 'PLN_FAVORITE',
      resourceId: id,
      metadata: { label: params.label, accountType: params.accountType },
    });

    return fav;
  }

  /**
   * Updates an existing favorite account (RLS verified)
   */
  public static updateFavorite(
    id: string,
    userId: string,
    updates: Partial<Omit<FavoritePLNAccount, 'id' | 'user_id' | 'created_at'>>
  ): FavoritePLNAccount {
    const fav = this.favorites.get(id);
    if (!fav || fav.user_id !== userId || fav.deleted_at) {
      throw new Error('Akun PLN tersimpan tidak ditemukan atau Anda tidak memiliki akses.');
    }

    if (updates.is_default) {
      this.unsetDefault(userId);
    }

    const updated: FavoritePLNAccount = {
      ...fav,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    this.favorites.set(id, updated);
    return updated;
  }

  /**
   * Deletes a favorite account (soft delete)
   */
  public static deleteFavorite(id: string, userId: string): boolean {
    const fav = this.favorites.get(id);
    if (!fav || fav.user_id !== userId || fav.deleted_at) {
      return false;
    }

    fav.deleted_at = new Date().toISOString();
    this.favorites.set(id, fav);
    return true;
  }

  private static unsetDefault(userId: string): void {
    Array.from(this.favorites.values())
      .filter((f) => f.user_id === userId)
      .forEach((f) => {
        f.is_default = false;
        this.favorites.set(f.id, f);
      });
  }
}
