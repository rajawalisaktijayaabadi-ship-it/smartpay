import {
  PPOBPriceBreakdown,
  PPOBPriceSnapshot,
  PPOBPricingCalculationParams,
  PPOBProductEntity,
} from '../../types/ppob';
import { Environment } from '../../types/provider-gateway';
import { ProviderProductMappingService } from './provider-product-mapping.service';
import { PPOBMarkupService } from './markup.service';
import { PPOBCommissionService } from './commission.service';

/**
 * PPOB Pricing Engine
 * Single Source of Truth for PPOB Pricing, Markup, Customer Fee, Commission, and Net Margin calculations
 */
export class PPOBPricingEngine {
  /**
   * Calculates comprehensive pricing breakdown for a product & context
   */
  public static calculatePrice(params: PPOBPricingCalculationParams): PPOBPriceBreakdown {
    const {
      product,
      customerRole,
      merchantId,
      resellerId,
      customFee = 0,
      discount = 0,
      environment = Environment.SANDBOX,
    } = params;

    // 1. Resolve Provider Base Cost
    let providerCost = params.providerPrice;
    if (providerCost === undefined || providerCost === null) {
      const bestPair = ProviderProductMappingService.getBestProviderPrice(product.id, environment);
      providerCost = bestPair ? bestPair.price.buy_price : (product.denomination || 0);
    }

    // 2. Resolve Markup
    let markup = 0;
    let appliedMarkupRuleId: string | undefined;

    if (params.customMarkup !== undefined) {
      markup = params.customMarkup;
    } else {
      const markupRes = PPOBMarkupService.resolveMarkup({
        productId: product.id,
        categoryId: product.category_id,
        role: customerRole,
        merchantId,
        basePrice: providerCost,
      });
      markup = markupRes.markupAmount;
      appliedMarkupRuleId = markupRes.appliedRule?.id;
    }

    // 3. Compute Base Selling Price
    const fee = Math.max(0, customFee);
    const disc = Math.max(0, discount);
    const sellingPrice = Math.max(0, providerCost + markup + fee - disc);

    // 4. Resolve Commission
    const commissionRes = PPOBCommissionService.resolveCommission({
      productId: product.id,
      categoryId: product.category_id,
      role: customerRole,
      resellerId,
      sellingPrice,
    });
    const commission = commissionRes.commissionAmount;
    const appliedCommissionRuleId = commissionRes.appliedRule?.id;

    // 5. Compute Net Revenue
    // Net Revenue = Selling Price - Provider Cost - Commission
    const netRevenue = sellingPrice - providerCost - commission;

    // 6. Generate Customer-facing sanitized presentation
    const customerVisible = {
      productPrice: providerCost + markup,
      adminFee: fee,
      discount: disc,
      totalAmount: sellingPrice,
    };

    return {
      providerCost,
      markup,
      fee,
      discount: disc,
      sellingPrice,
      commission,
      netRevenue,
      appliedMarkupRuleId,
      appliedCommissionRuleId,
      customerVisible,
    };
  }

  /**
   * Creates an immutable snapshot for financial consistency across transaction lifecycle
   */
  public static createPriceSnapshot(breakdown: PPOBPriceBreakdown): PPOBPriceSnapshot {
    return {
      provider_price: breakdown.providerCost,
      markup: breakdown.markup,
      fee: breakdown.fee,
      discount: breakdown.discount,
      selling_price: breakdown.sellingPrice,
      commission: breakdown.commission,
      net_revenue: breakdown.netRevenue,
      calculated_at: new Date().toISOString(),
    };
  }

  /**
   * Price Simulation Utility for Admin CMS
   */
  public static simulatePrice(
    product: PPOBProductEntity,
    mockProviderCost?: number,
    role?: any,
    merchantId?: string,
    resellerId?: string
  ): PPOBPriceBreakdown {
    return this.calculatePrice({
      product,
      providerPrice: mockProviderCost,
      customerRole: role,
      merchantId,
      resellerId,
    });
  }
}
