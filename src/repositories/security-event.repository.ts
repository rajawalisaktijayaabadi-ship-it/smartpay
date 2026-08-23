import {
  SecurityEvent,
  SecuritySeverity,
  SecurityEventStatus,
} from '../types/security';
import { UserRole } from '../constants/roles';
import { sanitizeSecurityMetadata } from '../utils/security/sanitize';

export interface SecurityEventQueryOptions {
  severity?: SecuritySeverity;
  status?: SecurityEventStatus;
  type?: string;
  userId?: string;
  searchQuery?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export class SecurityEventRepository {
  private events: SecurityEvent[] = [];

  constructor() {
    this.seedInitialEvents();
  }

  private seedInitialEvents() {
    const seed: Array<Omit<SecurityEvent, 'id' | 'createdAt'> & { minutesAgo: number }> = [
      {
        type: 'MULTIPLE_LOGIN_FAILURE',
        severity: 'HIGH',
        status: 'OPEN',
        actorEmail: 'target.user@smartpay.id',
        actorRole: UserRole.MERCHANT,
        ipAddress: '194.187.249.12',
        userAgent: 'Python-requests/2.28.1',
        requestId: 'req_atk_99182',
        description: '5x percobaan login gagal berturut-turut terdeteksi dari IP asing (Potensi Brute Force).',
        metadata: { attempts: 5, targetIdentifier: '081299887766', lockApplied: true },
        minutesAgo: 15,
      },
      {
        type: 'PRIVILEGE_ESCALATION_ATTEMPT',
        severity: 'CRITICAL',
        status: 'OPEN',
        actorEmail: 'attacker@unknown.io',
        actorRole: UserRole.CUSTOMER,
        ipAddress: '45.154.255.89',
        userAgent: 'PostmanRuntime/7.32.3',
        requestId: 'req_exploit_0099',
        description: 'Upaya manipulasi HTTP body untuk mengubah role pengguna menjadi SUPER_ADMIN ditolak oleh security guard.',
        metadata: { attemptedRole: 'SUPER_ADMIN', endpoint: '/api/security/user-roles' },
        minutesAgo: 45,
      },
      {
        type: 'NEW_DEVICE',
        severity: 'LOW',
        status: 'RESOLVED',
        actorEmail: 'customer@gmail.com',
        actorRole: UserRole.CUSTOMER,
        ipAddress: '182.253.140.22',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)',
        requestId: 'req_dev_88192',
        description: 'Login berhasil dari perangkat baru (iPhone 15 Pro) diverifikasi via OTP WhatsApp.',
        metadata: { deviceType: 'mobile', os: 'iOS 17.4', browser: 'Mobile Safari' },
        resolvedAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        resolvedBy: 'usr_cust_01',
        minutesAgo: 60,
      },
      {
        type: 'SESSION_REVOKED',
        severity: 'MEDIUM',
        status: 'RESOLVED',
        actorEmail: 'budi.santoso@smartpay.id',
        actorRole: UserRole.ADMIN,
        ipAddress: '180.252.88.19',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        requestId: 'req_ses_77123',
        description: 'Sesi aktif di browser Chrome Windows diputus dari Device Manager.',
        metadata: { terminatedSessionId: 'sess_win_01' },
        resolvedAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
        resolvedBy: 'usr_admin_01',
        minutesAgo: 120,
      },
      {
        type: 'WALLET_ADJUSTMENT',
        severity: 'HIGH',
        status: 'ACKNOWLEDGED',
        actorEmail: 'finance@smartpay.id',
        actorRole: UserRole.FINANCE,
        ipAddress: '103.111.45.12',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)',
        requestId: 'req_adj_44012',
        description: 'Penyesuaian saldo ledger manual sebesar Rp 150.000 untuk perbaikan settlement tiket gagal.',
        metadata: { adjustmentType: 'CREDIT', amount: 150000, targetWallet: 'wal_cust_01' },
        minutesAgo: 180,
      },
    ];

    for (const item of seed) {
      const { minutesAgo, ...rest } = item;
      this.events.push({
        ...rest,
        id: `sec_ev_${Date.now() - minutesAgo * 60 * 1000}_${Math.random().toString(36).substring(2, 6)}`,
        createdAt: new Date(Date.now() - minutesAgo * 60 * 1000).toISOString(),
      });
    }
  }

  async recordEvent(entry: Omit<SecurityEvent, 'id' | 'createdAt'>): Promise<SecurityEvent> {
    const sanitizedMetadata = entry.metadata ? sanitizeSecurityMetadata(entry.metadata) : undefined;
    const newEvent: SecurityEvent = {
      ...entry,
      id: `sec_ev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      metadata: sanitizedMetadata,
      createdAt: new Date().toISOString(),
    };
    this.events.unshift(newEvent);
    return newEvent;
  }

  async create(data: any): Promise<SecurityEvent> {
    return this.recordEvent({
      type: data.type || data.eventType || 'SECURITY_EVENT',
      severity: data.severity || 'LOW',
      status: data.status || 'OPEN',
      userId: data.userId || data.actorUserId,
      actorEmail: data.actorEmail,
      actorRole: data.actorRole,
      description: data.description || 'Security Event Triggered',
      metadata: data.metadata,
    });
  }

  async updateStatus(
    id: string,
    status: SecurityEventStatus,
    resolverId?: string
  ): Promise<SecurityEvent | null> {
    const event = this.events.find((e) => e.id === id);
    if (!event) return null;
    event.status = status;
    if (status === 'RESOLVED') {
      event.resolvedAt = new Date().toISOString();
      event.resolvedBy = resolverId;
    }
    return event;
  }

  async query(options: SecurityEventQueryOptions = {}): Promise<{
    data: SecurityEvent[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { severity, status, type, searchQuery, page = 1, limit = 10 } = options;

    let filtered = [...this.events];

    if (severity) {
      filtered = filtered.filter((e) => e.severity === severity);
    }
    if (status) {
      filtered = filtered.filter((e) => e.status === status);
    }
    if (type) {
      filtered = filtered.filter((e) => e.type === type);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.description.toLowerCase().includes(q) ||
          e.type.toLowerCase().includes(q) ||
          (e.actorEmail && e.actorEmail.toLowerCase().includes(q)) ||
          (e.ipAddress && e.ipAddress.toLowerCase().includes(q)) ||
          (e.requestId && e.requestId.toLowerCase().includes(q))
      );
    }

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;

    return {
      data: filtered.slice(startIndex, startIndex + limit),
      total,
      page,
      limit,
      totalPages,
    };
  }

  async getStats(): Promise<{
    totalEvents: number;
    openIncidents: number;
    criticalCount: number;
    failedLoginsToday: number;
    suspiciousCount: number;
  }> {
    const openIncidents = this.events.filter((e) => e.status === 'OPEN').length;
    const criticalCount = this.events.filter((e) => e.severity === 'CRITICAL').length;
    const failedLoginsToday = this.events.filter((e) => e.type.includes('LOGIN_FAIL')).length;
    const suspiciousCount = this.events.filter(
      (e) => e.type === 'PRIVILEGE_ESCALATION_ATTEMPT' || e.type === 'SUSPICIOUS_ACTIVITY'
    ).length;

    return {
      totalEvents: this.events.length,
      openIncidents,
      criticalCount,
      failedLoginsToday,
      suspiciousCount,
    };
  }
}

export const securityEventRepository = new SecurityEventRepository();
