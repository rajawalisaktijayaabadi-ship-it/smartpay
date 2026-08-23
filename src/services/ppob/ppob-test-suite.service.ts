import { PPOBCategoryService } from './category.service';
import { PPOBProductService } from './product.service';
import { ProviderProductMappingService } from './provider-product-mapping.service';
import { PPOBMarkupService } from './markup.service';
import { PPOBCommissionService } from './commission.service';
import { PPOBPricingEngine } from './pricing.engine';
import { PPOBAvailabilityService } from './availability.service';
import { PPOBInquiryEngine } from './inquiry.engine';
import { PPOBPurchaseEngine } from './purchase.engine';
import { PPOBReceiptService } from './receipt.service';
import {
  PPOBAvailabilityStatus,
  PPOBCategoryStatus,
  PPOBProductStatus,
  PPOBProductType,
  ProviderProductStatus,
} from '../../types/ppob';
import { Environment } from '../../types/provider-gateway';
import { UserRole } from '../../constants/roles';

export interface PPOBTestResult {
  scenarioId: string;
  name: string;
  category: 'CATEGORY' | 'PRODUCT_SKU' | 'PRICING_MARKUP' | 'AVAILABILITY' | 'INQUIRY' | 'PURCHASE_ATOMIC' | 'IDEMPOTENCY' | 'RECEIPT';
  passed: boolean;
  durationMs: number;
  expected: string;
  actual: string;
  details?: string;
}

export class PPOBTestSuiteService {
  public static async runAllTests(): Promise<{
    results: PPOBTestResult[];
    totalTests: number;
    passedTests: number;
    failedTests: number;
    durationMs: number;
  }> {
    const startTime = Date.now();
    const results: PPOBTestResult[] = [];

    // Test 1: Category Engine & Dynamic Configuration
    results.push(await this.testCategoryCreation());

    // Test 2: Product & SKU Engine Uniqueness
    results.push(await this.testProductAndSkuEngine());

    // Test 3: Provider Mapping & Historical Price Immutability
    results.push(await this.testProviderProductMappingAndPrices());

    // Test 4: Pricing Engine Financial Math Verification (Prompt #84)
    results.push(await this.testPricingMathConsistency());

    // Test 5: Markup Deterministic Precedence
    results.push(await this.testMarkupPrecedence());

    // Test 6: Commission Resolution Engine
    results.push(await this.testCommissionResolution());

    // Test 7: Multi-Provider Availability Dynamic Failover
    results.push(await this.testMultiProviderAvailability());

    // Test 8: Universal Inquiry Engine
    results.push(await this.testInquiryEngine());

    // Test 9: Inquiry Expiration Protection
    results.push(await this.testInquiryExpiration());

    // Test 10: Idempotency Protection (Prompt #85)
    results.push(await this.testIdempotencyProtection());

    // Test 11: Price Change Protection (Prompt #74)
    results.push(await this.testPriceChangeProtection());

    // Test 12: Digital Receipt Issuance & Verification (Prompt #87)
    results.push(await this.testReceiptGeneration());

    const totalDuration = Date.now() - startTime;
    const passed = results.filter((r) => r.passed).length;

    return {
      results,
      totalTests: results.length,
      passedTests: passed,
      failedTests: results.length - passed,
      durationMs: totalDuration,
    };
  }

