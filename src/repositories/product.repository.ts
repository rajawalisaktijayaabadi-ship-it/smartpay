import { BaseRepository } from './base.repository';
import { PPOBProduct, ProductCategory } from '../types/product';
import { PaginationParams, PaginationMeta } from '../types/common';

export class ProductRepository implements BaseRepository<PPOBProduct> {
  private mockProducts: PPOBProduct[] = [
    {
      id: 'prod_01',
      category: ProductCategory.PLN_TOKEN,
      code: 'PLN20',
      name: 'PLN Token Rp 20.000',
      brand: 'PLN',
      providerBasePrice: 20050,
      customerPrice: 21500,
      resellerPrice: 20400,
      agentPrice: 20300,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prod_02',
      category: ProductCategory.PLN_TOKEN,
      code: 'PLN50',
      name: 'PLN Token Rp 50.000',
      brand: 'PLN',
      providerBasePrice: 50050,
      customerPrice: 51500,
      resellerPrice: 50400,
      agentPrice: 50300,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prod_03',
      category: ProductCategory.PULSA,
      code: 'TSEL10',
      name: 'Telkomsel Reguler 10.000',
      brand: 'TELKOMSEL',
      providerBasePrice: 10200,
      customerPrice: 11500,
      resellerPrice: 10450,
      agentPrice: 10350,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prod_04',
      category: ProductCategory.PAKET_DATA,
      code: 'ISAT_UNLI_10GB',
      name: 'Indosat Freedom Internet 10GB 30 Hari',
      brand: 'INDOSAT',
      providerBasePrice: 38500,
      customerPrice: 42000,
      resellerPrice: 39500,
      agentPrice: 39200,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'prod_05',
      category: ProductCategory.E_MONEY,
      code: 'GOPAY_50',
      name: 'GoPay Saldo 50.000',
      brand: 'GOPAY',
      providerBasePrice: 50300,
      customerPrice: 52000,
      resellerPrice: 50800,
      agentPrice: 50600,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  async findById(id: string): Promise<PPOBProduct | null> {
    return this.mockProducts.find((p) => p.id === id || p.code === id) || null;
  }

  async findByCategory(category: ProductCategory): Promise<PPOBProduct[]> {
    return this.mockProducts.filter((p) => p.category === category && p.status === 'ACTIVE');
  }

  async findMany(params?: PaginationParams & { category?: ProductCategory }): Promise<{ data: PPOBProduct[]; meta: PaginationMeta }> {
    let list = [...this.mockProducts];
    if (params?.category) {
      list = list.filter((p) => p.category === params.category);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q));
    }

    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = list.length;

    return {
      data: list.slice((page - 1) * limit, page * limit),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    };
  }

  async create(entity: Omit<PPOBProduct, 'id' | 'createdAt' | 'updatedAt'>): Promise<PPOBProduct> {
    const newProduct: PPOBProduct = {
      ...entity,
      id: `prod_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockProducts.push(newProduct);
    return newProduct;
  }

  async update(id: string, updates: Partial<PPOBProduct>): Promise<PPOBProduct> {
    const index = this.mockProducts.findIndex((p) => p.id === id);
    if (index === -1) throw new Error('Product not found');
    this.mockProducts[index] = {
      ...this.mockProducts[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.mockProducts[index];
  }

  async delete(id: string): Promise<boolean> {
    const len = this.mockProducts.length;
    this.mockProducts = this.mockProducts.filter((p) => p.id !== id);
    return this.mockProducts.length < len;
  }
}

export const productRepository = new ProductRepository();
