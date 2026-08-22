import { auditLogRepository, AuditQueryOptions, PaginatedAuditResult } from '../../repositories/audit-log.repository';
import { AuditLog } from '../../types/security';
import { UserRole } from '../../constants/roles';
import { generateRequestId } from '../../utils/security/request-context';

export interface CreateAuditEntryInput {
  actorUserId: string;
  actorName?: string;
  actorEmail?: string;
  actorRole: UserRole;
  action: string;
  resource: string;
  resourceId?: string;
  status: 'SUCCESS' | 'FAILURE' | 'DENIED' | 'WARNING';
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  metadata?: Record<string, any>;
}

export interface GenericRecordEventInput {
  actorUserId?: string;
  actorName?: string;
  actorEmail?: string;
  actorRole?: any;
  action: string;
  resource?: string;
  resourceType?: string;
  resourceId?: string;
  status?: 'SUCCESS' | 'FAILURE' | 'DENIED' | 'WARNING';
  description?: string;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  beforeState?: any;
  afterState?: any;
  metadata?: Record<string, any>;
}

export class AuditService {
  /**
   * Log an immutable audit event
   */
  async log(entry: CreateAuditEntryInput): Promise<AuditLog> {
    return auditLogRepository.append({
      ...entry,
      requestId: entry.requestId || generateRequestId(),
    });
  }

  /**
   * Universal record event method for KYC, Profile, and Security services
   */
  async recordEvent(entry: GenericRecordEventInput): Promise<AuditLog> {
    return auditLogRepository.append({
      actorUserId: entry.actorUserId || 'system',
      actorName: entry.actorName,
      actorEmail: entry.actorEmail,
      actorRole: (entry.actorRole as UserRole) || UserRole.CUSTOMER,
      action: entry.action,
      resource: entry.resource || entry.resourceType || 'general',
      resourceId: entry.resourceId,
      status: entry.status || 'SUCCESS',
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      requestId: entry.requestId || generateRequestId(),
      metadata: {
        ...(entry.description ? { description: entry.description } : {}),
        ...(entry.beforeState ? { beforeState: entry.beforeState } : {}),
        ...(entry.afterState ? { afterState: entry.afterState } : {}),
        ...(entry.metadata || {}),
      },
    });
  }

  /**
   * Query audit logs with pagination and search
   */
  async queryLogs(options: AuditQueryOptions): Promise<PaginatedAuditResult> {
    return auditLogRepository.query(options);
  }

  /**
   * Export audit trails in JSON or CSV format
   */
  async exportLogs(
    options: AuditQueryOptions,
    format: 'json' | 'csv' = 'json'
  ): Promise<{ data: string; mimeType: string; filename: string }> {
    const result = await auditLogRepository.query({ ...options, limit: 500, page: 1 });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    if (format === 'csv') {
      const headers = ['Timestamp', 'Request ID', 'Actor', 'Role', 'Action', 'Resource', 'Resource ID', 'Status', 'IP'];
      const rows = result.data.map((l) => [
        `"${l.createdAt}"`,
        `"${l.requestId}"`,
        `"${l.actorEmail || l.actorUserId}"`,
        `"${l.actorRole}"`,
        `"${l.action}"`,
        `"${l.resource}"`,
        `"${l.resourceId || '-'}"`,
        `"${l.status}"`,
        `"${l.ipAddress || '-'}"`,
      ]);
      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      return {
        data: csvContent,
        mimeType: 'text/csv',
        filename: `smartpay-audit-logs-${timestamp}.csv`,
      };
    }

    return {
      data: JSON.stringify(result.data, null, 2),
      mimeType: 'application/json',
      filename: `smartpay-audit-logs-${timestamp}.json`,
    };
  }
}

export const auditService = new AuditService();
