import {
  PaymentIntent,
  PaymentOrder,
  PaymentAttempt,
  PaymentRefund,
  PaymentProvider,
  PaymentWebhookEvent,
  PaymentReconciliation,
  ReconciliationBatch,
  PaymentGatewayMetrics,
  PaymentIntentQueryParams,
} from '../types/payment-gateway';
import { PaginationMeta } from '../types/common';

export interface CreateIntentRequest {
  userId: string;
  merchantId?: string;
  orderId?: string;
  transactionId?: string;
  amount: number;
  currency?: string;
  description?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  paymentMethod?: string;
  providerId?: string;
  expiryMinutes?: number;
  metadata?: Record<string, unknown>;
}

export class PaymentGatewayApiService {
  private static async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(endpoint, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    const json = await res.json();
    if (!res.ok || json.success === false) {
      const err: any = new Error(json.error?.message || 'Payment Gateway API request failed');
      err.code = json.error?.code;
      err.status = res.status;
      throw err;
    }

    return json.data !== undefined ? json.data : json;
  }

  // 1. Intents
  static async getIntents(params?: PaymentIntentQueryParams): Promise<{ data: PaymentIntent[]; meta: PaginationMeta }> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.status) query.set('status', params.status);
    if (params?.paymentMethod) query.set('paymentMethod', params.paymentMethod);
    if (params?.providerId) query.set('providerId', params.providerId);
    if (params?.search) query.set('search', params.search);

    const res = await fetch(`/api/payment-gateway/intents?${query.toString()}`);
    const json = await res.json();
    return { data: json.data || [], meta: json.meta || { total: 0, page: 1, limit: 20, totalPages: 1 } };
  }

  static async getIntentDetails(id: string): Promise<any> {
    return this.request<any>(`/api/payment-gateway/intents/${id}`);
  }

  static async createIntent(body: CreateIntentRequest, idempotencyKey?: string): Promise<any> {
    const headers: Record<string, string> = {};
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    return this.request<any>('/api/payment-gateway/intents', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
  }

  static async confirmPayment(intentId: string, payload?: { paidAmount?: number }): Promise<any> {
    return this.request<any>(`/api/payment-gateway/intents/${intentId}/confirm`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    });
  }

  static async cancelIntent(intentId: string, reason?: string): Promise<any> {
    return this.request<any>(`/api/payment-gateway/intents/${intentId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  static async refreshPayment(intentId: string): Promise<any> {
    return this.request<any>(`/api/payment-gateway/intents/${intentId}/refresh`, {
      method: 'POST',
    });
  }

  // 2. Webhooks
  static async getWebhookLogs(): Promise<{ data: PaymentWebhookEvent[]; meta: PaginationMeta }> {
    const res = await fetch('/api/payment-gateway/webhooks');
    const json = await res.json();
    return { data: json.data || [], meta: json.meta || { total: 0, page: 1, limit: 50, totalPages: 1 } };
  }

  static async simulateInboundWebhook(providerId: string, payload: Record<string, unknown>, signature?: string): Promise<any> {
    return this.request<any>(`/api/payment-gateway/webhooks/${providerId}`, {
      method: 'POST',
      headers: signature ? { 'X-Callback-Signature': signature } : {},
      body: JSON.stringify(payload),
    });
  }

  // 3. Refunds
  static async getRefunds(): Promise<{ data: PaymentRefund[]; meta: PaginationMeta }> {
    const res = await fetch('/api/payment-gateway/refunds');
    const json = await res.json();
    return { data: json.data || [], meta: json.meta || { total: 0, page: 1, limit: 20, totalPages: 1 } };
  }

  static async processRefund(body: { intentId: string; amount: number; reason?: string }, idempotencyKey?: string): Promise<any> {
    const headers: Record<string, string> = {};
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    return this.request<any>('/api/payment-gateway/refunds', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
  }

  // 4. Providers
  static async getProviders(): Promise<PaymentProvider[]> {
    return this.request<PaymentProvider[]>('/api/payment-gateway/providers');
  }

  // 5. Expiration
  static async sweepExpired(): Promise<{ expiredCount: number; expiredIntentIds: string[] }> {
    return this.request<any>('/api/payment-gateway/expiration/sweep', { method: 'POST' });
  }

  // 6. Reconciliation
  static async getReconciliationBatches(): Promise<{ data: ReconciliationBatch[]; meta: PaginationMeta }> {
    const res = await fetch('/api/payment-gateway/reconciliation/batches');
    const json = await res.json();
    return { data: json.data || [], meta: json.meta || { total: 0, page: 1, limit: 20, totalPages: 1 } };
  }

  static async getReconciliationRecords(params?: { matchStatus?: string; resolved?: boolean }): Promise<{
    data: PaymentReconciliation[];
    meta: PaginationMeta;
  }> {
    const query = new URLSearchParams();
    if (params?.matchStatus) query.set('matchStatus', params.matchStatus);
    if (params?.resolved !== undefined) query.set('resolved', String(params.resolved));

    const res = await fetch(`/api/payment-gateway/reconciliation/records?${query.toString()}`);
    const json = await res.json();
    return { data: json.data || [], meta: json.meta || { total: 0, page: 1, limit: 30, totalPages: 1 } };
  }

  static async runReconciliation(body: any): Promise<any> {
    return this.request<any>('/api/payment-gateway/reconciliation/run', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  static async resolveDiscrepancy(body: {
    reconciliationId: string;
    resolvedBy: string;
    resolutionNote: string;
    actionTaken: string;
  }): Promise<any> {
    return this.request<any>('/api/payment-gateway/reconciliation/resolve', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  // 7. Metrics
  static async getMetrics(): Promise<PaymentGatewayMetrics> {
    return this.request<PaymentGatewayMetrics>('/api/payment-gateway/metrics');
  }

  // 8. Test Suite
  static async runTestSuite(): Promise<any> {
    return this.request<any>('/api/payment-gateway/test-suite/run', { method: 'POST' });
  }
}
