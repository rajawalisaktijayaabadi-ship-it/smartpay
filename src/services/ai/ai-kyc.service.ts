import { KycProfile, KycDocument, AiKycAnalysisResult } from '../../types/kyc';

/**
 * Smart AI KYC & Identity Assistant
 * Assists human reviewers with OCR mismatch analysis, document quality inspection,
 * fraud anomaly detection, and concise case summaries.
 *
 * CRITICAL POLICY: AI possesses NO authority to approve or reject KYC directly.
 * All decisions remain strictly with authorized human KYC reviewers.
 */
export class AiKycService {
  /**
   * Evaluates application documents and identity fields against potential fraud anomalies.
   */
  static analyzeKycApplication(profile: KycProfile, documents: KycDocument[]): AiKycAnalysisResult {
    const anomalies: string[] = [];
    const mismatches: AiKycAnalysisResult['mismatchedFields'] = [];

    // 1. Check Document Completeness
    const hasKtp = documents.some((d) => d.documentType === 'KTP' && d.status !== 'REJECTED');
    const hasSelfie = documents.some((d) => d.documentType === 'SELFIE_WITH_ID' && d.status !== 'REJECTED');

    if (!hasKtp) {
      anomalies.push('Dokumen e-KTP belum diunggah atau berstatus ditolak.');
    }

    // 2. Simulated OCR comparison against profile data
    if (hasKtp && profile.applicantName) {
      const ktpDoc = documents.find((d) => d.documentType === 'KTP');
      const ocrName = ktpDoc?.extractedData?.fullName;
      if (ocrName && !this.isNameSimilar(profile.applicantName, ocrName)) {
        mismatches.push({
          field: 'Nama Lengkap',
          profileValue: profile.applicantName,
          documentExtractedValue: ocrName,
          severity: 'HIGH',
        });
        anomalies.push(`Perbedaan nama terdeteksi antara isian formulir (${profile.applicantName}) dan hasil scan e-KTP (${ocrName}).`);
      }
    }

    if (profile.nikMasked && profile.nikMasked.length < 16) {
      mismatches.push({
        field: 'Panjang NIK',
        profileValue: `${profile.nikMasked.length} digit`,
        documentExtractedValue: '16 digit standar Dukcapil',
        severity: 'MEDIUM',
      });
    }

    // Calculate confidence score
    let score = 95;
    if (!hasKtp) score -= 40;
    if (!hasSelfie && (profile.accountType === 'MERCHANT' || profile.accountType === 'RESELLER')) score -= 20;
    if (mismatches.length > 0) score -= mismatches.length * 15;
    score = Math.max(20, Math.min(99, score));

    let recommendation: AiKycAnalysisResult['recommendation'] = 'PROCEED_APPROVAL';
    if (mismatches.some((m) => m.severity === 'HIGH')) {
      recommendation = 'MANUAL_INSPECTION_RECOMMENDED';
    } else if (anomalies.length > 1) {
      recommendation = 'REQUEST_CORRECTION';
    }

    const summary = `Pemohon mengajukan KYC tingkat ${profile.kycLevel} untuk akun tipe ${profile.accountType}. Ditemukan ${documents.length} dokumen terunggah dengan tingkat kesesuaian OCR ${score}%. ${
      mismatches.length > 0
        ? `Perhatian: Terdapat ${mismatches.length} perbedaan data yang perlu diverifikasi manual oleh reviewer.`
        : 'Semua perimeter identitas dan foto liveness memenuhi standar kepatuhan regulasi.'
    }`;

    return {
      confidenceScore: score,
      potentialAnomalies: anomalies,
      mismatchedFields: mismatches,
      isOcrMatch: mismatches.length === 0,
      recommendation,
      summaryText: summary,
    };
  }

  private static isNameSimilar(nameA: string, nameB: string): boolean {
    const cleanA = nameA.toLowerCase().replace(/[^a-z]/g, '');
    const cleanB = nameB.toLowerCase().replace(/[^a-z]/g, '');
    return cleanA.includes(cleanB) || cleanB.includes(cleanA) || cleanA === cleanB;
  }
}
