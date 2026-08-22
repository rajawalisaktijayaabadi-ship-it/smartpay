import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserRole } from '../constants/roles';

export interface ShellContextType {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapse: () => void;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: (open: boolean) => void;
  toggleMobileDrawer: () => void;
  globalSearchOpen: boolean;
  setGlobalSearchOpen: (open: boolean) => void;
  toggleGlobalSearch: () => void;
  notificationOpen: boolean;
  setNotificationOpen: (open: boolean) => void;
  toggleNotification: () => void;
  systemEnvironment: 'SANDBOX' | 'PRODUCTION';
  setSystemEnvironment: (env: 'SANDBOX' | 'PRODUCTION') => void;
  systemStatus: 'OPERATIONAL' | 'DEGRADED' | 'MAINTENANCE';
  unreadNotificationCount: number;
  setUnreadNotificationCount: React.Dispatch<React.SetStateAction<number>>;
}

const ShellContext = createContext<ShellContextType | undefined>(undefined);

const SIDEBAR_COLLAPSED_KEY = 'smartpay_sidebar_collapsed';

export function ShellProvider({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      return stored === 'true';
    }
    return false;
  });

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [systemEnvironment, setSystemEnvironment] = useState<'SANDBOX' | 'PRODUCTION'>('SANDBOX');
  const [systemStatus] = useState<'OPERATIONAL' | 'DEGRADED' | 'MAINTENANCE'>('OPERATIONAL');
  const [unreadNotificationCount, setUnreadNotificationCount] = useState<number>(3);

  const setSidebarCollapsed = (collapsed: boolean) => {
    setSidebarCollapsedState(collapsed);
    if (typeof window !== 'undefined') {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    }
  };

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const toggleMobileDrawer = () => {
    setMobileDrawerOpen((prev) => !prev);
  };

  const toggleGlobalSearch = () => {
    setGlobalSearchOpen((prev) => !prev);
  };

  const toggleNotification = () => {
    setNotificationOpen((prev) => !prev);
  };

  // Keyboard shortcut listener (Cmd+K / Ctrl+K for search, Escape for closing)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (globalSearchOpen) setGlobalSearchOpen(false);
        if (mobileDrawerOpen) setMobileDrawerOpen(false);
        if (notificationOpen) setNotificationOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [globalSearchOpen, mobileDrawerOpen, notificationOpen]);

  return (
    <ShellContext.Provider
      value={{
        sidebarCollapsed,
        setSidebarCollapsed,
        toggleSidebarCollapse,
        mobileDrawerOpen,
        setMobileDrawerOpen,
        toggleMobileDrawer,
        globalSearchOpen,
        setGlobalSearchOpen,
        toggleGlobalSearch,
        notificationOpen,
        setNotificationOpen,
        toggleNotification,
        systemEnvironment,
        setSystemEnvironment,
        systemStatus,
        unreadNotificationCount,
        setUnreadNotificationCount,
      }}
    >
      {children}
    </ShellContext.Provider>
  );
}

export function useShell() {
  const context = useContext(ShellContext);
  if (!context) {
    throw new Error('useShell must be used within a ShellProvider');
  }
  return context;
}
