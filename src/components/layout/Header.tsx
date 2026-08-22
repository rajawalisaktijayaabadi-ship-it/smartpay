import React from 'react';
import {
  Bell,
  Search,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  Menu,
  Sun,
  Moon,
  Laptop,
} from 'lucide-react';
import { UserRole, ROLE_LABELS } from '../../constants/roles';
import { formatRupiah } from '../../utils/formatting/currency';
import { useTheme } from '../../context/ThemeContext';
import { DropdownMenu } from '../ui/dropdown-menu';
import { Avatar } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { Tooltip } from '../ui/tooltip';

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  walletBalance: number;
  onToggleSidebar: () => void;
  onOpenAiAssistant: () => void;
}

export function Header({
  currentRole,
  onRoleChange,
  walletBalance,
  onToggleSidebar,
  onOpenAiAssistant,
}: HeaderProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();

  const themeMenuItems = [
    {
      label: 'Mode Terang (Light)',
      icon: <Sun className="w-4 h-4 text-amber-500" />,
      onClick: () => setTheme('light'),
      badge: theme === 'light' ? <Badge size="sm" variant="success">Aktif</Badge> : undefined,
    },
    {
      label: 'Mode Gelap (Dark)',
      icon: <Moon className="w-4 h-4 text-indigo-400" />,
      onClick: () => setTheme('dark'),
      badge: theme === 'dark' ? <Badge size="sm" variant="success">Aktif</Badge> : undefined,
    },
    {
      label: 'Ikuti Sistem OS',
      icon: <Laptop className="w-4 h-4 text-slate-400" />,
      onClick: () => setTheme('system'),
      badge: theme === 'system' ? <Badge size="sm" variant="success">Aktif</Badge> : undefined,
    },
  ];

  const roleMenuItems = [
    {
      label: 'Pelanggan (Customer)',
      onClick: () => onRoleChange(UserRole.CUSTOMER),
      badge: currentRole === UserRole.CUSTOMER ? <Badge size="sm" variant="success">Aktif</Badge> : undefined,
    },
    {
      label: 'Merchant (QRIS & PG)',
      onClick: () => onRoleChange(UserRole.MERCHANT),
      badge: currentRole === UserRole.MERCHANT ? <Badge size="sm" variant="success">Aktif</Badge> : undefined,
    },
    {
      label: 'Reseller & Mitra Agen',
      onClick: () => onRoleChange(UserRole.RESELLER),
      badge: currentRole === UserRole.RESELLER ? <Badge size="sm" variant="success">Aktif</Badge> : undefined,
    },
    {
      label: 'Super Admin Engine',
      onClick: () => onRoleChange(UserRole.SUPER_ADMIN),
      badge: currentRole === UserRole.SUPER_ADMIN ? <Badge size="sm" variant="success">Aktif</Badge> : undefined,
    },
  ];

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 transition-colors">
      {/* Left side: Hamburger & Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 -ml-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl md:hidden cursor-pointer"
          aria-label="Buka Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <Badge variant="success" size="sm" dot>
            SANDBOX ENGINE
          </Badge>
        </div>
      </div>

      {/* Right side: Wallet, Role switcher, Theme Toggle, AI button, User Avatar */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Wallet Balance Display */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Saldo:</span>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono">
            {formatRupiah(walletBalance)}
          </span>
        </div>

        {/* AI Assistant Quick Trigger */}
        <button
          onClick={onOpenAiAssistant}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 hover:from-indigo-500/20 hover:to-pink-500/20 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold transition-all cursor-pointer shadow-xs active:scale-95"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
          <span className="hidden sm:inline">Smart AI</span>
        </button>

        {/* Theme Switcher Dropdown */}
        <DropdownMenu
          trigger={
            <div className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-700">
              {resolvedTheme === 'dark' ? (
                <Moon className="w-4 h-4 text-indigo-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
            </div>
          }
          items={themeMenuItems}
          align="end"
        />

        {/* Role Switcher for Preview Testing */}
        <DropdownMenu
          trigger={
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer border border-slate-200/50 dark:border-slate-700/50">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden md:inline">{ROLE_LABELS[currentRole]}</span>
              <span className="md:hidden font-mono text-[10px]">{currentRole.slice(0, 3)}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </div>
          }
          items={roleMenuItems}
          align="end"
        />

        {/* User Avatar */}
        <Avatar
          name={
            currentRole === UserRole.SUPER_ADMIN
              ? 'Super Admin'
              : currentRole === UserRole.MERCHANT
              ? 'Merchant Corp'
              : currentRole === UserRole.RESELLER
              ? 'Reseller Mitra'
              : 'Ahmad Fadillah'
          }
          size="sm"
          status="online"
        />
      </div>
    </header>
  );
}
