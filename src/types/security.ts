import { UserRole } from '../constants/roles';

/**
 * Granular Permission Keys formatted as `resource.action`
 */
export type PermissionKey =
  // User Management
  | 'users.read'
  | 'users.create'
  | 'users.update'
  | 'users.suspend'
  | 'users.delete'
  | 'users.restore'
  // Roles Management
  | 'roles.read'
  | 'roles.create'
  | 'roles.update'
  | 'roles.delete'
  | 'roles.assign'
  // Permissions Management
  | 'permissions.read'
  | 'permissions.create'
  | 'permissions.update'
  | 'permissions.delete'
  | 'permissions.manage'
  // Transactions Management
  | 'transactions.read'
  | 'transactions.read_all'
  | 'transactions.create'
  | 'transactions.update'
  | 'transactions.retry'
  | 'transactions.cancel'
  | 'transactions.refund'
  | 'transactions.export'
  // Wallets & Balance
  | 'wallets.read'
  | 'wallets.read_all'
  | 'wallets.deposit'
  | 'wallets.withdraw'
  | 'wallets.adjust'
  | 'wallets.freeze'
  | 'wallets.unfreeze'
  // Financial Operations
  | 'finance.read'
  | 'finance.reconcile'
  | 'finance.settlement'
  | 'finance.refund'
  | 'finance.adjustment'
  | 'finance.export'
  // Providers & Aggregators H2H
  | 'providers.read'
  | 'providers.create'
  | 'providers.update'
  | 'providers.enable'
  | 'providers.disable'
  | 'providers.test'
  | 'providers.credentials.read'
  | 'providers.credentials.update'
  // Payment Gateway
  | 'gateway.read'
  | 'gateway.configure'
  | 'gateway.enable'
  | 'gateway.disable'
  | 'gateway.test'
  | 'gateway.credentials.read'
  | 'gateway.credentials.update'
  // Products & Services
  | 'products.read'
  | 'products.create'
  | 'products.update'
  | 'products.delete'
  | 'products.pricing.manage'
  // Merchants & Resellers & Agents
  | 'merchants.read'
  | 'merchants.manage'
  | 'resellers.read'
  | 'resellers.manage'
  | 'agents.read'
  | 'agents.manage'
  // Reports
  | 'reports.read'
  | 'reports.export'
  // Tickets & Customer Support
  | 'tickets.read'
  | 'tickets.reply'
  | 'tickets.manage'
  // Notifications
  | 'notifications.read'
  | 'notifications.send'
  // Audit Logs (Immutable)
  | 'audit.read'
  | 'audit.export'
  | 'audit.search'
  // Security & Compliance
  | 'security.read'
  | 'security.manage'
  | 'security.events.read'
  | 'security.events.manage'
  | 'security.sessions.revoke'
  | 'security.policies.manage'
  // System Settings & CMS
  | 'settings.read'
  | 'settings.update'
  | 'cms.read'
  | 'cms.create'
  | 'cms.update'
  | 'cms.publish'
  | 'cms.delete'
  // AI Copilot
  | 'ai.read'
  | 'ai.use'
  | 'ai.configure'
  | 'ai.manage'
  | 'ai.analytics';

/**
 * Permission Definition Structure
 */
export interface PermissionDefinition {
  id: string;
  key: PermissionKey;
  resource: string;
  action: string;
  name: string;
  description: string;
  isDangerous?: boolean;
  category:
    | 'users'
    | 'roles'
    | 'permissions'
    | 'transactions'
    | 'wallets'
    | 'finance'
    | 'providers'
    | 'gateway'
    | 'products'
    | 'merchants'
    | 'resellers'
    | 'agents'
    | 'reports'
    | 'tickets'
    | 'notifications'
    | 'audit'
    | 'security'
    | 'settings'
    | 'cms'
    | 'ai';
}

/**
 * Role Model Definition
 */
export interface RoleDefinition {
  id: string;
  key: UserRole;
  name: string;
  description: string;
  isSystem: boolean;
  hierarchyLevel: number;
  badgeVariant: 'premium' | 'success' | 'warning' | 'info' | 'neutral' | 'ai' | 'danger';
}

/**
 * Security Event Severity & Status
 */
export type SecuritySeverity = 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type SecurityEventStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED' | 'IGNORED';

export interface SecurityEvent {
  id: string;
  type:
    | 'LOGIN_SUCCESS'
    | 'LOGIN_FAILED'
    | 'MULTIPLE_LOGIN_FAILURE'
    | 'PASSWORD_CHANGED'
    | 'EMAIL_CHANGED'
    | 'PHONE_CHANGED'
    | 'NEW_DEVICE'
    | 'SESSION_REVOKED'
    | 'ROLE_CHANGED'
    | 'PERMISSION_CHANGED'
    | 'PRIVILEGE_ESCALATION_ATTEMPT'
    | 'WALLET_ADJUSTMENT'
    | 'REFUND_EXECUTED'
    | 'PROVIDER_CREDENTIAL_UPDATED'
    | 'SUSPICIOUS_ACTIVITY'
    | 'API_ACCESS_DENIED'
    | 'RATE_LIMITED'
    | 'SECURITY_POLICY_CHANGED';
  severity: SecuritySeverity;
  status: SecurityEventStatus;
  userId?: string;
  actorEmail?: string;
  actorRole?: UserRole;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  description: string;
  metadata?: Record<string, any>;
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

/**
 * Immutable Audit Log
 */
export interface AuditLog {
  id: string;
  actorUserId: string;
  actorName?: string;
  actorEmail?: string;
  actorRole: UserRole;
  action: string;
  resource: string;
  resourceId?: string;
  status: 'SUCCESS' | 'FAILURE' | 'DENIED' | 'WARNING';
  ipAddress?: string;
  userAgent?: string;
  requestId: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

/**
 * Role Assignment History
 */
export interface RoleAssignmentRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  assignedRole: UserRole;
  previousRole?: UserRole;
  actorUserId: string;
  actorEmail: string;
  reason?: string;
  assignedAt: string;
}
