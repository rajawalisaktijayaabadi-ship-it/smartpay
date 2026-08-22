import {
  KycAccountType,
  KycLevel,
  IndonesiaDocumentType,
  KycRequirementRule,
} from '../../types/kyc';

/**
 * KYC Requirement Engine
 * Fully configurable business rules engine for KYC documents and transaction limits.
 */
export class KycRequirementService {
  private static rules: KycRequirementRule[] = [
    // CUSTOMER / INDIVIDUAL
    {
      accountType: 'INDIVIDUAL',
      kycLevel: KycLevel.LEVEL_0,
      requiredDocumentTypes: [],
      description: 'Akun Dasar belum terverifikasi. Transaksi terbatas.',
      dailyTransactionLimitRp: 2_000_000,
      monthlyTransactionLimitRp: 10_000_000,
      maxWalletBalanceRp: 2_000_000,
    },
    {
      accountType: 'INDIVIDUAL',
      kycLevel: KycLevel.LEVEL_1,
      requiredDocumentTypes: ['KTP'],
      optionalDocumentTypes: ['SELFIE_WITH_ID'],
      description: 'Verifikasi Identitas e-KTP. Akses transfer & limit standar.',
      dailyTransactionLimitRp: 20_000_000,
      monthlyTransactionLimitRp: 50_000_000,
      maxWalletBalanceRp: 20_000_000,
    },
    {
      accountType: 'INDIVIDUAL',
      kycLevel: KycLevel.LEVEL_2,
      requiredDocumentTypes: ['KTP', 'SELFIE_WITH_ID', 'PROOF_OF_ADDRESS'],
      optionalDocumentTypes: ['NPWP'],
      description: 'Verifikasi Penuh Plus Domisili. Limit transaksi tinggi & penarikan instan.',
      dailyTransactionLimitRp: 100_000_000,
      monthlyTransactionLimitRp: 500_000_000,
      maxWalletBalanceRp: 100_000_000,
    },

    // AGENT
    {
      accountType: 'AGENT',
      kycLevel: KycLevel.LEVEL_1,
      requiredDocumentTypes: ['KTP', 'SELFIE_WITH_ID'],
      optionalDocumentTypes: ['NPWP'],
      description: 'Mitra Agen PPOB. Verifikasi identitas dan foto konter.',
      dailyTransactionLimitRp: 50_000_000,
      monthlyTransactionLimitRp: 250_000_000,
      maxWalletBalanceRp: 50_000_000,
    },

    // RESELLER
    {
      accountType: 'RESELLER',
      kycLevel: KycLevel.LEVEL_2,
      requiredDocumentTypes: ['KTP', 'SELFIE_WITH_ID', 'NPWP'],
      optionalDocumentTypes: ['BUSINESS_LICENSE', 'BANK_STATEMENT'],
      description: 'Master Reseller & Distribusi Saldo H2H.',
      dailyTransactionLimitRp: 500_000_000,
      monthlyTransactionLimitRp: 2_000_000_000,
      maxWalletBalanceRp: 500_000_000,
    },

    // MERCHANT / BUSINESS
    {
      accountType: 'MERCHANT',
      kycLevel: KycLevel.LEVEL_2,
      requiredDocumentTypes: ['KTP', 'SELFIE_WITH_ID', 'NPWP'],
      optionalDocumentTypes: ['BANK_STATEMENT'],
      description: 'Merchant Perorangan (QRIS Dinamis & Payment Gateway).',
      dailyTransactionLimitRp: 250_000_000,
      monthlyTransactionLimitRp: 1_000_000_000,
      maxWalletBalanceRp: 250_000_000,
    },
    {
      accountType: 'BUSINESS',
      kycLevel: KycLevel.LEVEL_3,
      requiredDocumentTypes: ['KTP', 'NPWP', 'BUSINESS_LICENSE', 'COMPANY_DEED', 'BANK_STATEMENT'],
      optionalDocumentTypes: ['PROOF_OF_ADDRESS'],
      description: 'Perusahaan Terdaftar (PT/CV). Integrasi API H2H & Settlement Khusus.',
      dailyTransactionLimitRp: 5_000_000_000,
      monthlyTransactionLimitRp: 20_000_000_000,
      maxWalletBalanceRp: 5_000_000_000,
    },
  ];

  static getRequirement(accountType: KycAccountType, kycLevel: KycLevel): KycRequirementRule {
    const match = this.rules.find(
      (r) => r.accountType === accountType && r.kycLevel === kycLevel
    );
    if (match) return match;

    // Fallback default
    return (
      this.rules.find((r) => r.accountType === accountType) ||
      this.rules[1] // Default Level 1
    );
  }

  static getRequiredDocuments(params: {
    accountType: KycAccountType;
    kycLevel: KycLevel;
  }): IndonesiaDocumentType[] {
    const req = this.getRequirement(params.accountType, params.kycLevel);
    return req.requiredDocumentTypes;
  }

  static getAllRules(): KycRequirementRule[] {
    return [...this.rules];
  }
}
