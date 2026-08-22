import { BaseEntity } from './common';
import { UserRole } from '../constants/roles';

/**
 * KYC Account Types
 */
export type KycAccountType = 'INDIVIDUAL' | 'AGENT' | 'RESELLER' | 'MERCHANT' | 'BUSINESS';

/**
 * KYC Levels (Configurable verification depth)
 */
export enum KycLevel {
  LEVEL_0 = 'LEVEL_0', // Unverified / Basic
  LEVEL_1 = 'LEVEL_1', // Basic Identity (e.g., KTP / Passport)
  LEVEL_2 = 'LEVEL_2', // Enhanced Verification (Selfie + Proof of Address)
  LEVEL_3 = 'LEVEL_3', // Business / Enhanced Due Diligence (NPWP, NIB/SIUP, Akta)
}

export const KYC_LEVEL_LABELS: Record<KycLevel, string> = {
  [KycLevel.LEVEL_0]: 'Level 0 — Akun Standar (Unverified)',
  [KycLevel.LEVEL_1]: 'Level 1 — Identitas Dasar (KTP/Paspor)',
  [KycLevel.LEVEL_2]: 'Level 2 — Terverifikasi Penuh (Selfie & Alamat)',
  [KycLevel.LEVEL_3]: 'Level 3 — Enterprise & Merchant Bisnis',
};

/**
 * KYC Application Status
 */
export enum KycApplicationStatus {
  NOT_STARTED = 'NOT_STARTED',
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  NEEDS_CORRECTION = 'NEEDS_CORRECTION',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  EXPIRED = 'EXPIRED',
  SUSPENDED = 'SUSPENDED',
}

/**
 * Indonesian Document Types
 */
export type IndonesiaDocumentType =
  | 'KTP'
  | 'NPWP'
  | 'SIM'
  | 'PASPOR'
  | 'KITAS'
  | 'SELFIE_WITH_ID'
  | 'PROOF_OF_ADDRESS'
  | 'BUSINESS_LICENSE' // NIB / SIUP
  | 'COMPANY_DEED' // Akta Pendirian
  | 'BANK_STATEMENT'
  | 'OTHER';

export const DOCUMENT_TYPE_LABELS: Record<IndonesiaDocumentType, string> = {
  KTP: 'Kartu Tanda Penduduk (e-KTP)',
  NPWP: 'Nomor Pokok Wajib Pajak (NPWP)',
  SIM: 'Surat Izin Mengemudi (SIM)',
  PASPOR: 'Paspor RI / Internasional',
  KITAS: 'Kartu Izin Tinggal Terbatas (KITAS)',
  SELFIE_WITH_ID: 'Foto Selfie Memegang e-KTP',
  PROOF_OF_ADDRESS: 'Bukti Domisili / Rekening Utilitas',
  BUSINESS_LICENSE: 'Nomor Induk Berusaha (NIB / SIUP)',
  COMPANY_DEED: 'Akta Perusahaan & SK Kemenkumham',
  BANK_STATEMENT: 'Rekening Koran / Bukti Kepemilikan Rekening',
  OTHER: 'Dokumen Pendukung Lainnya',
};

/**
 * Document Verification Status
 */
export type DocumentStatus =
  | 'UPLOADED'
  | 'PENDING_SCAN'
  | 'SCAN_FAILED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'REPLACED';

/**
 * KYC Document Entity
 */
export interface KycDocument extends BaseEntity {
  kycProfileId: string;
  userId: string;
  documentType: IndonesiaDocumentType;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storagePath: string; // private bucket path
  version: number;
  status: DocumentStatus;
  rejectionReason?: string;
  notes?: string;
  extractedData?: Record<string, any>; // OCR extraction
  signedUrl?: string;
  signedUrlExpiresAt?: string;
  verifiedAt?: string;
  rejectedAt?: string;
  expiresAt?: string;
}

/**
 * KYC Profile Entity
 */
export interface KycProfile extends BaseEntity {
  userId: string;
  applicantName: string;
  email: string;
  phone?: string;
  accountType: KycAccountType;
  kycLevel: KycLevel;
  status: KycApplicationStatus;
  
  // Sensitive Identity Fields (Masked on non-privileged access)
  nikMasked?: string;
  rawNikEncrypted?: string;
  npwpMasked?: string;
  birthPlace?: string;
  birthDate?: string;
  gender?: 'MALE' | 'FEMALE';
  nationality?: string;
  occupation?: string;
  address?: string;
  province?: string;
  city?: string;
  district?: string;
  postalCode?: string;

  // Business specific fields
  businessName?: string;
  businessType?: string;
  businessRegistrationNumber?: string;
  businessAddress?: string;

  // Workflow dates
  submittedAt?: string;
  reviewedAt?: string;
  reviewerId?: string;
  reviewerName?: string;
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReasonCode?: string;
  rejectionReasonMessage?: string;
  correctionRequestNotes?: string;
  internalReviewerNotes?: string;
  expiresAt?: string;

  // Aggregates
  documents: KycDocument[];
  riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export const REJECTION_REASONS = [
  { code: 'POOR_IMAGE_QUALITY', label: 'Foto Buram / Tidak Terbaca / Terpotong' },
  { code: 'DOCUMENT_EXPIRED', label: 'Masa Berlaku Dokumen Telah Habis' },
  { code: 'MISMATCH_IDENTITY', label: 'Data Formulir Tidak Cocok dengan Dokumen Fisik' },
  { code: 'SUSPECTED_FRAUD', label: 'Indikasi Pemalsuan Dokumen / Editan Digital' },
  { code: 'SANCTION_HIT', label: 'Terdeteksi pada Daftar Sanksi / Terduga Teroris (DTTOT)' },
  { code: 'SELFIE_LIVENESS_FAILED', label: 'Foto Selfie Tidak Jelas / Tidak Memegang Identitas' },
  { code: 'OTHER', label: 'Alasan Lainnya (Sebutkan pada catatan)' },
];

/**
 * KYC Review Record
 */
export interface KycReviewHistory extends BaseEntity {
  kycProfileId: string;
  reviewerId: string;
  reviewerName: string;
  reviewerRole: UserRole;
  action: 'REVIEW_STARTED' | 'APPROVED' | 'REJECTED' | 'NEEDS_CORRECTION' | 'DOCUMENT_APPROVED' | 'DOCUMENT_REJECTED';
  previousStatus: KycApplicationStatus;
  newStatus: KycApplicationStatus;
  reasonCode?: string;
  userVisibleMessage?: string;
  internalNote?: string;
  affectedDocumentIds?: string[];
}

/**
 * KYC Requirement Rule
 */
export interface KycRequirementRule {
  accountType: KycAccountType;
  kycLevel: KycLevel;
  requiredDocumentTypes: IndonesiaDocumentType[];
  optionalDocumentTypes?: IndonesiaDocumentType[];
  description: string;
  dailyTransactionLimitRp: number;
  monthlyTransactionLimitRp: number;
  maxWalletBalanceRp: number;
}

/**
 * AI KYC Analysis Result (Advisory Only)
 */
export interface AiKycAnalysisResult {
  confidenceScore: number; // 0 - 100
  potentialAnomalies: string[];
  mismatchedFields: {
    field: string;
    profileValue: string;
    documentExtractedValue: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
  }[];
  isOcrMatch: boolean;
  recommendation: 'PROCEED_APPROVAL' | 'MANUAL_INSPECTION_RECOMMENDED' | 'REQUEST_CORRECTION' | 'SUSPECTED_FRAUD';
  summaryText: string;
}
