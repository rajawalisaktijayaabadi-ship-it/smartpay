import { SecurityEvent, SecurityEventType } from '../../types/auth';
import { logger } from '../../utils/logger/logger';

// In-memory / persistent audit logs store
const auditLogStore: SecurityEvent[] = [];

/**
 * Creates and stores a security audit log event
 * Strictest Principle: NEVER logs plaintext passwords, tokens, or OTP codes.
 */
export function recordSecurityEvent(params: {
  eventType: SecurityEventType;
  userId?: string;
  identifier?: string; // masked email or phone
  ipMasked?: string;
  userAgent?: string;
  success: boolean;
  details?: Record<string, any>;
}): SecurityEvent {
  const event: SecurityEvent = {
    id: `sec_evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    eventType: params.eventType,
    userId: params.userId,
    identifier: params.identifier ? maskIdentifier(params.identifier) : undefined,
    ipMasked: params.ipMasked || '127.0.0.***',
    userAgent: params.userAgent ? params.userAgent.substring(0, 150) : undefined,
    success: params.success,
    details: sanitizeDetails(params.details),
    timestamp: new Date().toISOString(),
  };

  auditLogStore.unshift(event);

  // Keep size reasonable in memory
  if (auditLogStore.length > 500) {
    auditLogStore.length = 500;
  }

  logger.info(`[SECURITY AUDIT] ${event.eventType}`, {
    id: event.id,
    userId: event.userId,
    success: event.success,
  });

  return event;
}

export function getSecurityAuditLogs(userId?: string): SecurityEvent[] {
  if (userId) {
    return auditLogStore.filter((evt) => evt.userId === userId);
  }
  return [...auditLogStore];
}

/**
 * Masks email (e.g. j***@gmail.com) or phone (e.g. +62812****7890) for privacy
 */
export function maskIdentifier(identifier: string): string {
  if (!identifier) return '';

  if (identifier.includes('@')) {
    const [name, domain] = identifier.split('@');
    const maskedName = name.length > 2 ? `${name[0]}***${name[name.length - 1]}` : `${name[0]}***`;
    return `${maskedName}@${domain}`;
  }

  if (identifier.startsWith('+62') || identifier.startsWith('08')) {
    const len = identifier.length;
    if (len > 7) {
      return `${identifier.slice(0, 5)}****${identifier.slice(len - 3)}`;
    }
  }

  return `${identifier.slice(0, 2)}***`;
}

/**
 * Strips any sensitive fields before writing details
 */
function sanitizeDetails(details?: Record<string, any>): Record<string, any> | undefined {
  if (!details) return undefined;
  const sanitized = { ...details };
  const sensitiveKeys = ['password', 'confirmPassword', 'token', 'otp', 'code', 'pin', 'secret'];

  for (const key of sensitiveKeys) {
    if (key in sanitized) {
      delete sanitized[key];
    }
  }
  return sanitized;
}
