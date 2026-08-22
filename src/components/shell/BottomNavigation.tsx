import React from 'react';
import { UserRole } from '../../constants/roles';
import {
  LayoutDashboard,
  Wallet,
  Zap,
  Bot,
  History,
  Store,
  Award,
  Server,
  Menu,
} from 'lucide-react';

export interface BottomNavigationProps {
  currentRole: UserRole;
  currentRoute: string;
  onNavigate: (route: string) => void;
  onOpenDrawer?: () => void;
}

export function BottomNavigation({
  currentRole,
  currentRoute,
  onNavigate,
  onOpenDrawer,
}: BottomNavigationProps) {
  const getNavItems = () => {
    if (currentRole === UserRole.MERCHANT) {
      return [
        { id: 'merch_home', label: 'Ringkasan', href: '/merchant', icon: Store },
        { id: 'merch_pay', label: 'Transaksi', href: '/merchant/payments', icon: History },
        { id: 'merch_link', label: 'Links', href: '/merchant/payment-links', icon: Zap },
        { id: 'merch_ai', label: 'Smart AI', href: '/customer/ai-assistant', icon: Bot, isAi: true },
      ];
    }
    if (currentRole === UserRole.RESELLER) {
      return [
        { id: 'res_home', label: 'Reseller', href: '/reseller', icon: Award },
        { id: 'res_agents', label: 'Agen', href: '/reseller/agents', icon: Store },
        { id: 'res_comm', label: 'Komisi', href: '/reseller/commissions', icon: Wallet },
        { id: 'res_ai', label: 'Smart AI', href: '/customer/ai-assistant', icon: Bot, isAi: true },
      ];
    }
    if (currentRole === UserRole.SUPER_ADMIN || currentRole === UserRole.ADMIN) {
      return [
        { id: 'adm_home', label: 'Admin', href: '/admin', icon: LayoutDashboard },
        { id: 'adm_ledg', label: 'Ledger', href: '/admin/ledger-audit', icon: Wallet },
        { id: 'adm_prov', label: 'H2H', href: '/admin/providers', icon: Server },
        { id: 'adm_ai', label: 'Smart AI', href: '/customer/ai-assistant', icon: Bot, isAi: true },
      ];
    }

    // Default Customer Navigation (5 primary destinations)
    return [
      { id: 'cust_home', label: 'Beranda', href: '/customer', icon: LayoutDashboard },
      { id: 'cust_wallet', label: 'Dompet', href: '/customer/wallet', icon: Wallet },
      { id: 'cust_ppob', label: 'PPOB', href: '/customer/ppob', icon: Zap },
      { id: 'cust_trx', label: 'Riwayat', href: '/customer/transactions', icon: History },
      { id: 'cust_ai', label: 'Smart AI', href: '/customer/ai-assistant', icon: Bot, isAi: true },
    ];
  };

  const navItems = getNavItems();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 lg:hidden bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 px-2 py-1 safe-area-pb"
      aria-label="Navigasi Bawah Mobile"
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentRoute === item.href;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.href)}
              className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-1.5 rounded-xl transition-all select-none cursor-pointer ${
                isActive
                  ? item.isAi
                    ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105'
                    : 'text-emerald-600 dark:text-emerald-400 font-bold scale-105'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5 mb-0.5 shrink-0" />
                {item.isAi && (
                  <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
                )}
              </div>
              <span className="text-[10px] tracking-tight whitespace-nowrap leading-none">
                {item.label}
              </span>
            </button>
          );
        })}

        {/* More Drawer Trigger on Mobile */}
        {onOpenDrawer && (
          <button
            type="button"
            onClick={onOpenDrawer}
            className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 px-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
            aria-label="Buka Menu Lengkap"
          >
            <Menu className="w-5 h-5 mb-0.5 shrink-0" />
            <span className="text-[10px] tracking-tight whitespace-nowrap leading-none">
              Lainnya
            </span>
          </button>
        )}
      </div>
    </nav>
  );
}
