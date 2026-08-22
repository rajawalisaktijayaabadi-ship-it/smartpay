import React from 'react';
import { Breadcrumb, BreadcrumbItem } from './Breadcrumb';
import { Badge } from '../ui/badge';

export interface PageHeaderTab {
  id: string;
  label: string;
  count?: number;
  badge?: string;
}

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  currentRoute?: string;
  onNavigate?: (href: string) => void;
  actions?: React.ReactNode;
  statusBadge?: React.ReactNode;
  tabs?: PageHeaderTab[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  className?: string;
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  currentRoute,
  onNavigate,
  actions,
  statusBadge,
  tabs,
  activeTab,
  onTabChange,
  className = '',
}: PageHeaderProps) {
  return (
    <div className={`space-y-4 mb-6 ${className}`}>
      {/* Optional Breadcrumbs */}
      {(breadcrumbs || currentRoute) && (
        <Breadcrumb
          items={breadcrumbs}
          currentRoute={currentRoute}
          onNavigate={onNavigate}
        />
      )}

      {/* Main Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {title}
            </h1>
            {statusBadge}
          </div>
          {description && (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {/* Action Buttons Area */}
        {actions && (
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 flex-wrap">
            {actions}
          </div>
        )}
      </div>

      {/* Optional Tabs Bar */}
      {tabs && tabs.length > 0 && (
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto scrollbar-none pt-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange && onTabChange(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
                {tab.badge && (
                  <Badge size="sm" variant="ai">
                    {tab.badge}
                  </Badge>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
