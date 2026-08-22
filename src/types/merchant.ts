import { BaseEntity } from './common';

export interface Merchant extends BaseEntity {
  userId: string;
  businessName: string;
  businessType: 'INDIVIDUAL' | 'PT' | 'CV' | 'UD';
  taxNumber?: string;
  settlementBank: string;
  settlementAccountNumber: string;
  settlementAccountHolder: string;
  sandboxApiKey: string;
  productionApiKey?: string;
  webhookUrl?: string;
  webhookSecret?: string;
  isKycVerified: boolean;
  status: 'ACTIVE' | 'SUSPENDED' | 'REVIEW';
}

export interface Reseller extends BaseEntity {
  userId: string;
  tier: 'SILVER' | 'GOLD' | 'PLATINUM' | 'ENTERPRISE';
  totalAgents: number;
  monthlyVolume: number;
  commissionEarned: number;
  status: 'ACTIVE' | 'INACTIVE';
}
