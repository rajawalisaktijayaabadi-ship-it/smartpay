import React, { useState } from 'react';
import { UserRole } from '../../constants/roles';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileDrawer } from './MobileDrawer';
import { BottomNavigation } from './BottomNavigation';
import { GlobalSearch } from './GlobalSearch';
import { MaintenanceBanner } from './MaintenanceBanner';
import { ToastContainer } from '../layout/ToastContainer';
import { ShellProvider, useShell } from '../../context/ShellContext';

export interface AppShellProps {
  children: React.ReactNode;
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  currentRoute: string;
  onNavigate: (route: string) => void;
  walletBalance: number;
  onOpenAiAssistant: () => void;
  onOpenTopUp?: () => void;
  showMaintenanceBanner?: boolean;
  variant?: 'customer' | 'merchant' | 'reseller' | 'admin' | 'super_admin' | 'default';
}

function AppShellContent({
  children,
  currentRole,
  onRoleChange,
  currentRoute,
  onNavigate,
  walletBalance,
  onOpenAiAssistant,
  onOpenTopUp,
  showMaintenanceBanner = false,
}: AppShellProps) {
  const {
    sidebarCollapsed,
    toggleSidebarCollapse,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    toggleMobileDrawer,
    globalSearchOpen,
    setGlobalSearchOpen,
    toggleGlobalSearch,
  } = useShell();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row antialiased selection:bg-emerald-500 selection:text-white">
      {/* Toast Notifications System */}
      <ToastContainer />

      {/* Global Command Palette / Search (Cmd+K) */}
      <GlobalSearch
        isOpen={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
        onNavigate={onNavigate}
      />

      {/* Desktop / Tablet Landscape Collapsible Sidebar */}
      <Sidebar
        currentRole={currentRole}
        currentRoute={currentRoute}
        onNavigate={onNavigate}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
      />

      {/* Mobile / Tablet Portrait Slide-in Drawer */}
      <MobileDrawer
        isOpen={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        currentRole={currentRole}
        currentRoute={currentRoute}
        onNavigate={onNavigate}
        walletBalance={walletBalance}
      />

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-6">
        {/* Optional Maintenance Alert */}
        {showMaintenanceBanner && <MaintenanceBanner />}

        {/* Universal Sticky Header */}
        <Header
          currentRole={currentRole}
          onRoleChange={onRoleChange}
          walletBalance={walletBalance}
          onToggleSidebar={toggleMobileDrawer}
          onOpenAiAssistant={onOpenAiAssistant}
          onOpenGlobalSearch={toggleGlobalSearch}
          onOpenTopUp={onOpenTopUp}
          onNavigate={onNavigate}
        />

        {/* Main Routed Page Content with Responsive Padding */}
        <main
          id="main-content"
          className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto animate-in fade-in duration-200 focus:outline-none"
        >
          {children}
        </main>
      </div>

      {/* Native Mobile Bottom Navigation (Fixed Bottom) */}
      <BottomNavigation
        currentRole={currentRole}
        currentRoute={currentRoute}
        onNavigate={onNavigate}
        onOpenDrawer={toggleMobileDrawer}
      />
    </div>
  );
}

export function AppShell(props: AppShellProps) {
  return (
    <ShellProvider>
      <AppShellContent {...props} />
    </ShellProvider>
  );
}
