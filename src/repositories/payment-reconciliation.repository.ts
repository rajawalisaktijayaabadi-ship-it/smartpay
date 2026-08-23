import { BaseRepository } from './base.repository';
import {
  PaymentReconciliation,
  ReconciliationBatch,
  ReconciliationMatchStatus,
  ReconciliationBatchStatus,
  PaymentProviderEnvironment,
} from '../types/payment-gateway';
import { PaginationMeta, PaginationParams } from '../types/common';

export class PaymentReconciliationRepository implements BaseRepository<PaymentReconciliation> {
  private mockReconciliations: PaymentReconciliation[] = [
    {
      id: 'rec_db_001',
      reconciliationId: 'REC-20260823-9901',
      batchId: 'BAT-20260823-01',
      providerId: 'PRV-TRIPAY',
      paymentIntentId: 'PI-20260823-88901',
      paymentOrderId: 'PO-20260823-77101',
      paymentAttemptId: 'PA-20260823-11001',
      internalReference: 'ORD-INV-2026-001',
      providerReference: 'DEV-TRIPAY-QRIS-998811',
      internalAmount: 100000,
      providerAmount: 100000,
      internalStatus: 'SUCCEEDED',
      providerStatus: 'PAID',
      matchStatus: ReconciliationMatchStatus.MATCHED,
      differenceAmount: 0,
      reconciliationDate: new Date(Date.now() - 3600000).toISOString(),
      resolved: true,
      resolvedBy: 'SYSTEM_RECON_WORKER',
      resolvedAt: new Date(Date.now() - 3600000).toISOString(),
      resolution: 'Matched automatically with 100% confidence',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      updatedAt: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'rec_db_002',
      reconciliationId: 'REC-20260823-9902',
      batchId: 'BAT-20260823-01',
      providerId: 'PRV-MIDTRANS',
      paymentIntentId: 'PI-20260823-88902',
      paymentOrderId: 'PO-20260823-77102',
      paymentAttemptId: 'PA-20260823-11002',
      internalReference: 'ORD-INV-2026-002',
      providerReference: 'MDT-VA-BCA-554433',
      internalAmount: 250000,
      providerAmount: 250000,
      internalStatus: 'SUCCEEDED',
      providerStatus: 'SETTLEMENT',
      matchStatus: ReconciliationMatchStatus.MATCHED,
      differenceAmount: 0,
      reconciliationDate: new Date(Date.now() - 1800000).toISOString(),
      resolved: true,
      resolvedBy: 'SYSTEM_RECON_WORKER',
      resolvedAt: new Date(Date.now() - 1800000).toISOString(),
      resolution: 'Matched automatically with 100% confidence',
      createdAt: new Date(Date.now() - 1800000).toISOString(),
      updatedAt: new Date(Date.now() - 1800000).toISOString(),
    }
  ];

  private mockBatches: ReconciliationBatch[] = [
    {
      id: 'bat_db_001',
      batchId: 'BAT-20260823-01',
      providerId: 'PRV-TRIPAY',
      environment: PaymentProviderEnvironment.SANDBOX,
      periodStart: new Date(Date.now() - 86400000).toISOString(),
      periodEnd: new Date().toISOString(),
      totalRecords: 2,
      matchedRecords: 2,
      mismatchRecords: 0,
      missingRecords: 0,
      status: ReconciliationBatchStatus.COMPLETED,
      startedAt: new Date(Date.now() - 3600000).toISOString(),
      completedAt: new Date(Date.now() - 3550000).toISOString(),
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      updatedAt: new Date(Date.now() - 3550000).toISOString(),
    }
  ];

  async findById(id: string): Promise<PaymentReconciliation | null> {
    const item = this.mockReconciliations.find((r) => r.id === id || r.reconciliationId === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async findByBatchId(batchId: string): Promise<PaymentReconciliation[]> {
    return this.mockReconciliations
      .filter((r) => r.batchId === batchId)
      .map((r) => JSON.parse(JSON.stringify(r)));
  }

  async findAll(params?: PaginationParams & { matchStatus?: string; resolved?: boolean; providerId?: string }): Promise<{
    data: PaymentReconciliation[];
    meta: PaginationMeta;
  }> {
    let filtered = [...this.mockReconciliations];

    if (params) {
      if (params.matchStatus && params.matchStatus !== 'ALL') {
        filtered = filtered.filter((r) => r.matchStatus === params.matchStatus);
      }
      if (params.resolved !== undefined) {
        filtered = filtered.filter((r) => r.resolved === params.resolved);
      }
      if (params.providerId && params.providerId !== 'ALL') {
        filtered = filtered.filter((r) => r.providerId === params.providerId);
      }
    }

    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginated = filtered.slice((page - 1) * limit, page * limit);

    return {
      data: JSON.parse(JSON.stringify(paginated)),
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

  async findMany(params?: any): Promise<{ data: PaymentReconciliation[]; meta: PaginationMeta }> {
    return this.findAll(params);
  }

  async create(data: Omit<PaymentReconciliation, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentReconciliation> {
    const newRecord: PaymentReconciliation = {
      ...data,
      id: `rec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockReconciliations.unshift(newRecord);
    return JSON.parse(JSON.stringify(newRecord));
  }

  async update(id: string, data: Partial<PaymentReconciliation>): Promise<PaymentReconciliation> {
    const idx = this.mockReconciliations.findIndex((r) => r.id === id || r.reconciliationId === id);
    if (idx === -1) {
      throw new Error(`PaymentReconciliation with id ${id} not found`);
    }

    const updated = {
      ...this.mockReconciliations[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.mockReconciliations[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async delete(id: string): Promise<boolean> {
    const idx = this.mockReconciliations.findIndex((r) => r.id === id || r.reconciliationId === id);
    if (idx === -1) return false;
    this.mockReconciliations.splice(idx, 1);
    return true;
  }

  // Batch Methods
  async createBatch(data: Omit<ReconciliationBatch, 'id' | 'createdAt' | 'updatedAt'>): Promise<ReconciliationBatch> {
    const newBatch: ReconciliationBatch = {
      ...data,
      id: `bat_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockBatches.unshift(newBatch);
    return JSON.parse(JSON.stringify(newBatch));
  }

  async updateBatch(batchId: string, data: Partial<ReconciliationBatch>): Promise<ReconciliationBatch> {
    const idx = this.mockBatches.findIndex((b) => b.id === batchId || b.batchId === batchId);
    if (idx === -1) {
      throw new Error(`ReconciliationBatch with id ${batchId} not found`);
    }

    const updated = {
      ...this.mockBatches[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.mockBatches[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async findAllBatches(params?: PaginationParams): Promise<{ data: ReconciliationBatch[]; meta: PaginationMeta }> {
    const total = this.mockBatches.length;
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginated = this.mockBatches.slice((page - 1) * limit, page * limit);

    return {
      data: JSON.parse(JSON.stringify(paginated)),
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
}

export const paymentReconciliationRepository = new PaymentReconciliationRepository();
