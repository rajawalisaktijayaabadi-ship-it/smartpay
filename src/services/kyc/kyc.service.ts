import { kycRepository } from '../../repositories/kyc.repository';
import { userProfileRepository } from '../../repositories/user-profile.repository';
import {
  KycProfile,
  KycDocument,
  KycReviewHistory,
  KycApplicationStatus,
  KycLevel,
  IndonesiaDocumentType,
} from '../../types/kyc';
import { KycStorageService } from './kyc-storage.service';
import { KycRequirementService } from './kyc-requirement.service';
import { auditLogService } from '../audit/audit-log.service';
import { recordSecurityEvent } from '../../auth/utils/audit';
import { SecurityEventType } from '../../types/auth';
import { notificationService } from '../notification/notification.service';
import { maskNik, maskNpwp } from '../../utils/security/secret-mask';

export class KycService {
  /**
   * Retrieves or initializes KYC Profile for a user
   */
  async getKycProfile(userId: string): Promise<KycProfile> {
    let profile = await kycRepository.findByUserId(userId);
    if (!profile) {
      const userProf = await userProfileRepository.getProfile(userId);
      profile = {
        id: `kyc_prof_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        userId,
        applicantName: userProf?.fullName || 'Pengguna Baru',
        email: userProf?.email || '',
        phone: userProf?.phone || '',
        accountType: userProf?.accountType || 'INDIVIDUAL',
        kycLevel: KycLevel.LEVEL_0,
        status: KycApplicationStatus.NOT_STARTED,
        documents: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await kycRepository.save(profile);
    }

    return profile;
  }

  /**
   * Uploads and attaches a KYC Document
   */
  async uploadKycDocument(
    userId: string,
    kycProfileId: string,
    file: File,
    documentType: IndonesiaDocumentType
  ): Promise<KycDocument> {
    const documentId = `doc_${documentType.toLowerCase()}_${Date.now()}`;

    // Upload to private bucket and obtain short-lived signed URL
    const stored = await KycStorageService.uploadDocument({
      userId,
      kycProfileId,
      documentId,
      file,
    });

    const newDoc: KycDocument = {
      id: documentId,
      kycProfileId,
      userId,
      documentType,
      fileName: stored.fileName,
      fileSize: stored.fileSize,
      mimeType: stored.mimeType,
      storagePath: stored.storagePath,
      version: 1,
      status: 'UPLOADED',
      signedUrl: stored.signedUrl,
      signedUrlExpiresAt: stored.signedUrlExpiresAt,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await kycRepository.addDocument(kycProfileId, newDoc);

    await auditLogService.recordEvent({
      actorUserId: userId,
      actorRole: 'CUSTOMER',
      action: 'kyc.documents.upload',
      resourceType: 'kyc_document',
      resourceId: documentId,
      status: 'SUCCESS',
      description: `Dokumen KYC (${documentType}) berhasil diunggah ke private storage.`,
      afterState: { fileName: stored.fileName, size: stored.fileSize },
    });

    return newDoc;
  }

  /**
   * Submits complete KYC application for human review
   */
  async submitKycApplication(
    userId: string,
    kycProfileId: string,
    identityData: {
      nik?: string;
      npwp?: string;
      birthPlace?: string;
      birthDate?: string;
      gender?: 'MALE' | 'FEMALE';
      address?: string;
      province?: string;
      city?: string;
      district?: string;
      postalCode?: string;
      occupation?: string;
      businessName?: string;
      businessType?: string;
    }
  ): Promise<KycProfile> {
    const profile = await kycRepository.findById(kycProfileId);
    if (!profile) throw new Error('Profil KYC tidak ditemukan.');

    // Validate requirement completeness
    const requiredDocs = KycRequirementService.getRequiredDocuments({
      accountType: profile.accountType,
      kycLevel: KycLevel.LEVEL_1,
    });

    const uploadedDocTypes = profile.documents
      .filter((d) => d.status !== 'REJECTED')
      .map((d) => d.documentType);

    const missingDocs = requiredDocs.filter((r) => !uploadedDocTypes.includes(r));
    if (missingDocs.length > 0) {
      throw new Error(`Dokumen wajib belum lengkap: ${missingDocs.join(', ')}`);
    }

    profile.status = KycApplicationStatus.SUBMITTED;
    profile.submittedAt = new Date().toISOString();
    profile.nikMasked = identityData.nik ? maskNik(identityData.nik) : profile.nikMasked;
    profile.npwpMasked = identityData.npwp ? maskNpwp(identityData.npwp) : profile.npwpMasked;
    profile.birthPlace = identityData.birthPlace || profile.birthPlace;
    profile.birthDate = identityData.birthDate || profile.birthDate;
    profile.gender = identityData.gender || profile.gender;
    profile.address = identityData.address || profile.address;
    profile.province = identityData.province || profile.province;
    profile.city = identityData.city || profile.city;
    profile.district = identityData.district || profile.district;
    profile.postalCode = identityData.postalCode || profile.postalCode;
    profile.occupation = identityData.occupation || profile.occupation;
    profile.businessName = identityData.businessName || profile.businessName;
    profile.businessType = identityData.businessType || profile.businessType;

    // Mark documents as under review
    profile.documents.forEach((d) => {
      if (d.status === 'UPLOADED') {
        d.status = 'UNDER_REVIEW';
      }
    });

    await kycRepository.save(profile);

    // Update user profile status
    await userProfileRepository.updateProfile(userId, {
      kycStatus: KycApplicationStatus.SUBMITTED,
    });

    await auditLogService.recordEvent({
      actorUserId: userId,
      actorRole: 'CUSTOMER',
      action: 'kyc.submit',
      resourceType: 'kyc_profile',
      resourceId: kycProfileId,
      status: 'SUCCESS',
      description: 'Pengguna mengajukan permohonan verifikasi identitas (KYC).',
    });

    recordSecurityEvent({
      eventType: SecurityEventType.KYC_SUBMITTED as any,
      userId,
      success: true,
    });

    await notificationService.send({
      userId,
      type: 'KYC',
      title: 'Pengajuan KYC Diterima',
      message: 'Dokumen verifikasi identitas Anda telah masuk antrean peninjauan oleh Tim Compliance.',
      severity: 'INFO',
      channel: 'IN_APP',
    });

    return profile;
  }

  /**
   * Admin / Reviewer: List applications
   */
  async listApplications(adminUserId: string, filter?: { status?: KycApplicationStatus; search?: string }): Promise<KycProfile[]> {
    // Log access to KYC list for audit compliance
    await auditLogService.recordEvent({
      actorUserId: adminUserId,
      actorRole: 'SUPER_ADMIN',
      action: 'kyc.read_all',
      resourceType: 'kyc_management',
      resourceId: 'all',
      status: 'SUCCESS',
      description: 'Reviewer mengakses daftar pengajuan KYC.',
    });

    return kycRepository.findMany(filter);
  }

  /**
   * Admin / Reviewer: Get detailed case with review history
   */
  async getApplicationDetail(
    adminUserId: string,
    kycProfileId: string
  ): Promise<{ profile: KycProfile; reviews: KycReviewHistory[] }> {
    const profile = await kycRepository.findById(kycProfileId);
    if (!profile) throw new Error('Pengajuan KYC tidak ditemukan.');

    const reviews = await kycRepository.getReviewsForProfile(kycProfileId);

    // Log privileged KYC document view
    await auditLogService.recordEvent({
      actorUserId: adminUserId,
      actorRole: 'SUPER_ADMIN',
      action: 'kyc.read',
      resourceType: 'kyc_profile',
      resourceId: kycProfileId,
      status: 'SUCCESS',
      description: `Reviewer membuka detail aplikasi KYC untuk ${profile.applicantName}.`,
    });

    return { profile, reviews };
  }

  /**
   * Admin / Reviewer: Approve KYC
   */
  async approveApplication(
    adminUserId: string,
    adminName: string,
    kycProfileId: string,
    assignedLevel: KycLevel,
    internalNote: string
  ): Promise<KycProfile> {
    const profile = await kycRepository.findById(kycProfileId);
    if (!profile) throw new Error('Pengajuan KYC tidak ditemukan.');

    const previousStatus = profile.status;
    profile.status = KycApplicationStatus.APPROVED;
    profile.kycLevel = assignedLevel;
    profile.reviewedAt = new Date().toISOString();
    profile.approvedAt = new Date().toISOString();
    profile.reviewerId = adminUserId;
    profile.reviewerName = adminName;
    profile.internalReviewerNotes = internalNote;

    // Approve all attached valid documents
    profile.documents.forEach((d) => {
      if (d.status !== 'REJECTED') {
        d.status = 'APPROVED';
        d.verifiedAt = new Date().toISOString();
      }
    });

    await kycRepository.save(profile);

    // Update user profile
    await userProfileRepository.updateProfile(profile.userId, {
      kycStatus: KycApplicationStatus.APPROVED,
      kycLevel: assignedLevel,
    });

    // Record review timeline
    await kycRepository.addReview({
      kycProfileId,
      reviewerId: adminUserId,
      reviewerName: adminName,
      reviewerRole: 'SUPER_ADMIN' as any,
      action: 'APPROVED',
      previousStatus,
      newStatus: KycApplicationStatus.APPROVED,
      userVisibleMessage: `Selamat! Verifikasi identitas (${assignedLevel}) Anda telah disetujui.`,
      internalNote,
    });

    await auditLogService.recordEvent({
      actorUserId: adminUserId,
      actorRole: 'SUPER_ADMIN',
      action: 'kyc.approve',
      resourceType: 'kyc_profile',
      resourceId: kycProfileId,
      status: 'SUCCESS',
      description: `Reviewer menyetujui KYC pemohon ${profile.applicantName} pada tingkat ${assignedLevel}.`,
    });

    recordSecurityEvent({
      eventType: SecurityEventType.KYC_APPROVED as any,
      userId: profile.userId,
      success: true,
      details: { assignedLevel, reviewer: adminName },
    });

    await notificationService.send({
      userId: profile.userId,
      type: 'KYC',
      title: 'Verifikasi Identitas Disetujui!',
      message: `Akun Anda kini telah terverifikasi penuh pada tingkat ${assignedLevel}. Batas transaksi harian Anda telah ditingkatkan.`,
      severity: 'SUCCESS',
      channel: 'IN_APP',
    });

    return profile;
  }

  /**
   * Admin / Reviewer: Reject KYC (Requires reason code & message)
   */
  async rejectApplication(
    adminUserId: string,
    adminName: string,
    kycProfileId: string,
    reasonCode: string,
    reasonMessage: string,
    internalNote: string
  ): Promise<KycProfile> {
    if (!reasonMessage || reasonMessage.trim().length < 5) {
      throw new Error('Alasan penolakan wajib diisi secara jelas.');
    }

    const profile = await kycRepository.findById(kycProfileId);
    if (!profile) throw new Error('Pengajuan KYC tidak ditemukan.');

    const previousStatus = profile.status;
    profile.status = KycApplicationStatus.REJECTED;
    profile.reviewedAt = new Date().toISOString();
    profile.rejectedAt = new Date().toISOString();
    profile.reviewerId = adminUserId;
    profile.reviewerName = adminName;
    profile.rejectionReasonCode = reasonCode;
    profile.rejectionReasonMessage = reasonMessage;
    profile.internalReviewerNotes = internalNote;

    await kycRepository.save(profile);

    await userProfileRepository.updateProfile(profile.userId, {
      kycStatus: KycApplicationStatus.REJECTED,
    });

    await kycRepository.addReview({
      kycProfileId,
      reviewerId: adminUserId,
      reviewerName: adminName,
      reviewerRole: 'SUPER_ADMIN' as any,
      action: 'REJECTED',
      previousStatus,
      newStatus: KycApplicationStatus.REJECTED,
      reasonCode,
      userVisibleMessage: reasonMessage,
      internalNote,
    });

    await auditLogService.recordEvent({
      actorUserId: adminUserId,
      actorRole: 'SUPER_ADMIN',
      action: 'kyc.reject',
      resourceType: 'kyc_profile',
      resourceId: kycProfileId,
      status: 'WARNING',
      description: `Reviewer menolak KYC pemohon ${profile.applicantName}. Alasan: ${reasonCode}.`,
    });

    recordSecurityEvent({
      eventType: SecurityEventType.KYC_REJECTED as any,
      userId: profile.userId,
      success: false,
      details: { reasonCode },
    });

    await notificationService.send({
      userId: profile.userId,
      type: 'KYC',
      title: 'Pengajuan KYC Ditolak',
      message: `Pengajuan verifikasi Anda ditolak: ${reasonMessage}. Silakan tinjau kembali data Anda.`,
      severity: 'CRITICAL',
      channel: 'IN_APP',
    });

    return profile;
  }

  /**
   * Admin / Reviewer: Request Correction for specific documents
   */
  async requestCorrection(
    adminUserId: string,
    adminName: string,
    kycProfileId: string,
    affectedDocIds: string[],
    reasonCode: string,
    userMessage: string,
    internalNote: string
  ): Promise<KycProfile> {
    const profile = await kycRepository.findById(kycProfileId);
    if (!profile) throw new Error('Pengajuan KYC tidak ditemukan.');

    const previousStatus = profile.status;
    profile.status = KycApplicationStatus.NEEDS_CORRECTION;
    profile.reviewedAt = new Date().toISOString();
    profile.reviewerId = adminUserId;
    profile.reviewerName = adminName;
    profile.correctionRequestNotes = userMessage;
    profile.internalReviewerNotes = internalNote;

    // Mark specific documents as REJECTED so user can re-upload
    profile.documents.forEach((d) => {
      if (affectedDocIds.includes(d.id)) {
        d.status = 'REJECTED';
        d.rejectionReason = userMessage;
        d.rejectedAt = new Date().toISOString();
      }
    });

    await kycRepository.save(profile);

    await userProfileRepository.updateProfile(profile.userId, {
      kycStatus: KycApplicationStatus.NEEDS_CORRECTION,
    });

    await kycRepository.addReview({
      kycProfileId,
      reviewerId: adminUserId,
      reviewerName: adminName,
      reviewerRole: 'SUPER_ADMIN' as any,
      action: 'NEEDS_CORRECTION',
      previousStatus,
      newStatus: KycApplicationStatus.NEEDS_CORRECTION,
      reasonCode,
      userVisibleMessage: userMessage,
      internalNote,
      affectedDocumentIds: affectedDocIds,
    });

    await auditLogService.recordEvent({
      actorUserId: adminUserId,
      actorRole: 'SUPER_ADMIN',
      action: 'kyc.request_correction',
      resourceType: 'kyc_profile',
      resourceId: kycProfileId,
      status: 'WARNING',
      description: `Reviewer meminta revisi dokumen pada KYC pemohon ${profile.applicantName}.`,
    });

    await notificationService.send({
      userId: profile.userId,
      type: 'KYC',
      title: 'Permintaan Revisi Dokumen KYC',
      message: `Tim verifikasi memerlukan perbaikan dokumen: ${userMessage}. Silakan unggah dokumen baru.`,
      severity: 'WARNING',
      channel: 'IN_APP',
    });

    return profile;
  }

  /**
   * High-risk export with strict audit logging
   */
  async exportKycApplications(adminUserId: string): Promise<string> {
    const list = await kycRepository.findMany();

    // Prepare CSV with masked NIK and PII protection
    const headers = 'ID,Applicant,Email,Phone,AccountType,KycLevel,Status,SubmittedAt,ApprovedAt\n';
    const rows = list
      .map(
        (p) =>
          `"${p.id}","${p.applicantName}","${p.email}","${p.phone || ''}","${p.accountType}","${p.kycLevel}","${p.status}","${p.submittedAt || ''}","${p.approvedAt || ''}"`
      )
      .join('\n');

    await auditLogService.recordEvent({
      actorUserId: adminUserId,
      actorRole: 'SUPER_ADMIN',
      action: 'kyc.export',
      resourceType: 'kyc_data_export',
      resourceId: 'all',
      status: 'SUCCESS',
      description: `Reviewer mengekspor ${list.length} data pengajuan KYC ke format CSV.`,
    });

    return headers + rows;
  }
}

export const kycService = new KycService();
