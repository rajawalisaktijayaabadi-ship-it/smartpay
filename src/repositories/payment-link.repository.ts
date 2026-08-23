import { BaseRepository } from './base.repository';
import { PaginationParams, PaginationMeta } from '../types/common';
import { PaymentLinkRecord, PaymentMethodCode } from '../types/payment-method';

const INITIAL_LINKS: PaymentLinkRecord[] = [
  {
    id: 'link_demo_001',
    token: 'pay_tok_demomerchant98124',
    shortCode: 'PAY-98124',
    title: 'Pembayaran Invoice Hosting & Domain Pro',
    description: 'Langganan cloud server hosting performa tinggi 12 bulan',
    amount: 750000,
    currency: 'IDR',
    merchantId: 'mch_nusantara_cloud',
    merchantName: 'Nusantara Cloud Services',
    allowedPaymentMethods: [
      PaymentMethodCode.QRIS,
      PaymentMethodCode.VIRTUAL_ACCOUNT,
      PaymentMethodCode.EWALLET,
      PaymentMethodCode.CARD,
      PaymentMethodCode.RETAIL,
    ],
    expiresAt: new Date(Date.now() + 86400000 * 2).toISOString(),
    status: 'ACTIVE',
    customerEmail: 'budi.santoso@example.com',
    customerName: 'Budi Santoso',
    customerPhone: '081234567890',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'link_demo_002',
    token: 'pay_tok_tiketkonser2026',
    shortCode: 'TIKET-2026',
    title: 'Tiket Konser Musik Nusantara Harmony',
    description: 'Kategori VIP Pass + Merchandise Eksklusif',
    amount: 1250000,
    currency: 'IDR',
    merchantId: 'mch_event_nusantara',
    merchantName: 'Nusantara Live Entertainment',
    allowedPaymentMethods: [
      PaymentMethodCode.QRIS,
      PaymentMethodCode.VIRTUAL_ACCOUNT,
      PaymentMethodCode.CARD,
    ],
    expiresAt: new Date(Date.now() + 86400000 * 3).toISOString(),
    status: 'ACTIVE',
    customerEmail: 'siti.aminah@example.com',
    customerName: 'Siti Aminah',
    customerPhone: '081987654321',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export class PaymentLinkRepository implements BaseRepository<PaymentLinkRecord> {
  private links: Map<string, PaymentLinkRecord> = new Map();

  constructor() {
    INITIAL_LINKS.forEach((link) => this.links.set(link.id, { ...link }));
  }

  async findById(id: string): Promise<PaymentLinkRecord | null> {
    return this.links.get(id) || null;
  }

  async findByToken(token: string): Promise<PaymentLinkRecord | null> {
    for (const link of this.links.values()) {
      if (link.token === token) return { ...link };
    }
    return null;
  }

  async findByShortCode(shortCode: string): Promise<PaymentLinkRecord | null> {
    for (const link of this.links.values()) {
      if (link.shortCode.toUpperCase() === shortCode.toUpperCase()) return { ...link };
    }
    return null;
  }

  async findMany(params?: PaginationParams): Promise<{ data: PaymentLinkRecord[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }

  async findAll(params?: PaginationParams & {
    merchantId?: string;
    status?: 'ACTIVE' | 'PAID' | 'EXPIRED' | 'CANCELLED';
  }): Promise<{ data: PaymentLinkRecord[]; meta: PaginationMeta }> {
    let list = Array.from(this.links.values());

    if (params?.merchantId) {
      list = list.filter((l) => l.merchantId === params.merchantId);
    }

    if (params?.status) {
      list = list.filter((l) => l.status === params.status);
    }

    // Auto-expire past links
    const now = new Date();
    list = list.map((l) => {
      if (l.status === 'ACTIVE' && new Date(l.expiresAt) < now) {
        l.status = 'EXPIRED';
      }
      return l;
    });

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const page = params?.page || 1;
    const limit = params?.limit || 20;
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

  async create(data: Omit<PaymentLinkRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentLinkRecord> {
    const id = `pl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    const newRecord: PaymentLinkRecord = {
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.links.set(id, newRecord);
    return { ...newRecord };
  }

  async update(id: string, updates: Partial<PaymentLinkRecord>): Promise<PaymentLinkRecord> {
    const existing = this.links.get(id);
    if (!existing) {
      throw new Error(`Payment link with id ${id} not found`);
    }
    const updated: PaymentLinkRecord = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.links.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    return this.links.delete(id);
  }
}

export const paymentLinkRepository = new PaymentLinkRepository();
