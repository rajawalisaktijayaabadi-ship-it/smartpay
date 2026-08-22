import React from 'react';
import { RoleDefinition } from '../../types/security';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Shield, Users, Key, Edit, Lock } from 'lucide-react';
import { UserRole } from '../../constants/roles';

interface RoleTableProps {
  roles: RoleDefinition[];
  userCounts: Record<UserRole, number>;
  permissionCounts: Record<UserRole, number>;
  onEditPermissions: (role: RoleDefinition) => void;
}

export function RoleTable({
  roles,
  userCounts,
  permissionCounts,
  onEditPermissions,
}: RoleTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
      <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
        <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
          <tr>
            <th className="px-4 py-3">Role & Deskripsi</th>
            <th className="px-4 py-3 text-center">Hierarki</th>
            <th className="px-4 py-3 text-center">Pengguna Aktif</th>
            <th className="px-4 py-3 text-center">Cakupan Izin</th>
            <th className="px-4 py-3 text-center">Tipe Role</th>
            <th className="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {roles.map((role) => {
            const usersCount = userCounts[role.key] || 0;
            const permsCount = permissionCounts[role.key] || 0;

            return (
              <tr
                key={role.id}
                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="px-4 py-3.5">
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>{role.name}</span>
                        <code className="text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                          {role.key}
                        </code>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {role.description}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-3.5 text-center">
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    Lvl {role.hierarchyLevel}
                  </span>
                </td>

                <td className="px-4 py-3.5 text-center">
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-700 dark:text-slate-300">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    {usersCount}
                  </span>
                </td>

                <td className="px-4 py-3.5 text-center">
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    <Key className="w-3 h-3" />
                    {permsCount} Izin
                  </span>
                </td>

                <td className="px-4 py-3.5 text-center">
                  {role.isSystem ? (
                    <Badge variant="neutral" size="sm">
                      <Lock className="w-2.5 h-2.5 mr-1" />
                      Sistem
                    </Badge>
                  ) : (
                    <Badge variant="info" size="sm">
                      Kustom
                    </Badge>
                  )}
                </td>

                <td className="px-4 py-3.5 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onEditPermissions(role)}
                    leftIcon={<Edit className="w-3.5 h-3.5" />}
                  >
                    Atur Izin
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
