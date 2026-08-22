import {
  securityEventRepository,
  SecurityEventQueryOptions,
} from '../../repositories/security-event.repository';
import { SecurityEvent, SecuritySeverity, SecurityEventStatus } from '../../types/security';
import { deviceSessionService } from '../auth/device-session.service';
import { auditService } from '../audit/audit.service';
import { UserRole } from '../../constants/roles';
import { generateRequestId } from '../../utils/security/request-context';

export class SecurityEventService {
  async recordEvent(
    data: Omit<SecurityEvent, 'id' | 'createdAt'>
  ): Promise<SecurityEvent> {
    return securityEventRepository.recordEvent({
      ...data,
      requestId: data.requestId || generateRequestId(),
    });
  }

  async updateEventStatus(
    id: string,
    status: SecurityEventStatus,
    resolver: { id: string; email: string; role: UserRole }
  ): Promise<SecurityEvent | null> {
    const updated = await securityEventRepository.updateStatus(id, status, resolver.id);

    // Audit this operational incident handling
    if (updated) {
      await auditService.log({
        actorUserId: resolver.id,
        actorEmail: resolver.email,
        actorRole: resolver.role,
        action: `SECURITY_INCIDENT_${status}`,
        resource: 'security.events',
        resourceId: id,
        status: 'SUCCESS',
        metadata: { eventType: updated.type, newStatus: status, incidentId: id },
      });
    }

    return updated;
  }

  async queryEvents(options: SecurityEventQueryOptions) {
    return securityEventRepository.query(options);
  }

  async getDashboardSummary() {
    return securityEventRepository.getStats();
  }

  /**
   * Emergency action: Revokes all active sessions for a compromised account
   */
  async forceRevokeUserSessions(
    targetUserId: string,
    actor: { id: string; email: string; role: UserRole },
    reason: string
  ): Promise<{ revokedCount: number }> {
    const devices = await deviceSessionService.getUserDevices(targetUserId);
    let count = 0;
    for (const d of devices) {
      await deviceSessionService.revokeDevice(d.id, targetUserId);
      count++;
    }

    // Record Security Event and Audit Log
    await this.recordEvent({
      type: 'SESSION_REVOKED',
      severity: 'HIGH',
      status: 'RESOLVED',
      userId: targetUserId,
      actorEmail: actor.email,
      actorRole: actor.role,
      description: `Seluruh sesi aktif (${count} perangkat) untuk user ${targetUserId} diputus paksa oleh administrator. Alasan: ${reason}`,
      metadata: { targetUserId, reason, deviceCount: count },
    });

    await auditService.log({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'SECURITY_FORCE_SESSION_REVOCATION',
      resource: 'security.sessions',
      resourceId: targetUserId,
      status: 'SUCCESS',
      metadata: { targetUserId, count, reason },
    });

    return { revokedCount: count };
  }
}

export const securityEventService = new SecurityEventService();