  private static async testCategoryCreation(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      const code = `TEST_CAT_${Date.now().toString(36).toUpperCase()}`;
      const newCat = PPOBCategoryService.createCategory({
        code,
        name: 'Test Category Service',
        description: 'Automated test dynamic category',
        icon: 'Sparkles',
        status: PPOBCategoryStatus.ACTIVE,
        sort_order: 99,
        is_customer_visible: true,
        parent_id: null,
      });

      const fetched = PPOBCategoryService.getCategoryById(newCat.id);
      const isOk = fetched !== null && fetched.code === code;

      return {
        scenarioId: 'PPOB_TEST_01_CATEGORY',
        name: 'Dynamic Category Creation & Hierarchy',
        category: 'CATEGORY',
        passed: isOk,
        durationMs: Date.now() - start,
        expected: `Category created with code ${code}`,
        actual: `Category resolved successfully: ID=${fetched?.id}`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_01_CATEGORY',
        name: 'Dynamic Category Creation & Hierarchy',
        category: 'CATEGORY',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'Category successfully registered',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testProductAndSkuEngine(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      const sku = `TEST_SKU_${Date.now().toString(36).toUpperCase()}`;
      const prod = PPOBProductService.createProduct({
        category_id: 'cat_pulsa',
        product_code: `CODE_${sku}`,
        sku,
        name: 'Test Pulsa SKU 10K',
        brand: 'TestBrand',
        operator: 'TEST_OP',
        product_type: PPOBProductType.PREPAID,
        denomination: 10000,
        unit: 'IDR',
        status: PPOBProductStatus.ACTIVE,
        customer_visible: true,
        merchant_visible: true,
        reseller_visible: true,
        sort_order: 100,
        input_schema: {
          fields: [{ name: 'phone_number', label: 'No HP', type: 'tel', required: true }],
        },
      });

      // Verify duplicate SKU rejection
      let duplicateCaught = false;
      try {
        PPOBProductService.createProduct({
          category_id: 'cat_pulsa',
          product_code: `CODE_DUP_${sku}`,
          sku,
          name: 'Duplicate SKU Product',
          brand: 'TestBrand',
          product_type: PPOBProductType.PREPAID,
          denomination: 10000,
          status: PPOBProductStatus.ACTIVE,
          customer_visible: true,
          merchant_visible: true,
          reseller_visible: true,
          sort_order: 101,
          input_schema: { fields: [] },
        });
      } catch {
        duplicateCaught = true;
      }

      const passed = prod.sku === sku && duplicateCaught;

      return {
        scenarioId: 'PPOB_TEST_02_SKU',
        name: 'Product & Unique SKU Engine',
        category: 'PRODUCT_SKU',
        passed,
        durationMs: Date.now() - start,
        expected: 'Product created with unique SKU and duplicate SKU rejected',
        actual: `SKU '${sku}' registered; Duplicate rejection: ${duplicateCaught}`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_02_SKU',
        name: 'Product & Unique SKU Engine',
        category: 'PRODUCT_SKU',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'SKU unique validation',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testProviderProductMappingAndPrices(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      const mapping = ProviderProductMappingService.mapProduct(
        {
          provider_id: 'prov_digiflazz',
          product_id: 'prod_tsel_10k',
          provider_product_code: 'df_test_tsel10k',
          provider_sku: `DF_TEST_${Date.now()}`,
          provider_name: 'Digiflazz Test Vendor',
          status: ProviderProductStatus.ACTIVE,
          availability_status: PPOBAvailabilityStatus.AVAILABLE,
          priority: 1,
        },
        { buyPrice: 9800 }
      );

      // Update Price (Historical price check)
      ProviderProductMappingService.updateProviderPrice(mapping.id, 9850, Environment.SANDBOX);
      const activePrice = ProviderProductMappingService.getEffectiveProviderPrice(
        mapping.id,
        Environment.SANDBOX
      );
      const history = ProviderProductMappingService.getPriceHistory(mapping.id);

      const passed = activePrice?.buy_price === 9850 && history.length >= 2;

      return {
        scenarioId: 'PPOB_TEST_03_MAPPING_PRICES',
        name: 'Provider Product Mapping & Price History',
        category: 'PRICING_MARKUP',
        passed,
        durationMs: Date.now() - start,
        expected: 'Active price updated to 9.850 with at least 2 immutable history snapshots',
        actual: `Active price: ${activePrice?.buy_price}; History entries: ${history.length}`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_03_MAPPING_PRICES',
        name: 'Provider Product Mapping & Price History',
        category: 'PRICING_MARKUP',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'Price history recorded',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testPricingMathConsistency(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      // Test calculation from Prompt #84:
      // Provider Price = 9.800, Markup = 1.000, Fee = 500, Discount = 300 => Selling Price = 11.000
      const prod = PPOBProductService.getProductById('prod_tsel_10k')!;
      const breakdown = PPOBPricingEngine.calculatePrice({
        product: prod,
        providerPrice: 9800,
        customMarkup: 1000,
        customFee: 500,
        discount: 300,
      });

      const isSellingPriceCorrect = breakdown.sellingPrice === 11000;
      const isNetRevenueCorrect = breakdown.netRevenue === 11000 - 9800 - breakdown.commission;

      return {
        scenarioId: 'PPOB_TEST_04_PRICING_MATH',
        name: 'Pricing Engine Mathematical Consistency (Prompt #84)',
        category: 'PRICING_MARKUP',
        passed: isSellingPriceCorrect && isNetRevenueCorrect,
        durationMs: Date.now() - start,
        expected: 'Selling Price = 11.000 (9.800 + 1.000 + 500 - 300)',
        actual: `Selling Price = ${breakdown.sellingPrice}; Net Revenue = ${breakdown.netRevenue}`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_04_PRICING_MATH',
        name: 'Pricing Engine Mathematical Consistency',
        category: 'PRICING_MARKUP',
        passed: false,
        durationMs: Date.now() - start,
        expected: '11000',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testMarkupPrecedence(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      // Product-specific should override global/category
      const res = PPOBMarkupService.resolveMarkup({
        productId: 'prod_tsel_10k',
        categoryId: 'cat_pulsa',
        basePrice: 10000,
      });

      const passed = res.appliedRule?.product_id === 'prod_tsel_10k';

      return {
        scenarioId: 'PPOB_TEST_05_MARKUP_PRECEDENCE',
        name: 'Markup Deterministic Precedence (Product > Category > Global)',
        category: 'PRICING_MARKUP',
        passed,
        durationMs: Date.now() - start,
        expected: 'Resolved to Product Scope markup (mrk_prod_tsel10k)',
        actual: `Resolved rule: ${res.appliedRule?.id} (Scope: ${res.appliedRule?.scope}, Value: ${res.markupAmount})`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_05_MARKUP_PRECEDENCE',
        name: 'Markup Deterministic Precedence',
        category: 'PRICING_MARKUP',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'Product scope resolution',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testCommissionResolution(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      const res = PPOBCommissionService.resolveCommission({
        productId: 'prod_tsel_10k',
        role: UserRole.RESELLER,
        resellerId: 'usr_reseller_01',
        sellingPrice: 11500,
      });

      const passed = res.commissionAmount > 0 && res.appliedRule !== null;

      return {
        scenarioId: 'PPOB_TEST_06_COMMISSION',
        name: 'Reseller Commission Resolution Engine',
        category: 'PRICING_MARKUP',
        passed,
        durationMs: Date.now() - start,
        expected: 'Commission amount > 0 calculated for Reseller role',
        actual: `Commission: Rp ${res.commissionAmount} (Rule: ${res.appliedRule?.id})`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_06_COMMISSION',
        name: 'Reseller Commission Resolution Engine',
        category: 'PRICING_MARKUP',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'Commission resolution',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testMultiProviderAvailability(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      const prod = PPOBProductService.getProductById('prod_tsel_10k')!;
      
      // Simulate Provider A down, Provider B up
      PPOBAvailabilityService.setMappingAvailability(
        'map_tsel10k_digi',
        PPOBAvailabilityStatus.UNAVAILABLE
      );
      PPOBAvailabilityService.setMappingAvailability(
        'map_tsel10k_iak',
        PPOBAvailabilityStatus.AVAILABLE
      );

      const availability = PPOBAvailabilityService.checkProductAvailability(
        prod,
        Environment.SANDBOX,
        true
      );

      // Reset
      PPOBAvailabilityService.setMappingAvailability(
        'map_tsel10k_digi',
        PPOBAvailabilityStatus.AVAILABLE
      );

      const passed = availability.isAvailable && availability.availableProviderCount >= 1;

      return {
        scenarioId: 'PPOB_TEST_07_AVAILABILITY_FAILOVER',
        name: 'Multi-Provider Product Availability Failover (Prompt #70)',
        category: 'AVAILABILITY',
        passed,
        durationMs: Date.now() - start,
        expected: 'Product remains AVAILABLE when at least one mapped provider is healthy',
        actual: `Status: ${availability.status}; Available Providers: ${availability.availableProviderCount}/${availability.totalMappedProviders}`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_07_AVAILABILITY_FAILOVER',
        name: 'Multi-Provider Product Availability Failover',
        category: 'AVAILABILITY',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'Available status',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testInquiryEngine(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      const inq = await PPOBInquiryEngine.executeInquiry({
        productSku: 'PLN_TAGIHAN_BULANAN',
        customerNumber: '542109876543',
      });

      const passed =
        inq.success &&
        inq.billAmount > 0 &&
        inq.totalAmount > inq.billAmount &&
        inq.customerName !== undefined;

      return {
        scenarioId: 'PPOB_TEST_08_INQUIRY',
        name: 'Universal Inquiry Engine (Postpaid Bill Calculation)',
        category: 'INQUIRY',
        passed,
        durationMs: Date.now() - start,
        expected: 'Inquiry generates customer name, bill amount, and admin fee breakdown',
        actual: `Inquiry ID: ${inq.inquiryId}, Name: ${inq.customerName}, Bill: Rp ${inq.billAmount.toLocaleString('id-ID')}, Total: Rp ${inq.totalAmount.toLocaleString('id-ID')}`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_08_INQUIRY',
        name: 'Universal Inquiry Engine',
        category: 'INQUIRY',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'Successful bill inquiry',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testInquiryExpiration(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      const inq = await PPOBInquiryEngine.executeInquiry({
        productSku: 'PLSA10000_TSEL',
        customerNumber: '081234567890',
      });

      const inqRecord = PPOBInquiryEngine.getInquiry(inq.inquiryId)!;
      // Force expired timestamp
      inqRecord.expires_at = new Date(Date.now() - 10000).toISOString();

      let purchaseRejected = false;
      try {
        await PPOBPurchaseEngine.executePurchase({
          inquiryId: inq.inquiryId,
          productSku: 'PLSA10000_TSEL',
          customerNumber: '081234567890',
          userId: 'usr_cust_01',
          idempotencyKey: `IDEM_EXP_${Date.now()}`,
        });
      } catch (err: any) {
        if (err.message.includes('kedaluwarsa') || err.message.includes('Expired')) {
          purchaseRejected = true;
        }
      }

      return {
        scenarioId: 'PPOB_TEST_09_INQUIRY_EXPIRY',
        name: 'Inquiry Expiration Enforcement (Prompt #35)',
        category: 'INQUIRY',
        passed: purchaseRejected,
        durationMs: Date.now() - start,
        expected: 'Purchase rejected due to expired inquiry session',
        actual: `Purchase rejection caught: ${purchaseRejected}`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_09_INQUIRY_EXPIRY',
        name: 'Inquiry Expiration Enforcement',
        category: 'INQUIRY',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'Rejection on expiry',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testIdempotencyProtection(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      const idempotencyKey = `IDEM_TEST_${Date.now()}`;
      const req = {
        productSku: 'PLSA10000_TSEL',
        customerNumber: '081234567890',
        userId: 'usr_cust_01',
        idempotencyKey,
      };

      // Call 1
      const res1 = await PPOBPurchaseEngine.executePurchase(req);
      // Call 2 with identical key
      const res2 = await PPOBPurchaseEngine.executePurchase(req);

      const passed =
        res1.transactionId === res2.transactionId &&
        res1.receiptNumber === res2.receiptNumber;

      return {
        scenarioId: 'PPOB_TEST_10_IDEMPOTENCY',
        name: 'Idempotency Protection on Purchase (Prompt #85)',
        category: 'IDEMPOTENCY',
        passed,
        durationMs: Date.now() - start,
        expected: 'Duplicate request returns cached outcome without duplicate debit/transaction',
        actual: `Transaction ID match: ${res1.transactionId === res2.transactionId}; Receipt: ${res1.receiptNumber}`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_10_IDEMPOTENCY',
        name: 'Idempotency Protection on Purchase',
        category: 'IDEMPOTENCY',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'Idempotency cache hit',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testPriceChangeProtection(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      let priceChangeCaught = false;
      try {
        await PPOBPurchaseEngine.executePurchase({
          productSku: 'PLSA10000_TSEL',
          customerNumber: '081234567890',
          userId: 'usr_cust_01',
          idempotencyKey: `IDEM_PRC_CHG_${Date.now()}`,
          expectedPrice: 5000, // Deliberately obsolete expected price
        });
      } catch (err: any) {
        if (err.message.includes('PRICE_CHANGED')) {
          priceChangeCaught = true;
        }
      }

      return {
        scenarioId: 'PPOB_TEST_11_PRICE_CHANGE_PROTECTION',
        name: 'Price Change Protection Guard (Prompt #74)',
        category: 'PRICING_MARKUP',
        passed: priceChangeCaught,
        durationMs: Date.now() - start,
        expected: 'Transaction aborted with PRICE_CHANGED exception when pricing alters',
        actual: `Price change guard triggered: ${priceChangeCaught}`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_11_PRICE_CHANGE_PROTECTION',
        name: 'Price Change Protection Guard',
        category: 'PRICING_MARKUP',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'PRICE_CHANGED guard',
        actual: `Error: ${err.message}`,
      };
    }
  }

  private static async testReceiptGeneration(): Promise<PPOBTestResult> {
    const start = Date.now();
    try {
      const receipt = PPOBReceiptService.issueReceipt({
        transactionId: `TRX_TEST_${Date.now()}`,
        customerId: 'usr_cust_01',
        productId: 'prod_pln_token_20k',
        productName: 'PLN Token 20.000',
        sku: 'PLN_TOKEN_20000',
        customerReference: '14234567890',
        amount: 20000,
        fee: 1500,
        totalAmount: 21500,
        status: 'SUCCESS' as any,
        token: '1234-5678-9012-3456-7890',
      });

      const fetched = PPOBReceiptService.getReceiptByNumber(receipt.receipt_number);
      const passed =
        fetched !== null &&
        fetched.signed_token.startsWith('SIG_') &&
        fetched.token === '1234-5678-9012-3456-7890';

      return {
        scenarioId: 'PPOB_TEST_12_DIGITAL_RECEIPT',
        name: 'Digital Receipt Generation & Cryptographic Signature (Prompt #87)',
        category: 'RECEIPT',
        passed,
        durationMs: Date.now() - start,
        expected: 'Receipt issued with RCPT-YYYYMMDD-XXXX format and signed verification token',
        actual: `Receipt #${receipt.receipt_number}; Token: ${receipt.token}; Sig: ${receipt.signed_token.substring(0, 16)}...`,
      };
    } catch (err: any) {
      return {
        scenarioId: 'PPOB_TEST_12_DIGITAL_RECEIPT',
        name: 'Digital Receipt Generation & Verification',
        category: 'RECEIPT',
        passed: false,
        durationMs: Date.now() - start,
        expected: 'Receipt generation',
        actual: `Error: ${err.message}`,
      };
    }
  }
}
