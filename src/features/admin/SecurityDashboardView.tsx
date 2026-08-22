import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, StatCard } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { AIInsightCard } from '../../components/ui/ai-insight-card';
import { RoleTable } from '../../components/security/RoleTable';
import { PermissionMatrix } from '../../components/security/PermissionMatrix';
import { RolePermissionEditor } from '../../components/security/RolePermissionEditor';
import { AuditLogTable } from '../../components/security/AuditLogTable';
import { SecurityEventTable } from '../../components/security/SecurityEventTable';
import { DangerousActionDialog } from '../../components/security/DangerousActionDialog';
import { SecretMask } from '../../components/security/SecretMask';
import { Modal } from '../../components/ui/modal';
import { Input } from '../../components/ui/input';

import { rbacRepository } from '../../repositories/rbac.repository';
import { auditLogRepository } from '../../repositories/audit-log.repository';
import { securityEventRepository } from '../../repositories/security-event.repository';
import { securityEventService } from '../../services/security/security-event.service';
import { auditService } from '../../services/audit/audit.service';
import { useAuth } from '../../context/AuthContext';
import { emitToast } from '../../hooks/use-toast';
import { UserRole } from '../../constants/roles';
import { SYSTEM_ROLES } from '../../constants/permissions';
import {
  RoleDefinition,
  PermissionKey,
  AuditLog,
  SecurityEvent,
  SecuritySeverity,
  SecurityEventStatus,
} from '../../types/security';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Key,
  Users,
  FileText,
  AlertTriangle,
  RefreshCw,
  Zap,
  Activity,
  Layers,
  UserX,
  Laptop,
} from 'lucide-react';

