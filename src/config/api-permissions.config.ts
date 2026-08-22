import { PermissionKey } from '../types/security';

export interface ApiPermissionRule {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'ALL';
  path: string;
  matchType: 'exact' | 'prefix';
  requiredPermission?: PermissionKey;
  requireOwnership?: boolean;
  ownershipField?: string;
  isPublic?: boolean;
  description: string;
}

export const API_PERMISSION_RULES: ApiPermissionRule[] = [
  // Health & Public
  {
    method: 'GET',
    path: '/api/health',
    matchType: 'exact',
    isPublic: true,
    description: 'System health check',
  },

  // Auth Endpoints
  {
    method: 'POST',
    path: '/api/auth/register',
    matchType: 'exact',
    isPublic: true,
    description: 'User registration',
  },
  {
    method: 'POST',
    path: '/api/auth/login',
    matchType: 'exact',
    isPublic: true,
    description: 'User login',
  },
  {
    method: 'POST',
    path: '/api/auth/logout',
    matchType: 'exact',
    isPublic: false,
    description: 'User logout',
  },
  {
    method: 'POST',
    path: '/api/auth/otp/send',
    matchType: 'exact',
    isPublic: true,
    description: 'Send OTP challenge',
  },
  {
    method: 'POST',
    path: '/api/auth/otp/verify',
    matchType: 'exact',
    isPublic: true,
    description: 'Verify OTP code',
  },
  {
    method: 'POST',
    path: '/api/auth/password/forgot',
    matchType: 'exact',
    isPublic: true,
    description: 'Request password reset',
  },
  {
    method: 'POST',
    path: '/api/auth/password/reset',
    matchType: 'exact',
    isPublic: true,
    description: 'Execute password reset',
  },

  // Device Management
  {
    method: 'GET',
    path: '/api/auth/devices',
    matchType: 'exact',
    requireOwnership: true,
    ownershipField: 'userId',
    description: 'List user active sessions and devices',
  },
  {
    method: 'POST',
    path: '/api/auth/devices/revoke',
    matchType: 'exact',
    requireOwnership: true,
    ownershipField: 'userId',
    description: 'Revoke active device session',
  },

  // User Management
  {
    method: 'GET',
    path: '/api/users',
    matchType: 'prefix',
    requiredPermission: 'users.read',
    description: 'List system users',
  },
  {
    method: 'POST',
    path: '/api/users',
    matchType: 'exact',
    requiredPermission: 'users.create',
    description: 'Create new user account',
  },
  {
    method: 'PATCH',
    path: '/api/users',
    matchType: 'prefix',
    requiredPermission: 'users.update',
    description: 'Update user profile or status',
  },
  {
    method: 'DELETE',
    path: '/api/users',
    matchType: 'prefix',
    requiredPermission: 'users.delete',
    description: 'Permanently delete user',
  },

  // Security & RBAC APIs
  {
    method: 'GET',
    path: '/api/security/roles',
    matchType: 'exact',
    requiredPermission: 'roles.read',
    description: 'List system roles and hierarchy',
  },
  {
    method: 'POST',
    path: '/api/security/roles',
    matchType: 'exact',
    requiredPermission: 'roles.create',
    description: 'Create custom role',
  },
  {
    method: 'PUT',
    path: '/api/security/roles',
    matchType: 'prefix',
    requiredPermission: 'roles.update',
    description: 'Update role permissions and properties',
  },
  {
    method: 'DELETE',
    path: '/api/security/roles',
    matchType: 'prefix',
    requiredPermission: 'roles.delete',
    description: 'Delete custom role',
  },
  {
    method: 'GET',
    path: '/api/security/permissions',
    matchType: 'exact',
    requiredPermission: 'permissions.read',
    description: 'List all granular permission definitions',
  },
  {
    method: 'POST',
    path: '/api/security/user-roles',
    matchType: 'exact',
    requiredPermission: 'roles.assign',
    description: 'Assign role to target user',
  },
  {
    method: 'GET',
    path: '/api/security/audit-logs',
    matchType: 'prefix',
    requiredPermission: 'audit.read',
    description: 'Query immutable audit trails',
  },
  {
    method: 'GET',
    path: '/api/security/events',
    matchType: 'prefix',
    requiredPermission: 'security.events.read',
    description: 'List security events & incidents',
  },
  {
    method: 'PATCH',
    path: '/api/security/events',
    matchType: 'prefix',
    requiredPermission: 'security.events.manage',
    description: 'Update security event status',
  },
  {
    method: 'GET',
    path: '/api/security/stats',
    matchType: 'exact',
    requiredPermission: 'security.read',
    description: 'Get security dashboard stats & health',
  },
  {
    method: 'POST',
    path: '/api/security/sessions/revoke-user',
    matchType: 'exact',
    requiredPermission: 'security.sessions.revoke',
    description: 'Force revoke all active sessions for a target user',
  },

  // Transactions APIs
  {
    method: 'GET',
    path: '/api/transactions',
    matchType: 'exact',
    requiredPermission: 'transactions.read',
    description: 'List transactions (ownership filtered if non-admin)',
  },
  {
    method: 'POST',
    path: '/api/transactions',
    matchType: 'exact',
    requiredPermission: 'transactions.create',
    description: 'Create transaction',
  },
  {
    method: 'POST',
    path: '/api/transactions/retry',
    matchType: 'exact',
    requiredPermission: 'transactions.retry',
    description: 'Retry failed transaction',
  },
  {
    method: 'POST',
    path: '/api/transactions/refund',
    matchType: 'exact',
    requiredPermission: 'transactions.refund',
    description: 'Execute transaction refund',
  },

  // Providers APIs
  {
    method: 'GET',
    path: '/api/providers',
    matchType: 'exact',
    requiredPermission: 'providers.read',
    description: 'List H2H aggregators and routing metrics',
  },
  {
    method: 'PATCH',
    path: '/api/providers',
    matchType: 'prefix',
    requiredPermission: 'providers.update',
    description: 'Update provider routing status or priority',
  },

  // AI Assistant APIs
  {
    method: 'POST',
    path: '/api/ai/consult',
    matchType: 'exact',
    requiredPermission: 'ai.use',
    description: 'Smart AI consultation endpoint',
  },
];

/**
 * Resolves API permission rule matching method and path
 */
export function matchApiRule(method: string, path: string): ApiPermissionRule | null {
  const cleanPath = path.split('?')[0];
  for (const rule of API_PERMISSION_RULES) {
    if (rule.method !== 'ALL' && rule.method !== method.toUpperCase()) {
      continue;
    }
    if (rule.matchType === 'exact' && rule.path === cleanPath) {
      return rule;
    }
    if (rule.matchType === 'prefix' && cleanPath.startsWith(rule.path)) {
      return rule;
    }
  }
  return null;
}
