import React from 'react';
import { UserRole } from '../../constants/roles';
import {
  CUSTOMER_NAVIGATION,
  MERCHANT_NAVIGATION,
  RESELLER_NAVIGATION,
  ADMIN_NAVIGATION,
  NavSection,
} from './NavigationConfig';
import { Shield, Sparkles, X, LogOut, ChevronRight } from 'lucide-react';

interface SidebarProps {
  currentRole: UserRole;
  currentRoute: string;
  onNavigate: (route: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  currentRole,
  currentRoute,
  onNavigate,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  let navSections: NavSection[] = CUSTOMER_NAVIGATION;
  if (currentRole === UserRole.MERCHANT) navSections = MERCHANT_NAVIGATION;
  if (currentRole === UserRole.RESELLER) navSections = RESELLER_NAVIGATION;
  if (currentRole === UserRole.SUPER_ADMIN || currentRole === UserRole.ADMIN) navSections = ADMIN_NAVIGATION;

  const handleNavClick = (href: string) => {
    onNavigate(href);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 md:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 md:w-60 lg:w-64 bg-slate-950 text-white flex flex-col justify-between border-r border-slate-800 transition-transform duration-200 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Logo Header */}
          <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-black text-slate-950 text-sm shadow-md">
                SP
              </div>
              <div>
                <h1 className="font-bold text-sm tracking-tight text-white flex items-center gap-1">
                  SmartPay
                  <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950/80 px-1.5 py-0.2 rounded-sm border border-emerald-800/50">PRO</span>
                </h1>
                <p className="text-[10px] text-slate-400 tracking-wider uppercase font-medium">Fintech & PPOB</p>
              </div>
            </div>

            <button
              onClick={onCloseMobile}
              className="p-1 text-slate-400 hover:text-white rounded-lg md:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <div className="p-3 space-y-6 overflow-y-auto max-h-[calc(100vh-140px)]">
            {navSections.map((section, idx) => (
              <div key={idx} className="space-y-1">
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  {section.title}
                </div>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentRoute === item.href;
                  return (
                    <button
                      key={item.href}
                      onClick={() => handleNavClick(item.href)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold shadow-xs'
                          : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                        <span>{item.title}</span>
                      </div>
                      {item.badge ? (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {item.badge}
                        </span>
                      ) : isActive ? (
                        <ChevronRight className="w-3.5 h-3.5 text-emerald-400" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/60">
          <div className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <div className="text-[11px] font-medium text-slate-300">Bank Indonesia ASPI</div>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          </div>
        </div>
      </aside>
    </>
  );
}
