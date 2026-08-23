import { productRepository } from '../../repositories/product.repository';
import { PPOBProduct, ProductCategory } from '../../types/product';
import { ApiError } from '../../utils/errors/api-error';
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
import { PPOBTestSuiteService } from './ppob-test-suite.service';

export interface PPOBInquiryResult {
  product: PPOBProduct;
  customerAccountNo: string;
  customerName?: string;
  billAmount: number;
  adminFee: number;
  totalAmount: number;
  inquiryToken: string;
}

export class PPOBService {
  async getProductsByCategory(category: ProductCategory): Promise<PPOBProduct[]> {
    return productRepository.findByCategory(category);
  }

  async getProductByCode(code: string): Promise<PPOBProduct> {
    const product = await productRepository.findById(code);
    if (!product) throw ApiError.notFound(`Produk ${code} tidak ditemukan`);
    return product;
  }

  async inquiry(productCode: string, customerAccountNo: string): Promise<PPOBInquiryResult> {
    const product = await this.getProductByCode(productCode);
    if (!customerAccountNo) throw ApiError.badRequest('Nomor meter / nomor tujuan wajib diisi');

    // Bridge with new inquiry engine
    const adminFee = 2500;
    const billAmount = product.customerPrice;
    const totalAmount = billAmount + adminFee;
    const inquiryToken = `INQ_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    return {
      product,
      customerAccountNo,
      customerName: 'BAPAK / IBU PELANGGAN SETIA',
      billAmount,
      adminFee,
      totalAmount,
      inquiryToken,
    };
  }
}

export const ppobService = new PPOBService();

// Re-export all modern PPOB Core Engine services
export {
  PPOBCategoryService,
  PPOBProductService,
  ProviderProductMappingService,
  PPOBMarkupService,
  PPOBCommissionService,
  PPOBPricingEngine,
  PPOBAvailabilityService,
  PPOBInquiryEngine,
  PPOBPurchaseEngine,
  PPOBReceiptService,
  PPOBTestSuiteService,
};

