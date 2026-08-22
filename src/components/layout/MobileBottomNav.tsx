import React from 'react';
import { UserRole } from '../../constants/roles';
import { LayoutDashboard, Wallet, Zap, Bot, History, Store, Award } from 'lucide-react';

interface MobileBottomNavProps {
  currentRole: UserRole;
  currentRoute: string;
  onNavigate: (route: string) => void;
}

export function MobileBottomNav({
  currentRole,
  currentRoute,
  onNavigate,
}: MobileBottomNavProps) {
  const getNavItems = () => {
    if (currentRole === UserRole.MERCHANT) {
      return [
        { label: 'Overview', href: '/merchant', icon: Store },
        { label: 'Transaksi', href: '/merchant/payments', icon: History },
        { label: 'Links', href: '/merchant/payment-links', icon: Zap },
        { label: 'AI Assistant', href: '/customer/ai-assistant', icon: Bot },
      ];
    }
    if (currentRole === UserRole.RESELLER) {
      return [
        { label: 'Reseller', href: '/reseller', icon: Award },
        { label: 'Agen', href: '/reseller/agents', icon: Store },
        { label: 'Komisi', href: '/reseller/commissions', icon: Wallet },
        { label: 'AI Assistant', href: '/customer/ai-assistant', icon: Bot },
      ];
    }
    if (currentRole === UserRole.SUPER_ADMIN || currentRole === UserRole.ADMIN) {
      return [
        { label: 'Admin', href: '/admin', icon: LayoutDashboard },
        { label: 'Ledger', href: '/admin/ledger-audit', icon: Wallet },
        { label: 'Provider', href: '/admin/providers', icon: Zap },
        { label: 'AI Monitor', href: '/customer/ai-assistant', icon: Bot },
      ];
    }

    // Default Customer Navigation
    return [
      { label: 'Beranda', href: '/customer', icon: LayoutDashboard },
      { label: 'Dompet', href: '/customer/wallet', icon: Wallet },
      { label: 'PPOB', href: '/customer/ppob', icon: Zap },
      { label: 'Riwayat', href: '/customer/transactions', icon: History },
      { label: 'Smart AI', href: '/customer/ai-assistant', icon: Bot },
    ];
  };

  const navItems = getNavItems();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 md:hidden bg-white/95 dark:bg-slate-950/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 safe-area-pb">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentRoute === item.href;
          return (
            <button
              key={item.href}
              onClick={() => onNavigate(item.href)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all ${
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400 font-semibold scale-105'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] tracking-tight whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
