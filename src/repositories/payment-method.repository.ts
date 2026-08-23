import { BaseRepository } from './base.repository';
import { PaginationParams, PaginationMeta } from '../types/common';
import {
  PaymentMethodEntity,
  PaymentMethodCode,
  PaymentMethodCategory,
  PaymentMethodStatus,
  PaymentCapability,
} from '../types/payment-method';

const INITIAL_PAYMENT_METHODS: PaymentMethodEntity[] = [
  {
    id: 'pm_qris',
    code: PaymentMethodCode.QRIS,
    name: 'QRIS Dynamic & Static',
    description: 'Pembayaran instan nasional scan QR kompatibel BCA, GoPay, OVO, ShopeePay, DANA, LinkAja',
    category: PaymentMethodCategory.QR_PAYMENT,
    status: PaymentMethodStatus.ACTIVE,
    icon: 'QrCode',
    logo: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=64&q=80',
    sortOrder: 1,
    isCustomerVisible: true,
    isMerchantAvailable: true,
    minAmount: 1000,
    maxAmount: 10000000,
    currency: 'IDR',
    supportedCurrencies: ['IDR'],
    capabilities: [
      PaymentCapability.CREATE_PAYMENT,
      PaymentCapability.STATUS_INQUIRY,
      PaymentCapability.WEBHOOK,
      PaymentCapability.REFUND,
      PaymentCapability.QR,
      PaymentCapability.CANCEL,
    ],
    fees: {
      fixedFee: 0,
      percentageFee: 0.007, // 0.7% MDR standar BI
      minFee: 0,
      maxFee: 50000,
      feeBearer: 'CUSTOMER',
    },
    configuration: {
      acquirerNmid: 'ID1020023456789',
      merchantCity: 'Jakarta',
      postalCode: '10110',
      qrTtlMinutes: 15,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    id: 'pm_va',
    code: PaymentMethodCode.VIRTUAL_ACCOUNT,
    name: 'Virtual Account Multi-Bank',
    description: 'Transfer otomatis via nomor virtual account BCA, Mandiri, BNI, BRI, Permata, CIMB Niaga, & BSI',
    category: PaymentMethodCategory.BANKING,
    status: PaymentMethodStatus.ACTIVE,
    icon: 'Building2',
    logo: 'https://images.unsplash.com/photo-1541354329998-f4d9a9f9297f?w=64&q=80',
    sortOrder: 2,
    isCustomerVisible: true,
    isMerchantAvailable: true,
    minAmount: 10000,
    maxAmount: 100000000,
    currency: 'IDR',
    supportedCurrencies: ['IDR'],
    capabilities: [
      PaymentCapability.CREATE_PAYMENT,
      PaymentCapability.STATUS_INQUIRY,
      PaymentCapability.WEBHOOK,
      PaymentCapability.REFUND,
      PaymentCapability.VIRTUAL_ACCOUNT,
      PaymentCapability.CANCEL,
    ],
    fees: {
      fixedFee: 3500,
      percentageFee: 0,
      minFee: 3500,
      maxFee: 3500,
      feeBearer: 'CUSTOMER',
    },
    configuration: {
      supportedBanks: ['BCA', 'MANDIRI', 'BNI', 'BRI', 'PERMATA', 'CIMB', 'BSI'],
      vaPrefix: '8801',
      vaTtlHours: 24,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    id: 'pm_bank_transfer',
    code: PaymentMethodCode.BANK_TRANSFER,
    name: 'Bank Transfer (Manual & Auto)',
    description: 'Transfer rekening bank dengan sistem kode unik verifikasi mutasi otomatis',
    category: PaymentMethodCategory.BANKING,
    status: PaymentMethodStatus.ACTIVE,
    icon: 'CreditCard',
    logo: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=64&q=80',
    sortOrder: 3,
    isCustomerVisible: true,
    isMerchantAvailable: true,
    minAmount: 10000,
    maxAmount: 50000000,
    currency: 'IDR',
    supportedCurrencies: ['IDR'],
    capabilities: [
      PaymentCapability.CREATE_PAYMENT,
      PaymentCapability.STATUS_INQUIRY,
      PaymentCapability.CANCEL,
    ],
    fees: {
      fixedFee: 1000,
      percentageFee: 0,
      minFee: 1000,
      maxFee: 1000,
      feeBearer: 'CUSTOMER',
    },
    configuration: {
      destinationAccounts: [
        { bank: 'BCA', accountNumber: '8830129841', accountName: 'PT NUSANTARA PAY TECH' },
        { bank: 'MANDIRI', accountNumber: '1370019283741', accountName: 'PT NUSANTARA PAY TECH' },
      ],
      uniqueCodeRange: [100, 999],
      ttlHours: 12,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    id: 'pm_ewallet',
    code: PaymentMethodCode.EWALLET,
    name: 'E-Wallet (GoPay, OVO, DANA, ShopeePay)',
    description: 'Direct app-switch, deeplink, dan QR untuk dompet digital terpopuler',
    category: PaymentMethodCategory.EWALLET,
    status: PaymentMethodStatus.ACTIVE,
    icon: 'Smartphone',
    logo: 'https://images.unsplash.com/photo-1556742049-0a67e5572293?w=64&q=80',
    sortOrder: 4,
    isCustomerVisible: true,
    isMerchantAvailable: true,
    minAmount: 5000,
    maxAmount: 20000000,
    currency: 'IDR',
    supportedCurrencies: ['IDR'],
    capabilities: [
      PaymentCapability.CREATE_PAYMENT,
      PaymentCapability.STATUS_INQUIRY,
      PaymentCapability.WEBHOOK,
      PaymentCapability.REFUND,
      PaymentCapability.DEEPLINK,
      PaymentCapability.REDIRECT,
      PaymentCapability.CANCEL,
    ],
    fees: {
      fixedFee: 0,
      percentageFee: 0.015, // 1.5%
      minFee: 1000,
      maxFee: 25000,
      feeBearer: 'CUSTOMER',
    },
    configuration: {
      supportedChannels: ['GOPAY', 'OVO', 'DANA', 'SHOPEEPAY', 'LINKAJA'],
      appSwitchSupported: true,
      ttlMinutes: 20,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    id: 'pm_payment_link',
    code: PaymentMethodCode.PAYMENT_LINK,
    name: 'Payment Link Checkout',
    description: 'Tautan pembayaran publik yang aman dan instan untuk pelanggan tanpa login',
    category: PaymentMethodCategory.PAYMENT_LINK,
    status: PaymentMethodStatus.ACTIVE,
    icon: 'Link2',
    logo: 'https://images.unsplash.com/photo-1556742502-ec7c0e9f34b1?w=64&q=80',
    sortOrder: 5,
    isCustomerVisible: true,
    isMerchantAvailable: true,
    minAmount: 1000,
    maxAmount: 100000000,
    currency: 'IDR',
    supportedCurrencies: ['IDR', 'USD'],
    capabilities: [
      PaymentCapability.CREATE_PAYMENT,
      PaymentCapability.STATUS_INQUIRY,
      PaymentCapability.WEBHOOK,
      PaymentCapability.REDIRECT,
      PaymentCapability.CANCEL,
    ],
    fees: {
      fixedFee: 2000,
      percentageFee: 0.005,
      minFee: 2000,
      maxFee: 30000,
      feeBearer: 'MERCHANT',
    },
    configuration: {
      baseUrl: 'https://pay.nusantarapay.id/p/',
      tokenExpiryHours: 48,
      requireSignedToken: true,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    id: 'pm_card',
    code: PaymentMethodCode.CARD,
    name: 'Kartu Kredit / Debit Online (3DS)',
    description: 'Visa, Mastercard, JCB, dan GPN dengan enkripsi tokenisasi & otentikasi 3D-Secure',
    category: PaymentMethodCategory.CARD,
    status: PaymentMethodStatus.ACTIVE,
    icon: 'CreditCard',
    logo: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=64&q=80',
    sortOrder: 6,
    isCustomerVisible: true,
    isMerchantAvailable: true,
    minAmount: 20000,
    maxAmount: 250000000,
    currency: 'IDR',
    supportedCurrencies: ['IDR', 'USD', 'SGD'],
    capabilities: [
      PaymentCapability.CREATE_PAYMENT,
      PaymentCapability.STATUS_INQUIRY,
      PaymentCapability.WEBHOOK,
      PaymentCapability.REFUND,
      PaymentCapability.PARTIAL_REFUND,
      PaymentCapability.AUTHORIZE,
      PaymentCapability.CAPTURE,
      PaymentCapability.VOID,
      PaymentCapability.TOKENIZATION,
      PaymentCapability.REDIRECT,
    ],
    fees: {
      fixedFee: 2500,
      percentageFee: 0.024, // 2.4% + Rp 2.500
      minFee: 3000,
      maxFee: 150000,
      feeBearer: 'MERCHANT',
    },
    configuration: {
      supportedBrands: ['VISA', 'MASTERCARD', 'JCB', 'GPN'],
      enforce3ds: true,
      allowCaptureLater: true,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    id: 'pm_retail',
    code: PaymentMethodCode.RETAIL,
    name: 'Gerai Retail (Indomaret & Alfamart)',
    description: 'Bayar tunai di kasir Indomaret, Alfamart, Alfamidi, Dan+Dan, & Pos Indonesia',
    category: PaymentMethodCategory.RETAIL,
    status: PaymentMethodStatus.ACTIVE,
    icon: 'Store',
    logo: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=64&q=80',
    sortOrder: 7,
    isCustomerVisible: true,
    isMerchantAvailable: true,
    minAmount: 10000,
    maxAmount: 5000000,
    currency: 'IDR',
    supportedCurrencies: ['IDR'],
    capabilities: [
      PaymentCapability.CREATE_PAYMENT,
      PaymentCapability.STATUS_INQUIRY,
      PaymentCapability.WEBHOOK,
      PaymentCapability.PAYMENT_CODE,
      PaymentCapability.CANCEL,
    ],
    fees: {
      fixedFee: 5000,
      percentageFee: 0,
      minFee: 5000,
      maxFee: 5000,
      feeBearer: 'CUSTOMER',
    },
    configuration: {
      supportedOutlets: ['INDOMARET', 'ALFAMART', 'ALFAMIDI', 'POS_INDONESIA'],
      codeTtlHours: 24,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-08-20T00:00:00.000Z',
  },
];

export class PaymentMethodRepository implements BaseRepository<PaymentMethodEntity> {
  private methods: Map<string, PaymentMethodEntity> = new Map();

  constructor() {
    INITIAL_PAYMENT_METHODS.forEach((m) => this.methods.set(m.id, { ...m }));
  }

  async findById(id: string): Promise<PaymentMethodEntity | null> {
    return this.methods.get(id) || null;
  }

  async findByCode(code: PaymentMethodCode | string): Promise<PaymentMethodEntity | null> {
    for (const m of this.methods.values()) {
      if (m.code === code) return { ...m };
    }
    return null;
  }

  async findMany(params?: PaginationParams): Promise<{ data: PaymentMethodEntity[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }

  async findAll(params?: PaginationParams & {
    category?: PaymentMethodCategory;
    status?: PaymentMethodStatus;
    customerVisibleOnly?: boolean;
    merchantAvailableOnly?: boolean;
    amount?: number;
    currency?: string;
  }): Promise<{ data: PaymentMethodEntity[]; meta: PaginationMeta }> {
    let list = Array.from(this.methods.values());

    if (params?.category) {
      list = list.filter((m) => m.category === params.category);
    }

    if (params?.status) {
      list = list.filter((m) => m.status === params.status);
    }

    if (params?.customerVisibleOnly) {
      list = list.filter((m) => m.isCustomerVisible && m.status === PaymentMethodStatus.ACTIVE);
    }

    if (params?.merchantAvailableOnly) {
      list = list.filter((m) => m.isMerchantAvailable && m.status !== PaymentMethodStatus.INACTIVE);
    }

    if (params?.amount !== undefined) {
      list = list.filter((m) => params.amount! >= m.minAmount && params.amount! <= m.maxAmount);
    }

    if (params?.currency) {
      list = list.filter((m) => m.currency === params.currency || m.supportedCurrencies.includes(params.currency!));
    }

    // Sort by sortOrder
    list.sort((a, b) => a.sortOrder - b.sortOrder);

    const page = params?.page || 1;
    const limit = params?.limit || 50;
    const total = list.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginated = list.slice(start, start + limit);

    return {
      data: paginated,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async create(data: Omit<PaymentMethodEntity, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentMethodEntity> {
    const id = `pm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const newMethod: PaymentMethodEntity = {
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.methods.set(id, newMethod);
    return { ...newMethod };
  }

  async update(id: string, updates: Partial<PaymentMethodEntity>): Promise<PaymentMethodEntity> {
    const existing = this.methods.get(id);
    if (!existing) {
      throw new Error(`Payment method with id ${id} not found`);
    }
    const updated: PaymentMethodEntity = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.methods.set(id, updated);
    return { ...updated };
  }

  async updateStatus(id: string, status: PaymentMethodStatus): Promise<PaymentMethodEntity> {
    return this.update(id, { status });
  }

  async delete(id: string): Promise<boolean> {
    return this.methods.delete(id);
  }
}

export const paymentMethodRepository = new PaymentMethodRepository();
