import { UserRole } from '../../constants/roles';
import { AuthUser } from '../../types/auth';

export interface GuardResult {
  allowed: boolean;
  redirectTo?: string;
  reason?: string;
}

/**
 * Ensures user is authenticated and not suspended
 */
export function requireAuth(user: AuthUser | null): GuardResult {
  if (!user) {
    return {
      allowed: false,
      redirectTo: '/auth/login',
      reason: 'Sesi Anda telah berakhir atau belum masuk.',
    };
  }

  if (user.status === 'suspended' || user.status === 'blocked') {
    return {
      allowed: false,
      redirectTo: '/auth/suspended',
      reason: 'Akun Anda dinonaktifkan sementara.',
    };
  }

  return { allowed: true };
}

/**
 * Ensures user has an authorized role for the target route
 */
export function requireRole(user: AuthUser | null, allowedRoles: UserRole[]): GuardResult {
  const authCheck = requireAuth(user);
  if (!authCheck.allowed) return authCheck;

  if (!user || !allowedRoles.includes(user.role)) {
    return {
      allowed: false,
      redirectTo: getDefaultRouteForRole(user?.role),
      reason: 'Anda tidak memiliki hak akses ke halaman ini.',
    };
  }

  return { allowed: true };
}

/**
 * Resolves default root landing route based on user's authorized role
 */
export function getDefaultRouteForRole(role?: UserRole): string {
  switch (role) {
    case UserRole.SUPER_ADMIN:
    case UserRole.ADMIN:
      return '/admin';
    case UserRole.MERCHANT:
      return '/merchant';
    case UserRole.RESELLER:
      return '/reseller';
    case UserRole.CUSTOMER:
    default:
      return '/customer';
  }
}