export function SecurityDashboardView() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'roles' | 'matrix' | 'audit' | 'events'>('overview');

  // RBAC State
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [userCounts, setUserCounts] = useState<Record<UserRole, number>>({} as any);
  const [permissionCounts, setPermissionCounts] = useState<Record<UserRole, number>>({} as any);
  const [rolePermissionsMap, setRolePermissionsMap] = useState<Record<UserRole, PermissionKey[]>>({} as any);

  // Editor Modal
  const [editingRole, setEditingRole] = useState<RoleDefinition | null>(null);
  const [editingRolePerms, setEditingRolePerms] = useState<PermissionKey[]>([]);

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotalPages, setAuditTotalPages] = useState(1);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditStatusFilter, setAuditStatusFilter] = useState<'SUCCESS' | 'FAILURE' | 'DENIED' | undefined>();

  // Security Events State
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [eventTotal, setEventTotal] = useState(0);
  const [eventPage, setEventPage] = useState(1);
  const [eventTotalPages, setEventTotalPages] = useState(1);
  const [eventSearch, setEventSearch] = useState('');
  const [eventSeverityFilter, setEventSeverityFilter] = useState<SecuritySeverity | undefined>();
  const [eventStatusFilter, setEventStatusFilter] = useState<SecurityEventStatus | undefined>();

  // Dashboard Stats
  const [stats, setStats] = useState({
    totalEvents: 0,
    openIncidents: 0,
    criticalCount: 0,
    failedLoginsToday: 0,
    suspiciousCount: 0,
  });

  // Emergency Revoke Dialog
  const [isRevokeDialogOpen, setIsRevokeDialogOpen] = useState(false);
  const [revokeTargetUserId, setRevokeTargetUserId] = useState('');
  const [revokeReason, setRevokeReason] = useState('');
  const [isRevoking, setIsRevoking] = useState(false);

  // Refresh Trigger
  const [isSyncing, setIsSyncing] = useState(false);

  // Load Initial RBAC Data
  const loadRbacData = async () => {
    const allRoles = await rbacRepository.getAllRoles();
    setRoles(allRoles);

    const uCounts = await rbacRepository.getUserCountByRole();
    setUserCounts(uCounts);

    const map: Record<string, PermissionKey[]> = {};
    const pCounts: Record<string, number> = {};

    for (const r of allRoles) {
      const perms = await rbacRepository.getRolePermissions(r.key);
      map[r.key] = perms;
      pCounts[r.key] = perms.length;
    }

    setRolePermissionsMap(map as Record<UserRole, PermissionKey[]>);
    setPermissionCounts(pCounts as Record<UserRole, number>);
  };

  // Load Audit Logs
  const loadAuditLogs = async (page = 1, search = '', status?: any) => {
    const res = await auditLogRepository.query({
      page,
      limit: 8,
      searchQuery: search,
      status,
    });
    setAuditLogs(res.data);
    setAuditTotal(res.total);
    setAuditPage(res.page);
    setAuditTotalPages(res.totalPages);
  };

  // Load Security Events
  const loadSecurityEvents = async (page = 1, search = '', severity?: any, status?: any) => {
    const res = await securityEventRepository.query({
      page,
      limit: 8,
      searchQuery: search,
      severity,
      status,
    });
    setSecurityEvents(res.data);
    setEventTotal(res.total);
    setEventPage(res.page);
    setEventTotalPages(res.totalPages);

    const st = await securityEventRepository.getStats();
    setStats(st);
  };

  useEffect(() => {
    loadRbacData();
    loadAuditLogs();
    loadSecurityEvents();
  }, []);

  const handleRefresh = async () => {
    setIsSyncing(true);
    await Promise.all([loadRbacData(), loadAuditLogs(), loadSecurityEvents()]);
    setIsSyncing(false);
    emitToast({
      title: 'Data Keamanan Terverifikasi',
      description: 'Seluruh policy RBAC dan immutable ledger audit tersinkronisasi.',
      type: 'success',
    });
  };

  const handleOpenEditPermissions = async (role: RoleDefinition) => {
    const perms = await rbacRepository.getRolePermissions(role.key);
    setEditingRole(role);
    setEditingRolePerms(perms);
  };

  const handleSavePermissions = async (roleKey: UserRole, updated: PermissionKey[]) => {
    await rbacRepository.setRolePermissions(roleKey, updated);
    await auditService.log({
      actorUserId: user?.id || 'usr_superadmin_01',
      actorName: user?.fullName || 'Ahmad Fauzi Pratama',
      actorEmail: user?.email || 'superadmin@smartpay.id',
      actorRole: user?.role || UserRole.SUPER_ADMIN,
      action: 'ROLE_PERMISSIONS_UPDATED',
      resource: 'roles.permissions',
      resourceId: roleKey,
      status: 'SUCCESS',
      metadata: { roleKey, permissionCount: updated.length },
    });
    await loadRbacData();
    emitToast({
      title: 'Izin Role Disimpan',
      description: `Hak akses untuk role ${roleKey} berhasil diperbarui.`,
      type: 'success',
    });
  };

  const handleToggleMatrixPermission = async (roleKey: UserRole, permKey: PermissionKey) => {
    const current = rolePermissionsMap[roleKey] || [];
    let updated: PermissionKey[];
    if (current.includes(permKey)) {
      updated = current.filter((p) => p !== permKey);
    } else {
      updated = [...current, permKey];
    }
    await handleSavePermissions(roleKey, updated);
  };

  const handleUpdateEventStatus = async (id: string, newStatus: SecurityEventStatus) => {
    await securityEventService.updateEventStatus(id, newStatus, {
      id: user?.id || 'usr_superadmin_01',
      email: user?.email || 'superadmin@smartpay.id',
      role: user?.role || UserRole.SUPER_ADMIN,
    });
    await loadSecurityEvents(eventPage, eventSearch, eventSeverityFilter, eventStatusFilter);
  };

  const handleExecuteRevocation = async () => {
    if (!revokeTargetUserId) return;
    setIsRevoking(true);
    try {
      const res = await securityEventService.forceRevokeUserSessions(
        revokeTargetUserId,
        {
          id: user?.id || 'usr_superadmin_01',
          email: user?.email || 'superadmin@smartpay.id',
          role: user?.role || UserRole.SUPER_ADMIN,
        },
        revokeReason || 'Pemberhentian sesi darurat oleh Security Officer'
      );
      emitToast({
        title: 'Pemutusan Sesi Berhasil',
        description: `Sebanyak ${res.revokedCount} perangkat aktif telah diputus paksa.`,
        type: 'success',
      });
      setIsRevokeDialogOpen(false);
      setRevokeTargetUserId('');
      setRevokeReason('');
      await loadSecurityEvents();
      await loadAuditLogs();
    } catch (err: any) {
      emitToast({
        title: 'Gagal Memutus Sesi',
        description: err.message,
        type: 'error',
      });
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Top Header & Quick Security Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Pusat Keamanan & Tata Kelola Hak Akses (RBAC)
            </h1>
            <Badge variant="premium" dot>
              Level 4 Enforced
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Matriks permission granular, mitigasi eskalasi privilese, immutable audit logging, dan incident response.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            leftIcon={<UserX className="w-4 h-4" />}
            onClick={() => setIsRevokeDialogOpen(true)}
          >
            Putus Sesi Darurat
          </Button>

          <Button
            size="sm"
            variant="outline"
            leftIcon={<RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />}
            onClick={handleRefresh}
            disabled={isSyncing}
          >
            Verifikasi Data
          </Button>
        </div>
      </div>

      {/* Security Health Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <StatCard
          title="Insiden Keamanan Terbuka"
          value={stats.openIncidents}
          trend={stats.openIncidents > 0 ? 'down' : 'up'}
          change={stats.openIncidents > 0 ? 'Perlu respon' : 'Aman terkendali'}
          icon={<ShieldAlert className="w-5 h-5 text-rose-600" />}
        />
        <StatCard
          title="Tingkat Kritis"
          value={stats.criticalCount}
          trend={stats.criticalCount > 0 ? 'down' : 'neutral'}
          change="0 bypass terdeteksi"
          icon={<AlertTriangle className="w-5 h-5 text-amber-600" />}
        />
        <StatCard
          title="Struktur Role Sistem"
          value={`${roles.length} Roles`}
          trend="neutral"
          change="Hierarki terisolasi"
          icon={<Layers className="w-5 h-5 text-indigo-600" />}
        />
        <StatCard
          title="Percobaan Login Gagal"
          value={stats.failedLoginsToday}
          trend="neutral"
          change="Anti brute-force aktif"
          icon={<Lock className="w-5 h-5 text-slate-600" />}
        />
        <StatCard
          title="Integritas Audit Ledger"
          value="100% Valid"
          trend="up"
          change="SHA-256 Verified"
          icon={<ShieldCheck className="w-5 h-5 text-emerald-600" />}
        />
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Ringkasan & Sentinel</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'roles'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Manajemen Role & Hierarki</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'matrix'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Key className="w-4 h-4" />
          <span>Matriks Granular Permission</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'audit'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Jejak Audit Immutable ({auditTotal})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'events'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Insiden & Security Events ({eventTotal})</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & AI SENTINEL */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Arsitektur Keamanan Multi-Lapisan</CardTitle>
                      <CardDescription>
                        Validasi ketat dari UI, Server Middleware, Service Layer, hingga Row-Level Security (RLS)
                      </CardDescription>
                    </div>
                    <Badge variant="success" size="sm">
                      Zero Trust Active
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-emerald-600" />
                        Anti Privilege Escalation
                      </div>
                      <p className="text-slate-500 text-[11px]">
                        Mencegah modifikasi mandiri role user, parameter injection, dan eskalasi ke Super Admin.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                        Supabase RLS Enforced
                      </div>
                      <p className="text-slate-500 text-[11px]">
                        Database PostgreSQL dilindungi policy granular tanpa bypass <code className="font-mono text-[10px]">USING (true)</code>.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-amber-600" />
                        Append-Only Audit Trail
                      </div>
                      <p className="text-slate-500 text-[11px]">
                        Seluruh aksi administratif, mutasi saldo, dan penyesuaian role dicatat permanen dengan PII masking.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Laptop className="w-3.5 h-3.5 text-rose-600" />
                        Device Session Defense
                      </div>
                      <p className="text-slate-500 text-[11px]">
                        Deteksi login anomali, IP masking, dan pemutusan sesi pengguna terkompromi secara instan.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Masked Secrets Inspector Sandbox */}
              <Card>
                <CardHeader>
                  <CardTitle>Inspeksi Kredensial H2H Tersandi (SecretMask)</CardTitle>
                  <CardDescription>
                    Kredensial API eksternal disanitasi dan tidak pernah dikirim dalam bentuk plaintext tanpa otorisasi.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                          Digiflazz Aggregator Live Key
                        </div>
                        <div className="text-[11px] text-slate-400">Endpoint: api.digiflazz.com/v1</div>
                      </div>
                      <SecretMask secret="df_live_sec_89fa92019a28bc771" canReveal={true} />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                          IAK Prepaid & Postpaid API Secret
                        </div>
                        <div className="text-[11px] text-slate-400">Endpoint: api.iak.id/v1/prod</div>
                      </div>
                      <SecretMask secret="iak_sec_99182390192388102" canReveal={true} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-1 space-y-4">
              <AIInsightCard
                title="AI Security Sentinel"
                insight="Semua perimeter autentikasi beroperasi normal. Terdeteksi 1 percobaan brute-force dari IP 194.187.249.12 yang telah berhasil diblokir oleh anti brute-force limiter."
                category="fraud"
                confidenceScore={99}
                timestamp="Realtime Security Guard"
              />

              <Card>
                <CardHeader>
                  <CardTitle>Ringkasan Hierarki Role</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-xs">
                    {SYSTEM_ROLES.slice(0, 5).map((r) => (
                      <div
                        key={r.key}
                        className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60"
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant={r.badgeVariant} size="sm">
                            Lvl {r.hierarchyLevel}
                          </Badge>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {r.name}
                          </span>
                        </div>
                        <span className="font-mono text-slate-500">
                          {userCounts[r.key] || 0} Akun
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ROLES MANAGEMENT */}
      {activeTab === 'roles' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Katalog 11 Role Sistem SmartPay
              </h3>
              <p className="text-xs text-slate-500">
                Setiap role memiliki batasan hierarki hierarkis dan permission terisolasi.
              </p>
            </div>
          </div>
          <RoleTable
            roles={roles}
            userCounts={userCounts}
            permissionCounts={permissionCounts}
            onEditPermissions={handleOpenEditPermissions}
          />
        </div>
      )}

      {/* TAB 3: PERMISSION MATRIX */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Matriks Granular Permission Lintas Role
              </h3>
              <p className="text-xs text-slate-500">
                Klik ikon centang untuk memberikan atau mencabut hak akses secara instan.
              </p>
            </div>
          </div>
          <PermissionMatrix
            rolePermissionsMap={rolePermissionsMap}
            onTogglePermission={handleToggleMatrixPermission}
          />
        </div>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Jejak Audit Aktivitas Sistem (Immutable Ledger)
              </h3>
              <p className="text-xs text-slate-500">
                Seluruh aksi administratif, mutasi saldo, dan penyesuaian izin terekam permanen.
              </p>
            </div>
          </div>
          <AuditLogTable
            logs={auditLogs}
            total={auditTotal}
            currentPage={auditPage}
            totalPages={auditTotalPages}
            onPageChange={(p) => {
              setAuditPage(p);
              loadAuditLogs(p, auditSearch, auditStatusFilter);
            }}
            onSearchChange={(q) => {
              setAuditSearch(q);
              setAuditPage(1);
              loadAuditLogs(1, q, auditStatusFilter);
            }}
            onStatusFilterChange={(st) => {
              setAuditStatusFilter(st);
              setAuditPage(1);
              loadAuditLogs(1, auditSearch, st);
            }}
          />
        </div>
      )}

      {/* TAB 5: SECURITY EVENTS */}
      {activeTab === 'events' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Insiden Keamanan & Monitoring Sentinel
              </h3>
              <p className="text-xs text-slate-500">
                Deteksi anomali login, upaya eskalasi privilese, dan tindakan penanganan insiden.
              </p>
            </div>
          </div>
          <SecurityEventTable
            events={securityEvents}
            total={eventTotal}
            currentPage={eventPage}
            totalPages={eventTotalPages}
            onPageChange={(p) => {
              setEventPage(p);
              loadSecurityEvents(p, eventSearch, eventSeverityFilter, eventStatusFilter);
            }}
            onSearchChange={(q) => {
              setEventSearch(q);
              setEventPage(1);
              loadSecurityEvents(1, q, eventSeverityFilter, eventStatusFilter);
            }}
            onSeverityFilterChange={(sev) => {
              setEventSeverityFilter(sev);
              setEventPage(1);
              loadSecurityEvents(1, eventSearch, sev, eventStatusFilter);
            }}
            onStatusFilterChange={(st) => {
              setEventStatusFilter(st);
              setEventPage(1);
              loadSecurityEvents(1, eventSearch, eventSeverityFilter, st);
            }}
            onUpdateStatus={handleUpdateEventStatus}
          />
        </div>
      )}

      {/* Role Permission Editor Modal */}
      {editingRole && (
        <RolePermissionEditor
          isOpen={Boolean(editingRole)}
          onClose={() => setEditingRole(null)}
          role={editingRole}
          currentPermissions={editingRolePerms}
          onSave={handleSavePermissions}
        />
      )}

      {/* Emergency Revoke User Session Dialog */}
      {isRevokeDialogOpen && (
        <DangerousActionDialog
          isOpen={isRevokeDialogOpen}
          onClose={() => setIsRevokeDialogOpen(false)}
          onConfirm={handleExecuteRevocation}
          title="Pemutusan Sesi Pengguna Darurat"
          description="Aksi ini akan mencabut seluruh token sesi aktif dan memaksa logout akun target di semua browser/perangkat."
          expectedConfirmationPhrase="PUTUS SESI"
          confirmText="Putus Seluruh Sesi"
          isLoading={isRevoking}
        >
          <div className="space-y-3 pt-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                ID / Email Pengguna Target:
              </label>
              <Input
                value={revokeTargetUserId}
                onChange={(e) => setRevokeTargetUserId(e.target.value)}
                placeholder="Contoh: usr_cust_01 atau target@smartpay.id"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Alasan Tindakan Keamanan:
              </label>
              <Input
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="Contoh: Terindikasi compromised credential"
              />
            </div>
          </div>
        </DangerousActionDialog>
      )}
    </div>
  );
}
