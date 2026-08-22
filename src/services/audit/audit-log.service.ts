import { recordSecurityEvent, getSecurityAuditLogs } from '../../auth/utils/audit';
import { auditService } from './audit.service';
import { SecurityEventType, SecurityEvent } from '../../types/auth';

export const auditLogService = auditService;
export { recordSecurityEvent, getSecurityAuditLogs, auditService };
export type { SecurityEvent, SecurityEventType };
