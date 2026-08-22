import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { ALL_PERMISSIONS } from '../../constants/permissions';
import { RoleDefinition, PermissionKey } from '../../types/security';
import { Shield, ShieldAlert, Key, Check, AlertTriangle } from 'lucide-react';
import { UserRole } from '../../constants/roles';

interface RolePermissionEditorProps {
  isOpen: boolean;
  onClose: () => void;
  role: RoleDefinition | null;
  currentPermissions: PermissionKey[];
  onSave: (roleKey: UserRole, updatedPermissions: PermissionKey[]) => Promise<void>;
  isLoading?: boolean;
}

export function RolePermissionEditor({
  isOpen,
  onClose,
  role,
  currentPermissions,
  onSave,
  isLoading = false,
}: RolePermissionEditorProps) {
  const [selectedPermissions, setSelectedPermissions] = useState<Set<PermissionKey>>(new Set());
  const [activeTab, setActiveTab] = useState<string>('all');
  const [showConfirmation, setShowConfirmation] = useState(false);

  useEffect(() => {
    if (role && currentPermissions) {
      setSelectedPermissions(new Set(currentPermissions));
      setShowConfirmation(false);
    }
  }, [role, currentPermissions, isOpen]);

  if (!role) return null;

  const togglePermission = (key: PermissionKey) => {
    if (role.key === UserRole.SUPER_ADMIN) return; // Super admin always has all
    const updated = new Set(selectedPermissions);
    if (updated.has(key)) {
      updated.delete(key);
    } else {
      updated.add(key);
    }
    setSelectedPermissions(updated);
  };

  const handleSaveClick = async () => {
    if (!showConfirmation && role.isSystem) {
      setShowConfirmation(true);
      return;
    }
    await onSave(role.key, Array.from(selectedPermissions));
    onClose();
  };

  const categories = [
    { id: 'all', label: 'Semua' },
    { id: 'users', label: 'Pengguna' },
    { id: 'roles', label: 'Roles' },
    { id: 'transactions', label: 'Transaksi' },
    { id: 'wallets', label: 'Dompet' },
    { id: 'finance', label: 'Finansial' },
    { id: 'providers', label: 'Providers' },
    { id: 'security', label: 'Keamanan' },
    { id: 'audit', label: 'Audit' },
  ];

  const displayedPerms = ALL_PERMISSIONS.filter(
    (p) => activeTab === 'all' || p.category === activeTab
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isLoading) onClose();
      }}
      title={`Konfigurasi Hak Akses: ${role.name}`}
      description={`Atur granular permission untuk role ${role.key} (Hierarki Lvl ${role.hierarchyLevel})`}
      maxWidth="lg"
    >
      <div className="space-y-4 text-left">
        {/* Role Header Banner */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                {role.name}
              </div>
              <div className="text-[11px] text-slate-500 font-mono">{role.key}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {selectedPermissions.size} / {ALL_PERMISSIONS.length} Diberikan
            </span>
          </div>
        </div>

        {/* Confirmation Step if modifying system role */}
        {showConfirmation && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs space-y-1.5 animate-in fade-in">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Konfirmasi Perubahan Kebijakan Hak Akses
            </div>
            <p>
              Anda akan memperbarui <span className="font-mono font-bold">{selectedPermissions.size}</span> izin untuk role <span className="font-bold">{role.name}</span>. Perubahan ini akan segera berlaku secara realtime dan dicatat pada Security Audit Trail.
            </p>
          </div>
        )}

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100 dark:border-slate-800">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveTab(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === cat.id
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Permissions Checklist List */}
        <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
          {displayedPerms.map((perm) => {
            const isChecked =
              role.key === UserRole.SUPER_ADMIN || selectedPermissions.has(perm.key);

            return (
              <label
                key={perm.key}
                className={`flex items-start gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isChecked
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/80'
                    : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={role.key === UserRole.SUPER_ADMIN}
                  onChange={() => togglePermission(perm.key)}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {perm.name}
                    </span>
                    {perm.isDangerous && (
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.2 rounded border border-rose-200 dark:border-rose-800">
                        <ShieldAlert className="w-2.5 h-2.5" />
                        Kritis
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <code className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400">
                      {perm.key}
                    </code>
                    <span className="text-[11px] text-slate-400 truncate">{perm.description}</span>
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            Batal
          </Button>
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-500 text-white"
            onClick={handleSaveClick}
            isLoading={isLoading}
            leftIcon={<Key className="w-4 h-4" />}
          >
            {showConfirmation ? 'Konfirmasi & Simpan Izin' : 'Tinjau & Simpan'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
