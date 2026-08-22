import React, { useState } from 'react';
import { ALL_PERMISSIONS, SYSTEM_ROLES } from '../../constants/permissions';
import { PermissionDefinition, PermissionKey } from '../../types/security';
import { UserRole } from '../../constants/roles';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Search, ShieldAlert, Check, X, Filter } from 'lucide-react';

interface PermissionMatrixProps {
  rolePermissionsMap: Record<UserRole, PermissionKey[]>;
  onTogglePermission?: (roleKey: UserRole, permissionKey: PermissionKey) => void;
  readOnly?: boolean;
}

export function PermissionMatrix({
  rolePermissionsMap,
  onTogglePermission,
  readOnly = false,
}: PermissionMatrixProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');

  const categories = [
    { id: 'all', label: 'Semua Kategori' },
    { id: 'users', label: 'Pengguna' },
    { id: 'roles', label: 'Roles & RBAC' },
    { id: 'transactions', label: 'Transaksi' },
    { id: 'wallets', label: 'Dompet & Saldo' },
    { id: 'finance', label: 'Finansial & Settlement' },
    { id: 'providers', label: 'Provider H2H' },
    { id: 'gateway', label: 'Payment Gateway' },
    { id: 'security', label: 'Keamanan & Policy' },
    { id: 'audit', label: 'Audit Log' },
    { id: 'ai', label: 'Smart AI' },
  ];

  // Filter permissions
  const filteredPermissions = ALL_PERMISSIONS.filter((perm) => {
    if (selectedCategory !== 'all' && perm.category !== selectedCategory) {
      return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        perm.name.toLowerCase().includes(q) ||
        perm.key.toLowerCase().includes(q) ||
        perm.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const displayRoles =
    selectedRoleFilter === 'all'
      ? SYSTEM_ROLES
      : SYSTEM_ROLES.filter((r) => r.key === selectedRoleFilter);

  return (
    <div className="space-y-4">
      {/* Search & Category Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1 max-w-sm">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari izin hak akses (misal: users.delete, wallet.adjust)..."
            leftIcon={<Search className="w-4 h-4 text-slate-400" />}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
            {categories.slice(0, 6).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <select
            value={selectedRoleFilter}
            onChange={(e) => setSelectedRoleFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border-none text-xs font-semibold text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="all">Semua 11 Role</option>
            {SYSTEM_ROLES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Permission Matrix Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-800/80 sticky top-0 z-10 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3 min-w-[280px] font-bold text-slate-700 dark:text-slate-300">
                Katalog Granular Permission ({filteredPermissions.length})
              </th>
              {displayRoles.map((role) => (
                <th
                  key={role.key}
                  className="px-2 py-3 text-center min-w-[90px] font-bold text-slate-700 dark:text-slate-300"
                >
                  <div className="text-[11px] leading-tight truncate">{role.name}</div>
                  <div className="text-[9px] font-mono text-slate-400 font-normal mt-0.5">
                    Lvl {role.hierarchyLevel}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredPermissions.map((perm) => {
              return (
                <tr
                  key={perm.key}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-start gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {perm.name}
                          </span>
                          {perm.isDangerous && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.2 rounded border border-rose-200 dark:border-rose-800">
                              <ShieldAlert className="w-2.5 h-2.5" />
                              Kritis
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <code className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-1 rounded">
                            {perm.key}
                          </code>
                          <span className="text-[10px] text-slate-400">{perm.description}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  {displayRoles.map((role) => {
                    const isGranted =
                      role.key === UserRole.SUPER_ADMIN ||
                      (rolePermissionsMap[role.key] &&
                        rolePermissionsMap[role.key].includes(perm.key));

                    return (
                      <td key={role.key} className="px-2 py-2.5 text-center">
                        <button
                          type="button"
                          disabled={readOnly || role.key === UserRole.SUPER_ADMIN}
                          onClick={() =>
                            onTogglePermission && onTogglePermission(role.key, perm.key)
                          }
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-lg transition-all ${
                            isGranted
                              ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold'
                              : 'bg-slate-100 dark:bg-slate-800/60 text-slate-300 dark:text-slate-600'
                          } ${
                            !readOnly && role.key !== UserRole.SUPER_ADMIN
                              ? 'cursor-pointer hover:scale-110 active:scale-95'
                              : 'cursor-default'
                          }`}
                          title={`${role.name}: ${isGranted ? 'Diberikan' : 'Ditolak'}`}
                        >
                          {isGranted ? <Check className="w-4 h-4" /> : <X className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
