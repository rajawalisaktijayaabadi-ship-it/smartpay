import React from 'react';
import { UserRole } from '../../constants/roles';
import { NAVIGATION_CONFIG } from '../../config/navigation.config';
import {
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
  ChevronLeft,
  ChevronRight,
  Shield,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Tooltip } from '../ui/tooltip';

export interface SidebarProps {
  currentRole: UserRole;
  currentRoute: string;
  onNavigate: (href: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({
  currentRole,
  currentRoute,
  onNavigate,
  isCollapsed,
  onToggleCollapse,
}: SidebarProps) {
  const getIcon = (iconName: string, isActive: boolean) => {
    const iconClass = `w-4 h-4 shrink-0 transition-colors ${
      isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'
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

  const roleGroups = NAVIGATION_CONFIG.filter((group) => {
    if (!group.roles) return true;
    return group.roles.includes(currentRole);
  });

  return (
    <aside
      className={`hidden lg:flex flex-col justify-between h-screen sticky top-0 bg-slate-950 text-white border-r border-slate-800 transition-all duration-300 ease-in-out z-30 shrink-0 select-none ${
        isCollapsed ? 'w-[76px]' : 'w-[260px]'
      }`}
    >
      <div>
        {/* Logo & Header */}
        <div
          className={`h-16 flex items-center border-b border-slate-800/80 px-4 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-black text-slate-950 text-sm shadow-md shrink-0">
              SP
            </div>
            {!isCollapsed && (
              <div className="min-w-0 transition-opacity duration-200">
                <h1 className="font-bold text-sm text-white flex items-center gap-1.5 tracking-tight">
                  SmartPay
                  <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950/90 px-1.5 py-0.2 rounded border border-emerald-800/50">
                    PRO
                  </span>
                </h1>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-medium truncate">
                  Fintech & PPOB
                </p>
              </div>
            )}
          </div>

          {/* Toggle Button */}
          {!isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
              title="Ciutkan Sidebar (Ctrl+B)"
              aria-label="Ciutkan Sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Collapsed Expand Trigger Button */}
        {isCollapsed && (
          <div className="p-2 flex justify-center border-b border-slate-900">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
              title="Perluas Sidebar"
              aria-label="Perluas Sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Grouped Navigation */}
        <div
          className={`p-3 space-y-6 overflow-y-auto max-h-[calc(100vh-145px)] scrollbar-none ${
            isCollapsed ? 'px-2' : 'px-3'
          }`}
        >
          {roleGroups.map((group) => (
            <div key={group.id} className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  {group.title}
                </div>
              )}

              {group.items.map((item) => {
                const isActive = currentRoute === item.href;
                const buttonContent = (
                  <button
                    type="button"
                    onClick={() => onNavigate(item.href)}
                    className={`group w-full flex items-center rounded-xl text-xs font-medium transition-all cursor-pointer ${
                      isCollapsed
                        ? 'justify-center p-2.5 my-1'
                        : 'justify-between px-3 py-2'
                    } ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold shadow-xs'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {getIcon(item.iconName, isActive)}
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </div>

                    {!isCollapsed && item.badge && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                          item.badgeVariant === 'ai'
                            ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                            : item.badgeVariant === 'success'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );

                if (isCollapsed) {
                  return (
                    <div key={item.id} className="flex justify-center">
                      <Tooltip content={item.label} position="right">
                        {buttonContent}
                      </Tooltip>
                    </div>
                  );
                }

                return <div key={item.id}>{buttonContent}</div>;
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/60">
        {isCollapsed ? (
          <Tooltip content="Bank Indonesia & ASPI Compliance Verified" position="right">
            <div className="flex justify-center p-2 rounded-xl bg-slate-900 border border-slate-800">
              <Shield className="w-4 h-4 text-emerald-400" />
            </div>
          </Tooltip>
        ) : (
          <div className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <div className="text-[11px] font-medium text-slate-300 truncate">
                BI & ASPI Certified
              </div>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          </div>
        )}
      </div>
    </aside>
  );
}
