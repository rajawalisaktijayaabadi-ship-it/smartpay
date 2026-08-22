export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  FINANCE = 'FINANCE',
  OPERATIONS = 'OPERATIONS',
  SUPPORT = 'SUPPORT',
  DEVELOPER = 'DEVELOPER',
  AUDITOR = 'AUDITOR',
  MERCHANT = 'MERCHANT',
  RESELLER = 'RESELLER',
  AGENT = 'AGENT',
  CUSTOMER = 'CUSTOMER',
}

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: 'Super Admin',
  [UserRole.ADMIN]: 'Administrator',
  [UserRole.FINANCE]: 'Finance Officer',
  [UserRole.OPERATIONS]: 'Operations Officer',
  [UserRole.SUPPORT]: 'Customer Support',
  [UserRole.DEVELOPER]: 'Developer',
  [UserRole.AUDITOR]: 'Compliance Auditor',
  [UserRole.MERCHANT]: 'Merchant Enterprise',
  [UserRole.RESELLER]: 'Master Reseller',
  [UserRole.AGENT]: 'Digital Agent',
  [UserRole.CUSTOMER]: 'End Customer',
};
