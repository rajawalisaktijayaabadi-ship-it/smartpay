import { UserRole } from '../constants/roles';
import { PermissionKey } from '../types/security';

export interface RouteSecurityPolicy {
  pattern: string;
  matchType: 'exact' | 'prefix' | 'regex';
  allowedRoles?: UserRole[];
  requiredPermissions?: PermissionKey[];
  requireAllPermissions?: boolean;
  requiresAuth: boolean;
  description: string;
}

/**
 * Centralized Route Security and Access Policies
 */
export const ROUTE_SECURITY_POLICIES: RouteSecurityPolicy[] = [
  // Public / Auth Routes
  {
    pattern: '/auth',
    matchType: 'prefix',
    requiresAuth: false,
    description: 'Halaman autentikasi publik (Login, Register, OTP, Reset Password)',
  },

  // Customer Routes
  {
    pattern: '/customer',
    matchType: 'prefix',
    requiresAuth: true,
    allowedRoles: [UserRole.CUSTOMER, UserRole.AGENT, UserRole.RESELLER, UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPER_ADMIN],
    description: 'Dashboard konsumen dan layanan PPOB',
  },
  {
    pattern: '/customer/ppob',
    matchType: 'exact',
    requiresAuth: true,
    requiredPermissions: ['products.read'],
    description: 'Layanan katalog PPOB',
  },
  {
    pattern: '/customer/wallet',
    matchType: 'exact',
    requiresAuth: true,
    requiredPermissions: ['wallets.read'],
    description: 'Dompet dan mutasi customer',
  },
  {
    pattern: '/customer/travel',
    matchType: 'exact',
    requiresAuth: true,
    requiredPermissions: ['transactions.create'],
    description: 'Pemesanan tiket perjalanan',
  },

  // Merchant Workspace
  {
    pattern: '/merchant',
    matchType: 'prefix',
    requiresAuth: true,
    allowedRoles: [UserRole.MERCHANT, UserRole.ADMIN, UserRole.SUPER_ADMIN],
    requiredPermissions: ['transactions.read'],
    description: 'Portal Merchant Enterprise & QRIS settlement',
  },

  // Reseller Workspace
  {
    pattern: '/reseller',
    matchType: 'prefix',
    requiresAuth: true,
    allowedRoles: [UserRole.RESELLER, UserRole.ADMIN, UserRole.SUPER_ADMIN],
    requiredPermissions: ['resellers.read'],
    description: 'Portal Master Reseller & manajemen downline',
  },

  // Admin Operational Workspace
  {
    pattern: '/admin',
    matchType: 'exact',
    requiresAuth: true,
    allowedRoles: [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.FINANCE,
      UserRole.OPERATIONS,
      UserRole.AUDITOR,
      UserRole.DEVELOPER,
      UserRole.SUPPORT,
    ],
    description: 'Pusat kontrol operasional & server routing',
  },

  // Security Center & Sub-modules
  {
    pattern: '/admin/security',
    matchType: 'prefix',
    requiresAuth: true,
    allowedRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AUDITOR, UserRole.DEVELOPER],
    requiredPermissions: ['security.read'],
    description: 'Pusat Keamanan & Kepatuhan Sistem',
  },
  {
    pattern: '/admin/security/roles',
    matchType: 'exact',
    requiresAuth: true,
    allowedRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AUDITOR],
    requiredPermissions: ['roles.read'],
    description: 'Manajemen Role & Struktur Akses',
  },
  {
    pattern: '/admin/security/permissions',
    matchType: 'exact',
    requiresAuth: true,
    allowedRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AUDITOR],
    requiredPermissions: ['permissions.read'],
    description: 'Matriks Granular Hak Akses',
  },
  {
    pattern: '/admin/security/audit',
    matchType: 'exact',
    requiresAuth: true,
    allowedRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AUDITOR, UserRole.FINANCE],
    requiredPermissions: ['audit.read'],
    description: 'Jejak Audit Aktivitas Sistem (Immutable)',
  },
  {
    pattern: '/admin/security/events',
    matchType: 'exact',
    requiresAuth: true,
    allowedRoles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.AUDITOR, UserRole.DEVELOPER],
    requiredPermissions: ['security.events.read'],
    description: 'Security Events & Incident Monitoring',
  },

  // Settings & Devices
  {
    pattern: '/settings/devices',
    matchType: 'exact',
    requiresAuth: true,
    description: 'Manajemen sesi aktif dan perangkat pengguna',
  },
];

/**
 * Finds the matching route security policy for a given path
 */
export function matchRoutePolicy(pathname: string): RouteSecurityPolicy | null {
  for (const policy of ROUTE_SECURITY_POLICIES) {
    if (policy.matchType === 'exact' && policy.pattern === pathname) {
      return policy;
    }
    if (policy.matchType === 'prefix' && pathname.startsWith(policy.pattern)) {
      return policy;
    }
  }
  return null;
}
