import { UserRole } from '../constants/roles';
import { SYSTEM_ROLES, ALL_PERMISSIONS, DEFAULT_ROLE_PERMISSIONS } from '../constants/permissions';
import {
  RoleDefinition,
  PermissionDefinition,
  PermissionKey,
  RoleAssignmentRecord,
} from '../types/security';

export interface UserRoleMapping {
  userId: string;
  roleId: string;
  roleKey: UserRole;
  assignedBy?: string;
  assignedAt: string;
}

export class RbacRepository {
  private roles: Map<string, RoleDefinition> = new Map();
  private permissions: Map<string, PermissionDefinition> = new Map();
  private rolePermissions: Map<string, Set<PermissionKey>> = new Map();
  private userRoles: Map<string, Set<UserRole>> = new Map();
  private directUserPermissions: Map<string, Set<PermissionKey>> = new Map();
  private assignmentHistory: RoleAssignmentRecord[] = [];

  constructor() {
    this.seedInitialRbac();
  }

  private seedInitialRbac() {
    // 1. Seed Roles
    for (const role of SYSTEM_ROLES) {
      this.roles.set(role.key, role);
    }

    // 2. Seed Permissions
    for (const perm of ALL_PERMISSIONS) {
      this.permissions.set(perm.key, perm);
    }

    // 3. Seed Default Role Permissions
    for (const [roleKey, perms] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
      this.rolePermissions.set(roleKey, new Set(perms));
    }

    // 4. Seed Initial User Roles for Demo & System Users
    this.userRoles.set('usr_superadmin_01', new Set([UserRole.SUPER_ADMIN]));
    this.userRoles.set('usr_admin_01', new Set([UserRole.ADMIN]));
    this.userRoles.set('usr_fin_01', new Set([UserRole.FINANCE]));
    this.userRoles.set('usr_ops_01', new Set([UserRole.OPERATIONS]));
    this.userRoles.set('usr_supp_01', new Set([UserRole.SUPPORT]));
    this.userRoles.set('usr_dev_01', new Set([UserRole.DEVELOPER]));
    this.userRoles.set('usr_audit_01', new Set([UserRole.AUDITOR]));
    this.userRoles.set('usr_merch_01', new Set([UserRole.MERCHANT]));
    this.userRoles.set('usr_resel_01', new Set([UserRole.RESELLER]));
    this.userRoles.set('usr_agt_01', new Set([UserRole.AGENT]));
    this.userRoles.set('usr_cust_01', new Set([UserRole.CUSTOMER]));

    // Seed Role Assignment History
    this.assignmentHistory.push({
      id: 'rah_01',
      userId: 'usr_superadmin_01',
      userName: 'Ahmad Fauzi Pratama',
      userEmail: 'superadmin@smartpay.id',
      assignedRole: UserRole.SUPER_ADMIN,
      actorUserId: 'system_root',
      actorEmail: 'root@smartpay.id',
      reason: 'Root Enterprise Administrator Provisioning',
      assignedAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
    });
  }

  // --- Roles ---
  async getAllRoles(): Promise<RoleDefinition[]> {
    return Array.from(this.roles.values()).sort((a, b) => b.hierarchyLevel - a.hierarchyLevel);
  }

  async getRoleByKey(key: UserRole): Promise<RoleDefinition | null> {
    return this.roles.get(key) || null;
  }

  async getRoleById(id: string): Promise<RoleDefinition | null> {
    for (const r of this.roles.values()) {
      if (r.id === id) return r;
    }
    return null;
  }

  async updateRole(key: UserRole, updates: Partial<RoleDefinition>): Promise<RoleDefinition | null> {
    const existing = this.roles.get(key);
    if (!existing) return null;
    const updated = { ...existing, ...updates };
    this.roles.set(key, updated);
    return updated;
  }

  // --- Permissions ---
  async getAllPermissions(): Promise<PermissionDefinition[]> {
    return Array.from(this.permissions.values());
  }

  async getPermissionByKey(key: PermissionKey): Promise<PermissionDefinition | null> {
    return this.permissions.get(key) || null;
  }

  async getRolePermissions(roleKey: UserRole): Promise<PermissionKey[]> {
    const perms = this.rolePermissions.get(roleKey);
    return perms ? Array.from(perms) : [];
  }

  async setRolePermissions(roleKey: UserRole, permissions: PermissionKey[]): Promise<boolean> {
    this.rolePermissions.set(roleKey, new Set(permissions));
    return true;
  }

  // --- User Roles ---
  async getUserRoles(userId: string): Promise<UserRole[]> {
    const roles = this.userRoles.get(userId);
    if (!roles || roles.size === 0) {
      return [UserRole.CUSTOMER]; // Default role
    }
    return Array.from(roles);
  }

  async assignUserRole(
    userId: string,
    role: UserRole,
    actor: { id: string; email: string; name?: string },
    reason?: string
  ): Promise<boolean> {
    const existingRoles = await this.getUserRoles(userId);
    const previousRole = existingRoles[0];

    let roles = this.userRoles.get(userId);
    if (!roles) {
      roles = new Set();
      this.userRoles.set(userId, roles);
    }
    roles.clear();
    roles.add(role);

    // Record in history
    this.assignmentHistory.unshift({
      id: `rah_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId,
      userName: actor.name || 'User Account',
      userEmail: actor.email,
      assignedRole: role,
      previousRole,
      actorUserId: actor.id,
      actorEmail: actor.email,
      reason: reason || 'Role update by security administrator',
      assignedAt: new Date().toISOString(),
    });

    return true;
  }

  async removeUserRole(userId: string, role: UserRole): Promise<boolean> {
    const roles = this.userRoles.get(userId);
    if (roles) {
      roles.delete(role);
      if (roles.size === 0) {
        roles.add(UserRole.CUSTOMER);
      }
    }
    return true;
  }

  // --- User Permissions Resolution ---
  async getEffectiveUserPermissions(userId: string): Promise<PermissionKey[]> {
    const roles = await this.getUserRoles(userId);
    const effectiveSet = new Set<PermissionKey>();

    for (const r of roles) {
      if (r === UserRole.SUPER_ADMIN) {
        // Super Admin gets all permissions
        return ALL_PERMISSIONS.map((p) => p.key);
      }
      const rolePerms = this.rolePermissions.get(r);
      if (rolePerms) {
        rolePerms.forEach((p) => effectiveSet.add(p));
      }
    }

    const directPerms = this.directUserPermissions.get(userId);
    if (directPerms) {
      directPerms.forEach((p) => effectiveSet.add(p));
    }

    return Array.from(effectiveSet);
  }

  // --- History & Stats ---
  async getRoleAssignmentHistory(limit: number = 50): Promise<RoleAssignmentRecord[]> {
    return this.assignmentHistory.slice(0, limit);
  }

  async getUserCountByRole(): Promise<Record<UserRole, number>> {
    const counts: Record<string, number> = {};
    for (const role of SYSTEM_ROLES) {
      counts[role.key] = 0;
    }
    for (const roles of this.userRoles.values()) {
      for (const r of roles) {
        counts[r] = (counts[r] || 0) + 1;
      }
    }
    return counts as Record<UserRole, number>;
  }
}

export const rbacRepository = new RbacRepository();
