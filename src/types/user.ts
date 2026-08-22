import { BaseEntity } from './common';
import { UserRole } from '../constants/roles';

export enum KycStatus {
  UNVERIFIED = 'UNVERIFIED',
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export interface User extends BaseEntity {
  email: string;
  phone?: string;
  fullName: string;
  role: UserRole;
  kycStatus: KycStatus;
  isActive: boolean;
  avatarUrl?: string;
  merchantId?: string;
  resellerId?: string;
}

export interface UserProfile extends User {
  identityNumber?: string;
  address?: string;
  businessName?: string;
  pinSet: boolean;
  twoFactorEnabled: boolean;
}
