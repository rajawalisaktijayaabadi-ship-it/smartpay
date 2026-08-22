import { UserRole } from '../../constants/roles';
import { SYSTEM_ROLES } from '../../constants/permissions';
import { PermissionKey } from '../../types/security';
import { AuthUser } from '../../types/auth';
import { rbacRepository } from '../../repositories/rbac.repository';
import { auditLogRepository } from '../../repositories/audit-log.repository';
import { securityEventRepository } from '../../repositories/security-event.repository';
import { SECURITY_CONFIG } from '../../config/security.config';

export interface AuthorizationResult {
  allowed: boolean;
  code?: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'ACCOUNT_LOCKED' | 'REAUTH_REQUIRED' | 'PRIVILEGE_ESCALATION_DENIED';
  message?: string;
  requiredPermission?: PermissionKey;
}

export class AuthorizationService {
  /**
   * Checks if user has a single permission (Super Admin always has universal grant)
   */
  async hasPermission(user: AuthUser | null, permissionKey: PermissionKey): Promise<boolean> {
    if (!user) return false;
    if (user.status === 'suspended' || user.status === 'blocked') return false;
    if (user.role === UserRole.SUPER_ADMIN) return true;

    const permissions = await rbacRepository.getEffectiveUserPermissions(user.id);
    return permissions.includes(permissionKey);
  }

  /**
   * Checks if user has any permission in a given list
   */
  async hasAnyPermission(user: AuthUser | null, permissionKeys: PermissionKey[]): Promise<boolean> {
    if (!user) return false;
    if (user.status === 'suspended' || user.status === 'blocked') return false;
    if (user.role === UserRole.SUPER_ADMIN) return true;

    const permissions = await rbacRepository.getEffectiveUserPermissions(user.id);
    return permissionKeys.some((p) => permissions.includes(p));
  }

  /**
   * Checks if user has all permissions in a given list
   */
  async hasAllPermissions(user: AuthUser | null, permissionKeys: PermissionKey[]): Promise<boolean> {
    if (!user) return false;
    if (user.status === 'suspended' || user.status === 'blocked') return false;
    if (user.role === UserRole.SUPER_ADMIN) return true;

    const permissions = await rbacRepository.getEffectiveUserPermissions(user.id);
    return permissionKeys.every((p) => permissions.includes(p));
  }

  /**
   * Checks if user has a specific role
   */
  async hasRole(user: AuthUser | null, role: UserRole): Promise<boolean> {
    if (!user) return false;
    if (user.role === role) return true;
    const roles = await rbacRepository.getUserRoles(user.id);
    return roles.includes(role);
  }

  /**
   * Resolves effective permissions list for a user
   */
  async getEffectivePermissions(userId: string): Promise<PermissionKey[]> {
    return rbacRepository.getEffectiveUserPermissions(userId);
  }

  /**
   * Checks resource ownership boundary.
   * e.g. Customer can only access their own transactions/wallets;
   * Merchant can only access their own merchant data.
   */
  async canAccessResource(
    user: AuthUser | null,
    resourceType: 'transaction' | 'wallet' | 'device' | 'merchant' | 'reseller' | 'user_profile',
    resourceOwnerId: string,
    crossTenantPermission?: PermissionKey
  ): Promise<boolean> {
    if (!user) return false;
    if (user.status === 'suspended' || user.status === 'blocked') return false;

    // Super Admin has universal operational oversight
    if (user.role === UserRole.SUPER_ADMIN) return true;

    // Direct ownership
    if (user.id === resourceOwnerId) return true;

    // Check if user has explicit cross-tenant permission (e.g. transactions.read_all, wallets.read_all)
    if (crossTenantPermission) {
      return this.hasPermission(user, crossTenantPermission);
    }

    return false;
  }

  /**
   * Prevents Privilege Escalation (e.g. Admin or Customer cannot assign SUPER_ADMIN or elevate their own role)
   */
  async validateRoleAssignment(
    actor: AuthUser,
    targetRole: UserRole,
    targetUserId: string,
    requestId: string
  ): Promise<{ allowed: boolean; reason?: string }> {
    // 1. Prevent Self-Role Escalation
    if (actor.id === targetUserId) {
      await securityEventRepository.recordEvent({
        type: 'PRIVILEGE_ESCALATION_ATTEMPT',
        severity: 'CRITICAL',
        status: 'OPEN',
        userId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        requestId,
        description: `Upaya manipulasi perubahan role mandiri ditolak (Self-Privilege Escalation)`,
        metadata: { attemptedRole: targetRole, actorId: actor.id },
      });
      return { allowed: false, reason: 'Dilarang mengubah role akun sendiri (Anti Self-Escalation)' };
    }

    // 2. Only Super Admin can assign SUPER_ADMIN role
    if (targetRole === UserRole.SUPER_ADMIN && actor.role !== UserRole.SUPER_ADMIN) {
      await securityEventRepository.recordEvent({
        type: 'PRIVILEGE_ESCALATION_ATTEMPT',
        severity: 'CRITICAL',
        status: 'OPEN',
        userId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        requestId,
        description: `Aktor non-Super Admin mencoba menetapkan role SUPER_ADMIN`,
        metadata: { actorRole: actor.role, attemptedRole: targetRole, targetUserId },
      });
      return { allowed: false, reason: 'Hanya Super Admin yang berhak memberikan hak akses SUPER_ADMIN' };
    }

    // 3. Hierarchy Check: Actor cannot grant a role equal to or higher than their own hierarchy level
    const actorRoleDef = SYSTEM_ROLES.find((r) => r.key === actor.role);
    const targetRoleDef = SYSTEM_ROLES.find((r) => r.key === targetRole);

    if (actorRoleDef && targetRoleDef && actor.role !== UserRole.SUPER_ADMIN) {
      if (targetRoleDef.hierarchyLevel >= actorRoleDef.hierarchyLevel) {
        return {
          allowed: false,
          reason: `Anda tidak dapat menetapkan role dengan hierarki setara atau lebih tinggi dari role Anda (${actorRoleDef.name})`,
        };
      }
    }

    // 4. Must have roles.assign permission
    const hasAssignPerm = await this.hasPermission(actor, 'roles.assign');
    if (!hasAssignPerm) {
      return { allowed: false, reason: 'Anda tidak memiliki permission roles.assign' };
    }

    return { allowed: true };
  }

  /**
   * Asserts recent re-authentication (< 5 minutes) for sensitive operations
   */
  isRecentAuthenticationValid(lastAuthTimestamp?: number, maxAgeSeconds: number = 300): boolean {
    if (!lastAuthTimestamp) return false;
    const now = Date.now();
    return now - lastAuthTimestamp < maxAgeSeconds * 1000;
  }
}

export const authorizationService = new AuthorizationService();
