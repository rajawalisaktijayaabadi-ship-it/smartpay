import React from 'react';
import {
  Menu,
  Search,
  Bot,
  PlusCircle,
  Sun,
  Moon,
  Laptop,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { UserRole, ROLE_LABELS } from '../../constants/roles';
import { formatRupiah } from '../../utils/formatting/currency';
import { UserMenu } from './UserMenu';
import { NotificationCenter } from './NotificationCenter';
import { useTheme } from '../../context/ThemeContext';
import { Badge } from '../ui/badge';

export interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  walletBalance: number;
  onToggleSidebar: () => void;
  onOpenAiAssistant: () => void;
  onOpenGlobalSearch?: () => void;
  onOpenTopUp?: () => void;
  onNavigate?: (href: string) => void;
}

export function Header({
  currentRole,
  onRoleChange,
  walletBalance,
  onToggleSidebar,
  onOpenAiAssistant,
  onOpenGlobalSearch,
  onOpenTopUp,
  onNavigate,
}: HeaderProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 transition-colors safe-area-pt">
      <div className="h-16 px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 max-w-[1600px] mx-auto">
        {/* Left Section: Mobile Menu Trigger & Environment Badge */}
        <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-2 -ml-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
            aria-label="Buka Menu Navigasi"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Environment Indicator Badge */}
          <div className="flex items-center gap-1.5">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-[11px] font-mono font-bold tracking-wider text-slate-700 dark:text-slate-300 hidden xs:inline uppercase">
              SANDBOX
            </span>
          </div>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          {/* Global Search Bar / Button Trigger */}
          {onOpenGlobalSearch && (
            <button
              type="button"
              onClick={onOpenGlobalSearch}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-slate-900 hover:bg-slate-200/80 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 text-xs transition-colors cursor-pointer border border-slate-200/80 dark:border-slate-800"
              aria-label="Pencarian Global (Cmd+K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline font-normal">Cari transaksi, produk, atau bantuan...</span>
              <span className="inline md:hidden font-normal">Cari...</span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-400 bg-white dark:bg-slate-950 rounded border border-slate-200 dark:border-slate-700 ml-2">
                ⌘K
              </kbd>
            </button>
          )}
        </div>

        {/* Right Section: Controls, Wallet, Notifications, Theme, User */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Smart AI Quick Button */}
          <button
            type="button"
            onClick={onOpenAiAssistant}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold transition-all shadow-xs cursor-pointer"
            aria-label="Tanya Smart AI"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span className="hidden sm:inline">Smart AI</span>
          </button>

          {/* Live Wallet Balance Pill */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs">
            <span className="text-slate-400 text-[11px]">Saldo:</span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {formatRupiah(walletBalance)}
            </span>
            {onOpenTopUp && (
              <button
                type="button"
                onClick={onOpenTopUp}
                className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 p-0.5 rounded cursor-pointer"
                title="Isi Saldo Dompet"
                aria-label="Isi Saldo"
              >
                <PlusCircle className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Ganti Mode Tema (Terang/Gelap)"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          {/* Notification Center */}
          <NotificationCenter onNavigate={onNavigate} />

          {/* User Menu & Role Switcher */}
          <UserMenu
            currentRole={currentRole}
            onRoleChange={onRoleChange}
            onNavigate={onNavigate}
          />
        </div>
      </div>
    </header>
  );
}
