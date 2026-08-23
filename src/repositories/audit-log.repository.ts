import { AuditLog } from '../types/security';
import { UserRole } from '../constants/roles';
import { sanitizeSecurityMetadata } from '../utils/security/sanitize';

export interface AuditQueryOptions {
  actorUserId?: string;
  actorRole?: UserRole;
  action?: string;
  resource?: string;
  status?: 'SUCCESS' | 'FAILURE' | 'DENIED';
  searchQuery?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedAuditResult {
  data: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class AuditLogRepository {
  private logs: AuditLog[] = [];

  constructor() {
    this.seedInitialAuditLogs();
  }

  private seedInitialAuditLogs() {
    const initialSeed: Array<Omit<AuditLog, 'id' | 'createdAt'> & { minutesAgo: number }> = [
      {
        actorUserId: 'usr_superadmin_01',
        actorName: 'Ahmad Fauzi Pratama',
        actorEmail: 'superadmin@smartpay.id',
        actorRole: UserRole.SUPER_ADMIN,
        action: 'SECURITY_POLICY_UPDATE',
        resource: 'security.policies',
        resourceId: 'pol_rate_limit',
        status: 'SUCCESS',
        ipAddress: '182.253.140.22',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        requestId: 'req_k9f1x8_89a01',
        metadata: { policy: 'RATE_LIMIT_GLOBAL', maxRequestsPerMin: 120 },
        minutesAgo: 12,
      },
      {
        actorUserId: 'usr_admin_01',
        actorName: 'Budi Santoso',
        actorEmail: 'admin@smartpay.id',
        actorRole: UserRole.ADMIN,
        action: 'PROVIDER_ROUTING_CHANGED',
        resource: 'providers',
        resourceId: 'prv_iak_01',
        status: 'SUCCESS',
        ipAddress: '180.252.88.19',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        requestId: 'req_k9f0m2_44b12',
        metadata: { provider: 'IAK', priority: 1, action: 'FAILOVER_ENABLE' },
        minutesAgo: 45,
      },
      {
        actorUserId: 'usr_fin_01',
        actorName: 'Ratna Kartika',
        actorEmail: 'finance@smartpay.id',
        actorRole: UserRole.FINANCE,
        action: 'SETTLEMENT_BATCH_EXECUTE',
        resource: 'finance.settlement',
        resourceId: 'set_batch_9921',
        status: 'SUCCESS',
        ipAddress: '103.111.45.12',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)',
        requestId: 'req_k8z991_77a90',
        metadata: { batchAmount: 48500000, merchantCount: 14 },
        minutesAgo: 110,
      },
      {
        actorUserId: 'usr_hacker_unknown',
        actorName: 'Unknown External',
        actorEmail: 'malicious@exploit.net',
        actorRole: UserRole.CUSTOMER,
        action: 'PRIVILEGE_ESCALATION_ATTEMPT',
        resource: 'user_roles',
        resourceId: 'role_super_admin',
        status: 'DENIED',
        ipAddress: '194.26.29.110',
        userAgent: 'curl/7.88.1',
        requestId: 'req_k7a001_exploit01',
        metadata: { targetRole: 'SUPER_ADMIN', violation: 'FORBIDDEN_SELF_ESCALATION' },
        minutesAgo: 240,
      },
      {
        actorUserId: 'usr_supp_01',
        actorName: 'Dewi Lestari',
        actorEmail: 'support@smartpay.id',
        actorRole: UserRole.SUPPORT,
        action: 'TICKET_STATUS_UPDATED',
        resource: 'tickets',
        resourceId: 'tck_88192',
        status: 'SUCCESS',
        ipAddress: '36.88.210.14',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64)',
        requestId: 'req_k6x112_88c44',
        metadata: { ticketId: 'tck_88192', newStatus: 'RESOLVED' },
        minutesAgo: 380,
      },
    ];

    for (const item of initialSeed) {
      const { minutesAgo, ...rest } = item;
      this.logs.push({
        ...rest,
        id: `aud_${Date.now() - minutesAgo * 60 * 1000}_${Math.random().toString(36).substring(2, 6)}`,
        createdAt: new Date(Date.now() - minutesAgo * 60 * 1000).toISOString(),
      });
    }
  }

  /**
   * Append-Only Write: Immutable Audit Log Creation
   */
  async append(entry: Omit<AuditLog, 'id' | 'createdAt'>): Promise<AuditLog> {
    const sanitizedMetadata = entry.metadata ? sanitizeSecurityMetadata(entry.metadata) : undefined;
    const newLog: AuditLog = {
      ...entry,
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      metadata: sanitizedMetadata,
      createdAt: new Date().toISOString(),
    };
    this.logs.unshift(newLog);
    return newLog;
  }

  async create(data: any): Promise<AuditLog> {
    return this.append({
      actorUserId: data.userId || data.actorUserId || 'SYSTEM',
      actorRole: data.actorRole || ('SYSTEM' as any),
      action: data.action || 'AUDIT_LOG',
      resource: data.entityType || data.resource || 'SYSTEM',
      resourceId: data.entityId || data.resourceId || 'sys',
      status: data.status || 'SUCCESS',
      requestId: data.requestId || `req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      metadata: data.newValues || data.metadata,
    });
  }

  /**
   * Query with filtering, search, and server-side pagination
   */
  async query(options: AuditQueryOptions = {}): Promise<PaginatedAuditResult> {
    const {
      actorUserId,
      actorRole,
      action,
      resource,
      status,
      searchQuery,
      startDate,
      endDate,
      page = 1,
      limit = 10,
    } = options;

    let filtered = [...this.logs];

    if (actorUserId) {
      filtered = filtered.filter((l) => l.actorUserId === actorUserId);
    }
    if (actorRole) {
      filtered = filtered.filter((l) => l.actorRole === actorRole);
    }
    if (action) {
      filtered = filtered.filter((l) => l.action.toLowerCase().includes(action.toLowerCase()));
    }
    if (resource) {
      filtered = filtered.filter((l) => l.resource.toLowerCase().includes(resource.toLowerCase()));
    }
    if (status) {
      filtered = filtered.filter((l) => l.status === status);
    }
    if (startDate) {
      const start = new Date(startDate).getTime();
      filtered = filtered.filter((l) => new Date(l.createdAt).getTime() >= start);
    }
    if (endDate) {
      const end = new Date(endDate).getTime();
      filtered = filtered.filter((l) => new Date(l.createdAt).getTime() <= end);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (l) =>
          l.action.toLowerCase().includes(q) ||
          l.resource.toLowerCase().includes(q) ||
          l.requestId.toLowerCase().includes(q) ||
          (l.actorEmail && l.actorEmail.toLowerCase().includes(q)) ||
          (l.actorName && l.actorName.toLowerCase().includes(q)) ||
          (l.ipAddress && l.ipAddress.toLowerCase().includes(q))
      );
    }

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedData = filtered.slice(startIndex, startIndex + limit);

    return {
      data: paginatedData,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async getRecentLogs(limit: number = 10): Promise<AuditLog[]> {
    return this.logs.slice(0, limit);
  }
}

export const auditLogRepository = new AuditLogRepository();
