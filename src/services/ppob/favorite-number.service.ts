import { FavoriteMobileNumberEntity } from '../../types/mobile';
import { OperatorDetectionEngine } from './operator-detection.engine';
import { auditService } from '../audit/audit.service';

/**
 * FavoriteNumberService
 * Manages customer favorite phone numbers with strict Row-Level Security (RLS).
 */
export class FavoriteNumberService {
  private static favorites: Map<string, FavoriteMobileNumberEntity> = new Map();
  private static initialized = false;

  private static ensureInitialized() {
    if (this.initialized) return;
    this.initialized = true;

    // Seed some initial favorite numbers for default demo users
    const seedFavorites: FavoriteMobileNumberEntity[] = [
      {
        id: 'fav_1',
        user_id: 'usr_customer_demo',
        phone_number: '6281234567890',
        label: '📱 Nomor Pribadi (Utama)',
        operator_id: 'op_tsel',
        is_default: true,
        created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'fav_2',
        user_id: 'usr_customer_demo',
        phone_number: '6285712345678',
        label: '❤️ Istri Tercinta',
        operator_id: 'op_isat',
        is_default: false,
        created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'fav_3',
        user_id: 'usr_customer_demo',
        phone_number: '6287899887766',
        label: '🏢 Modem Kantor',
        operator_id: 'op_xl',
        is_default: false,
        created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];

    seedFavorites.forEach((f) => this.favorites.set(f.id, f));
  }

  /**
   * RLS: Retrieves favorite numbers belonging strictly to the requested user
   */
  public static getFavorites(userId: string): FavoriteMobileNumberEntity[] {
    this.ensureInitialized();
    return Array.from(this.favorites.values())
      .filter((f) => f.user_id === userId && !f.deleted_at)
      .sort((a, b) => (b.is_default ? 1 : 0) - (a.is_default ? 1 : 0));
  }

  /**
   * Adds a new favorite number for the user
   */
  public static addFavorite(
    userId: string,
    data: {
      phone_number: string;
      label: string;
      operator_id?: string;
      is_default?: boolean;
    }
  ): FavoriteMobileNumberEntity {
    this.ensureInitialized();
    const normalized = OperatorDetectionEngine.normalizeNumber(data.phone_number);
    const detection = OperatorDetectionEngine.detectOperator(normalized, data.operator_id);

    // If is_default, clear other defaults
    if (data.is_default) {
      this.getFavorites(userId).forEach((f) => {
        if (f.is_default) {
          this.favorites.set(f.id, { ...f, is_default: false });
        }
      });
    }

    const id = `fav_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const entity: FavoriteMobileNumberEntity = {
      id,
      user_id: userId,
      phone_number: normalized,
      label: data.label.trim(),
      operator_id: detection.operatorId || data.operator_id || 'op_tsel',
      is_default: !!data.is_default,
      created_at: now,
      updated_at: now,
    };

    this.favorites.set(id, entity);

    auditService.recordEvent({
      action: 'FAVORITE_NUMBER_ADDED',
      actorEmail: userId,
      ipAddress: '127.0.0.1',
      resourceType: 'FAVORITE_MOBILE',
      resourceId: id,
      metadata: { label: entity.label, phone_number: normalized },
    });

    return entity;
  }

  /**
   * Updates an existing favorite number, verifying ownership (RLS)
   */
  public static updateFavorite(
    userId: string,
    favoriteId: string,
    data: Partial<Pick<FavoriteMobileNumberEntity, 'label' | 'is_default' | 'phone_number' | 'operator_id'>>
  ): FavoriteMobileNumberEntity {
    this.ensureInitialized();
    const existing = this.favorites.get(favoriteId);
    if (!existing || existing.deleted_at) {
      throw new Error('Nomor favorit tidak ditemukan.');
    }

    // RLS Enforcement: User must own the favorite record
    if (existing.user_id !== userId) {
      throw new Error('Akses ditolak: Anda tidak memiliki izin untuk mengedit nomor favorit ini (RLS Violation).');
    }

    if (data.is_default) {
      this.getFavorites(userId).forEach((f) => {
        if (f.id !== favoriteId && f.is_default) {
          this.favorites.set(f.id, { ...f, is_default: false });
        }
      });
    }

    const normalized = data.phone_number
      ? OperatorDetectionEngine.normalizeNumber(data.phone_number)
      : existing.phone_number;

    const updated: FavoriteMobileNumberEntity = {
      ...existing,
      ...data,
      phone_number: normalized,
      updated_at: new Date().toISOString(),
    };

    this.favorites.set(favoriteId, updated);

    auditService.recordEvent({
      action: 'FAVORITE_NUMBER_UPDATED',
      actorEmail: userId,
      ipAddress: '127.0.0.1',
      resourceType: 'FAVORITE_MOBILE',
      resourceId: favoriteId,
      metadata: data,
    });

    return updated;
  }

  /**
   * Deletes a favorite number, verifying ownership (RLS)
   */
  public static deleteFavorite(userId: string, favoriteId: string): boolean {
    this.ensureInitialized();
    const existing = this.favorites.get(favoriteId);
    if (!existing) return false;

    // RLS Enforcement
    if (existing.user_id !== userId) {
      throw new Error('Akses ditolak: Anda tidak memiliki izin untuk menghapus nomor favorit ini (RLS Violation).');
    }

    existing.deleted_at = new Date().toISOString();
    this.favorites.set(favoriteId, existing);

    auditService.recordEvent({
      action: 'FAVORITE_NUMBER_DELETED',
      actorEmail: userId,
      ipAddress: '127.0.0.1',
      resourceType: 'FAVORITE_MOBILE',
      resourceId: favoriteId,
      metadata: { label: existing.label },
    });

    return true;
  }
}
