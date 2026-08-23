import {
  EnrichedMobileProduct,
  MobileCatalogService,
} from './mobile-catalog.service';
import {
  MobileDataAdvisor,
  RecentMobileNumberEntity,
} from '../../types/mobile';
import { RecentNumberService } from './recent-number.service';

/**
 * MobileProductRecommendationService
 * Rule-based recommendation engine with Smart AI Advisor foundation.
 */
export class MobileProductRecommendationService {
  /**
   * Generates tailored product recommendations for a customer and target phone number
   */
  public static getRecommendations(params: {
    userId: string;
    operatorCode?: string;
    phoneNumber?: string;
    limit?: number;
  }): EnrichedMobileProduct[] {
    const limit = params.limit || 4;
    const allProducts = MobileCatalogService.getProducts({
      operatorCode: params.operatorCode,
    });

    // 1. If user has recent transactions with this operator, find favorite categories
    const recents = RecentNumberService.getRecentNumbers(params.userId);
    const recentSkus = new Set(recents.map((r) => r.last_sku).filter(Boolean));

    // Score and rank
    const ranked = allProducts.map((p) => {
      let score = p.mobile_metadata?.popular_score || 50;

      // Boost if recommended by product team
      if (p.mobile_metadata?.is_recommended) score += 30;

      // Boost if in promo
      if (p.mobile_metadata?.is_promo) score += 20;

      // Boost if user previously purchased similar package
      if (recentSkus.has(p.sku)) score += 40;

      return { product: p, score };
    });

    ranked.sort((a, b) => b.score - a.score);
    return ranked.slice(0, limit).map((r) => r.product);
  }
}

/**
 * Default implementation of MobileDataAdvisor for Smart AI integration
 */
export const defaultMobileDataAdvisor: MobileDataAdvisor = {
  async recommendPackages(params: {
    userId: string;
    operatorCode: string;
    pastPurchases?: RecentMobileNumberEntity[];
  }) {
    const recommended = MobileProductRecommendationService.getRecommendations({
      userId: params.userId,
      operatorCode: params.operatorCode,
      limit: 1,
    });

    const topProduct = recommended[0];

    if (topProduct) {
      return {
        headline: `Rekomendasi Paket Terbaik untuk ${topProduct.brand}`,
        suggestedSku: topProduct.sku,
        reasoning: `Berdasarkan riwayat pemakaian dan tren pelanggan serupa, paket ${topProduct.name} memberikan efisiensi kuota tertinggi dengan harga hemat.`,
        savingsNote: topProduct.mobile_metadata?.is_promo
          ? 'Sedang promo cashback & potongan harga ekstra!'
          : 'Masa aktif optimal untuk kebutuhan bulanan.',
      };
    }

    return {
      headline: 'Paket Data Populer Terlaris',
      suggestedSku: 'TSEL-DATA-10GB-30D',
      reasoning: 'Paket paling banyak digunakan dengan jangkauan 4G/5G terlengkap.',
      savingsNote: 'Hemat biaya dengan kuota 24 jam.',
    };
  },
};
