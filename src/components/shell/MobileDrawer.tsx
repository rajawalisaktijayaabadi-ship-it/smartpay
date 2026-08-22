import React, { useEffect } from 'react';
import {
  X,
  Shield,
  LogOut,
  Sparkles,
  LayoutDashboard,
  Wallet,
  Zap,
  Plane,
  History,
  Bot,
  Store,
  CreditCard,
  DollarSign,
  KeyRound,
  Webhook,
  TrendingUp,
  Award,
  Users,
  Settings,
  FileSpreadsheet,
  Server,
  Layers,
  ShieldAlert,
  HelpCircle,
  CheckCircle2,
} from 'lucide-react';
import { UserRole, ROLE_LABELS } from '../../constants/roles';
import { NAVIGATION_CONFIG } from '../../config/navigation.config';
import { Badge } from '../ui/badge';
import { Avatar } from '../ui/avatar';
import { formatRupiah } from '../../utils/formatting/currency';

export interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  currentRoute: string;
  onNavigate: (href: string) => void;
  walletBalance?: number;
  userName?: string;
  userEmail?: string;
}

export function MobileDrawer({
  isOpen,
  onClose,
  currentRole,
  currentRoute,
  onNavigate,
  walletBalance = 1750000,
  userName = 'Ahmad Fadillah',
  userEmail = 'ahmad.f@tokoberkah.com',
}: MobileDrawerProps) {
  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleNavClick = (href: string) => {
    onNavigate(href);
    onClose();
  };

  const getIcon = (iconName: string, isActive: boolean) => {
    const iconClass = `w-4 h-4 shrink-0 ${
      isActive ? 'text-emerald-400' : 'text-slate-400'
    }`;

    switch (iconName) {
      case 'LayoutDashboard':
        return <LayoutDashboard className={iconClass} />;
      case 'Wallet':
        return <Wallet className={iconClass} />;
      case 'Zap':
        return <Zap className={iconClass} />;
      case 'Plane':
        return <Plane className={iconClass} />;
      case 'History':
        return <History className={iconClass} />;
      case 'Bot':
        return <Bot className={iconClass} />;
      case 'Store':
        return <Store className={iconClass} />;
      case 'CreditCard':
        return <CreditCard className={iconClass} />;
      case 'DollarSign':
        return <DollarSign className={iconClass} />;
      case 'KeyRound':
        return <KeyRound className={iconClass} />;
      case 'Webhook':
        return <Webhook className={iconClass} />;
      case 'TrendingUp':
        return <TrendingUp className={iconClass} />;
      case 'Award':
        return <Award className={iconClass} />;
      case 'Users':
        return <Users className={iconClass} />;
      case 'Settings':
        return <Settings className={iconClass} />;
      case 'FileSpreadsheet':
        return <FileSpreadsheet className={iconClass} />;
      case 'Server':
        return <Server className={iconClass} />;
      case 'Layers':
        return <Layers className={iconClass} />;
      case 'ShieldAlert':
        return <ShieldAlert className={iconClass} />;
      default:
        return <Zap className={iconClass} />;
    }
  };

  // Filter navigation groups by active role
  const roleGroups = NAVIGATION_CONFIG.filter((group) => {
    if (!group.roles) return true;
    return group.roles.includes(currentRole);
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div className="fixed inset-y-0 left-0 w-full max-w-xs sm:max-w-sm bg-slate-950 text-white flex flex-col justify-between shadow-2xl border-r border-slate-800 animate-in slide-in-from-left duration-200 safe-area-pt safe-area-pb">
        {/* Top Header & Brand */}
        <div>
          <div className="p-4 flex items-center justify-between border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-black text-slate-950 text-sm shadow-md">
                SP
              </div>
              <div>
                <h1 className="font-bold text-sm text-white flex items-center gap-1.5">
                  SmartPay PRO
                  <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800">
                    ID
                  </span>
                </h1>
                <p className="text-[10px] text-slate-400">Fintech & PPOB Ecosystem</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 cursor-pointer"
              aria-label="Tutup Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User Quick Profile Info */}
          <div className="p-3.5 mx-3 mt-3 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
            <div className="flex items-center gap-3">
              <Avatar name={userName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-slate-200 truncate">{userName}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                </div>
                <div className="text-[10px] text-slate-400 truncate font-mono">{userEmail}</div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
              <span className="text-slate-400 text-[11px]">Saldo Aktif:</span>
              <span className="font-mono font-bold text-emerald-400">
                {formatRupiah(walletBalance)}
              </span>
            </div>
          </div>

          {/* Navigation Items */}
          <div className="p-3 space-y-5 overflow-y-auto max-h-[calc(100vh-270px)] scrollbar-none">
            {roleGroups.map((group) => (
              <div key={group.id} className="space-y-1">
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  {group.title}
                </div>
                {group.items.map((item) => {
                  const isActive = currentRoute === item.href;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.href)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold shadow-xs'
                          : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {getIcon(item.iconName, isActive)}
                        <span className="truncate">{item.label}</span>
                      </div>

                      {item.badge && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                            item.badgeVariant === 'ai'
                              ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-slate-800 bg-slate-950/90 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800/80 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 text-slate-300">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span>SLA Uptime 99.98%</span>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('/customer');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-950/40 border border-rose-900/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </div>
    </div>
  );
}
