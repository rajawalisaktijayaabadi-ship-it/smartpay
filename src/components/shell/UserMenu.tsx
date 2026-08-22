import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  Shield,
  Laptop,
  HelpCircle,
  LogOut,
  ChevronDown,
  CheckCircle2,
  Lock,
  Layers,
  Sparkles,
} from 'lucide-react';
import { UserRole, ROLE_LABELS } from '../../constants/roles';
import { Avatar } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { emitToast } from '../../hooks/use-toast';
import { useAuth } from '../../context/AuthContext';

export interface UserMenuProps {
  currentRole: UserRole;
  onRoleChange?: (role: UserRole) => void;
  userName?: string;
  userEmail?: string;
  onLogout?: () => void;
  onNavigate?: (href: string) => void;
  align?: 'left' | 'right';
}

export function UserMenu({
  currentRole,
  onRoleChange,
  userName,
  userEmail,
  onLogout,
  onNavigate,
  align = 'right',
}: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { user, logout, switchRoleDemo } = useAuth();

  const activeName = user?.fullName || userName || 'Ahmad Fauzi Pratama';
  const activeEmail = user?.email || userEmail || 'customer@gmail.com';
  const activeRole = user?.role || currentRole;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleLogoutClick = async () => {
    setIsOpen(false);
    await logout();
    if (onLogout) {
      onLogout();
    }
    if (onNavigate) {
      onNavigate('/auth/login');
    }
    emitToast({
      title: 'Sesi Diakhiri',
      description: 'Anda telah keluar dengan aman dari akun SmartPay.',
      type: 'info',
    });
  };

  const roleVariants: Record<UserRole, 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'premium' | 'ai'> = {
    [UserRole.CUSTOMER]: 'info',
    [UserRole.MERCHANT]: 'success',
    [UserRole.RESELLER]: 'warning',
    [UserRole.AGENT]: 'neutral',
    [UserRole.FINANCE]: 'neutral',
    [UserRole.OPERATIONS]: 'neutral',
    [UserRole.SUPPORT]: 'neutral',
    [UserRole.DEVELOPER]: 'ai',
    [UserRole.AUDITOR]: 'neutral',
    [UserRole.ADMIN]: 'premium',
    [UserRole.SUPER_ADMIN]: 'premium',
  };

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1 sm:p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Menu Pengguna"
      >
        <Avatar name={activeName} size="sm" status="online" />
        <div className="hidden lg:block text-left pr-1">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">
            {activeName}
          </div>
          <div className="text-[10px] text-slate-400 font-mono leading-none mt-0.5">
            {ROLE_LABELS[activeRole]}
          </div>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
      </button>

      {/* Dropdown Menu Box */}
      {isOpen && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } mt-2 w-72 origin-top-right rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xl z-50 p-2 focus:outline-none animate-in fade-in zoom-in-95 duration-100`}
          role="menu"
          aria-orientation="vertical"
        >
          {/* User Profile Header */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800 mb-1.5">
            <div className="flex items-center gap-3">
              <Avatar name={activeName} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {activeName}
                  </span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                </div>
                <div className="text-[11px] text-slate-400 truncate font-mono">{activeEmail}</div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
              <Badge variant={roleVariants[activeRole]} size="sm">
                {ROLE_LABELS[activeRole]}
              </Badge>
              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                KYC Level 2 Verified
              </span>
            </div>
          </div>

          {/* Menu Items */}
          <div className="space-y-0.5 text-xs text-slate-700 dark:text-slate-300">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                if (onNavigate) onNavigate('/profile');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <User className="w-4 h-4 text-slate-400" />
              <span>Profil Saya & Verifikasi KYC</span>
            </button>

            {/* Devices & Active Sessions */}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                if (onNavigate) onNavigate('/settings/devices');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <Laptop className="w-4 h-4 text-slate-400" />
              <span>Manajemen Sesi & Perangkat</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                if (onNavigate) onNavigate('/account/security');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <Shield className="w-4 h-4 text-slate-400" />
              <span>Pusat Keamanan, PIN & 2FA</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                if (onNavigate) onNavigate('/customer/ai-assistant');
                else emitToast({ title: 'Bantuan & FAQ', description: 'Pusat bantuan tiket kendala 24/7.', type: 'info' });
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-slate-400" />
              <span>Pusat Bantuan Smart AI 24/7</span>
            </button>
          </div>

          {/* Role Switcher in Sandbox mode */}
          {(onRoleChange || switchRoleDemo) && (
            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Ganti Role Akses (Sandbox)
              </div>
              <div className="grid grid-cols-2 gap-1 p-1">
                {[
                  { role: UserRole.CUSTOMER, label: 'Customer' },
                  { role: UserRole.MERCHANT, label: 'Merchant' },
                  { role: UserRole.RESELLER, label: 'Reseller' },
                  { role: UserRole.SUPER_ADMIN, label: 'Admin H2H' },
                ].map((item) => (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => {
                      if (onRoleChange) onRoleChange(item.role);
                      switchRoleDemo(item.role);
                      setIsOpen(false);
                    }}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-medium text-left transition-colors cursor-pointer ${
                      activeRole === item.role
                        ? 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Logout Section */}
          <div className="mt-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleLogoutClick}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-xs font-semibold text-left cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-rose-500" />
              <span>Keluar dari Akun</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
