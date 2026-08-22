import { UserRole } from '../constants/roles';

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  iconName: string;
  badge?: string;
  badgeVariant?: 'success' | 'warning' | 'danger' | 'info' | 'premium' | 'ai';
  roles?: UserRole[];
  permissions?: string[];
  exact?: boolean;
  description?: string;
}

export interface NavGroupConfig {
  id: string;
  title: string;
  roles?: UserRole[];
  items: NavItemConfig[];
}

export interface SearchIndexItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'NAVIGATION' | 'TRANSACTIONS' | 'SERVICES' | 'USERS' | 'HELP' | 'SETTINGS';
  href: string;
  keywords: string[];
  iconName: string;
  badge?: string;
}
