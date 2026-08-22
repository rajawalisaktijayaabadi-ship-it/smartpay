import { UserRole } from '../constants/roles';
import { PermissionKey } from '../types/security';

export interface SecurityConfig {
  appName: string;
  jwtExpiryMinutes: number;
  sessionInactivityTimeoutMinutes: number;
  maxFailedLoginsBeforeLock: number;
  lockoutDurationMinutes: number;
  otpCooldownSeconds: number;
  otpExpiryMinutes: number;
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
  sensitiveActionsRequiringReAuth: PermissionKey[];
  dualControlRequiredPermissions: PermissionKey[];
  restrictedSuperAdminOperations: string[];
  securityHeaders: {
    contentSecurityPolicy: string;
    xFrameOptions: string;
    xContentTypeOptions: string;
    referrerPolicy: string;
    permissionsPolicy: string;
  };
}

export const SECURITY_CONFIG: SecurityConfig = {
  appName: 'SmartPay Enterprise',
  jwtExpiryMinutes: 60 * 24, // 24 hours
  sessionInactivityTimeoutMinutes: 30,
  maxFailedLoginsBeforeLock: 5,
  lockoutDurationMinutes: 15,
  otpCooldownSeconds: 45,
  otpExpiryMinutes: 5,

  rateLimit: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 120, // 120 requests/minute
  },

  // Operations that mandate recent authentication verification (< 5 minutes)
  sensitiveActionsRequiringReAuth: [
    'roles.assign',
    'roles.update',
    'roles.delete',
    'permissions.manage',
    'wallets.adjust',
    'finance.refund',
    'providers.credentials.update',
    'gateway.credentials.update',
    'security.policies.manage',
    'security.sessions.revoke',
    'users.delete',
  ],

  // Operations requiring dual-control verification (maker-checker pattern foundation)
  dualControlRequiredPermissions: [
    'wallets.adjust',
    'finance.refund',
    'security.policies.manage',
    'providers.credentials.update',
  ],

  // Root operations reserved strictly for SUPER_ADMIN with strict audit
  restrictedSuperAdminOperations: [
    'ASSIGN_SUPER_ADMIN',
    'UPDATE_SECURITY_POLICIES',
    'MODIFY_ROOT_ROLES',
    'PURGE_SECURITY_EVENTS',
  ],

  securityHeaders: {
    contentSecurityPolicy:
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https: blob:; connect-src 'self' https: wss:; frame-ancestors 'self';",
    xFrameOptions: 'SAMEORIGIN',
    xContentTypeOptions: 'nosniff',
    referrerPolicy: 'strict-origin-when-cross-origin',
    permissionsPolicy: 'camera=(), microphone=(), geolocation=(), payment=(self)',
  },
};
