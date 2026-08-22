import { BaseEntity } from './common';
import { ProviderStatus, ProviderType } from '../constants/payment-status';

export interface Provider extends BaseEntity {
  code: string;
  name: string;
  type: ProviderType;
  status: ProviderStatus;
  priority: number;
  healthStatus: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  lastHealthCheck?: string;
  balanceAlertThreshold?: number;
  currentBalance?: number;
  config?: Record<string, unknown>;
}

export interface RoutingRule extends BaseEntity {
  productCategory: string;
  primaryProviderId: string;
  backupProviderId?: string;
  failoverEnabled: boolean;
  maxRetryAttempts: number;
  timeoutSeconds: number;
  isActive: boolean;
}
