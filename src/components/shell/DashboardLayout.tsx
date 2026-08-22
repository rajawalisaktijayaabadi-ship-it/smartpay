import React from 'react';
import { UserRole } from '../../constants/roles';
import { AppShell, AppShellProps } from './AppShell';
import { PageHeader, PageHeaderProps } from './PageHeader';
import { ResponsiveContainer } from './ResponsiveContainer';

export interface DashboardLayoutProps extends Omit<AppShellProps, 'children'> {
  title?: string;
  description?: string;
  pageHeaderActions?: React.ReactNode;
  pageHeaderTabs?: PageHeaderProps['tabs'];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  statusBadge?: React.ReactNode;
  containerVariant?: 'constrained' | 'fluid' | 'wide' | 'full';
  children: React.ReactNode;
}

export function DashboardLayout({
  title,
  description,
  pageHeaderActions,
  pageHeaderTabs,
  activeTab,
  onTabChange,
  statusBadge,
  containerVariant = 'wide',
  children,
  ...shellProps
}: DashboardLayoutProps) {
  return (
    <AppShell {...shellProps}>
      <ResponsiveContainer variant={containerVariant} noPadding>
        {title && (
          <PageHeader
            title={title}
            description={description}
            currentRoute={shellProps.currentRoute}
            onNavigate={shellProps.onNavigate}
            actions={pageHeaderActions}
            tabs={pageHeaderTabs}
            activeTab={activeTab}
            onTabChange={onTabChange}
            statusBadge={statusBadge}
          />
        )}
        {children}
      </ResponsiveContainer>
    </AppShell>
  );
}
