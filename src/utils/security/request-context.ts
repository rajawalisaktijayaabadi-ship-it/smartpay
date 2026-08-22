/**
 * Request Context and Correlation ID Utility
 */

export function generateRequestId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  return `req_${timestamp}_${random}`;
}

export interface SecurityRequestContext {
  requestId: string;
  userId?: string;
  userRole?: string;
  ipAddress?: string;
  userAgent?: string;
  path?: string;
  method?: string;
  timestamp: string;
}

export function extractClientMetadata(headers: Record<string, string | string[] | undefined> = {}) {
  const forwardedFor = headers['x-forwarded-for'];
  let ip = '127.0.0.1';
  if (typeof forwardedFor === 'string') {
    ip = forwardedFor.split(',')[0].trim();
  } else if (Array.isArray(forwardedFor) && forwardedFor.length > 0) {
    ip = forwardedFor[0];
  } else if (headers['x-real-ip']) {
    ip = headers['x-real-ip'] as string;
  }

  const userAgent = (headers['user-agent'] as string) || 'Mozilla/5.0 (SmartPay Client)';
  const requestId = (headers['x-request-id'] as string) || generateRequestId();

  return { ip, userAgent, requestId };
}
