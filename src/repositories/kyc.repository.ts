import {
  KycProfile,
  KycDocument,
  KycReviewHistory,
  KycApplicationStatus,
  KycLevel,
  IndonesiaDocumentType,
} from '../types/kyc';
import { UserRole } from '../constants/roles';

export class KycRepository {
  private profiles: KycProfile[] = [
    {
      id: 'kyc_prof_01',
      userId: 'usr_cust_01',
      applicantName: 'Ahmad Fauzi Pratama',
      email: 'customer@gmail.com',
      phone: '081234567890',
      accountType: 'INDIVIDUAL',
      kycLevel: KycLevel.LEVEL_1,
      status: KycApplicationStatus.APPROVED,
      nikMasked: '3273011508920002',
      birthPlace: 'Bandung',
      birthDate: '1992-08-15',
      gender: 'MALE',
      nationality: 'Indonesia (WNI)',
      occupation: 'Karyawan Swasta',
      address: 'Jl. Asia Afrika No. 142, Braga, Sumur Bandung',
      province: 'Jawa Barat',
      city: 'Kota Bandung',
      district: 'Sumur Bandung',
      postalCode: '40111',
      submittedAt: new Date(Date.now() - 3600 * 1000 * 24 * 5).toISOString(),
      reviewedAt: new Date(Date.now() - 3600 * 1000 * 24 * 4).toISOString(),
      reviewerId: 'usr_admin_01',
      reviewerName: 'Super Administrator',
      approvedAt: new Date(Date.now() - 3600 * 1000 * 24 * 4).toISOString(),
      riskLevel: 'LOW',
      documents: [
        {
          id: 'doc_ktp_01',
          kycProfileId: 'kyc_prof_01',
          userId: 'usr_cust_01',
          documentType: 'KTP',
          fileName: 'e-ktp_ahmad_fauzi.jpg',
          fileSize: 1_240_000,
          mimeType: 'image/jpeg',
          storagePath: 'kyc/usr_cust_01/kyc_prof_01/doc_ktp_01/e-ktp_ahmad_fauzi.jpg',
          version: 1,
          status: 'APPROVED',
          signedUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
          verifiedAt: new Date(Date.now() - 3600 * 1000 * 24 * 4).toISOString(),
          extractedData: {
            nik: '3273011508920002',
            fullName: 'AHMAD FAUZI PRATAMA',
            birthPlace: 'BANDUNG',
            birthDate: '1992-08-15',
          },
          createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 5).toISOString(),
          updatedAt: new Date(Date.now() - 3600 * 1000 * 24 * 4).toISOString(),
        },
        {
          id: 'doc_selfie_01',
          kycProfileId: 'kyc_prof_01',
          userId: 'usr_cust_01',
          documentType: 'SELFIE_WITH_ID',
          fileName: 'selfie_ktp_ahmad.jpg',
          fileSize: 2_150_000,
          mimeType: 'image/jpeg',
          storagePath: 'kyc/usr_cust_01/kyc_prof_01/doc_selfie_01/selfie_ktp_ahmad.jpg',
          version: 1,
          status: 'APPROVED',
          signedUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
          verifiedAt: new Date(Date.now() - 3600 * 1000 * 24 * 4).toISOString(),
          createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 5).toISOString(),
          updatedAt: new Date(Date.now() - 3600 * 1000 * 24 * 4).toISOString(),
        },
      ],
      createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 5).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 24 * 4).toISOString(),
    },
    {
      id: 'kyc_prof_02',
      userId: 'usr_merchant_01',
      applicantName: 'Budi Santoso',
      email: 'merchant@tokoberkah.com',
      phone: '081398765432',
      accountType: 'MERCHANT',
      kycLevel: KycLevel.LEVEL_2,
      status: KycApplicationStatus.UNDER_REVIEW,
      nikMasked: '3174052011880004',
      npwpMasked: '01.345.678.9-012.000',
      birthPlace: 'Jakarta',
      birthDate: '1988-11-20',
      gender: 'MALE',
      nationality: 'Indonesia (WNI)',
      occupation: 'Pengusaha Retail',
      businessName: 'PT Berkah Digital Nusantara',
      businessType: 'Perseroan Terbatas (Retail Digital)',
      businessRegistrationNumber: 'NIB 9120003456789',
      address: 'Jl. Sudirman Kav 28, Karet Semanggi, Setiabudi',
      province: 'DKI Jakarta',
      city: 'Jakarta Selatan',
      district: 'Setiabudi',
      postalCode: '12920',
      submittedAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
      riskLevel: 'MEDIUM',
      documents: [
        {
          id: 'doc_ktp_02',
          kycProfileId: 'kyc_prof_02',
          userId: 'usr_merchant_01',
          documentType: 'KTP',
          fileName: 'ktp_budi_santoso.jpg',
          fileSize: 1_840_000,
          mimeType: 'image/jpeg',
          storagePath: 'kyc/usr_merchant_01/kyc_prof_02/doc_ktp_02/ktp_budi_santoso.jpg',
          version: 1,
          status: 'UNDER_REVIEW',
          signedUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&auto=format&fit=crop&q=80',
          createdAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
          updatedAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
        },
        {
          id: 'doc_npwp_02',
          kycProfileId: 'kyc_prof_02',
          userId: 'usr_merchant_01',
          documentType: 'NPWP',
          fileName: 'npwp_perusahaan_berkah.pdf',
          fileSize: 850_000,
          mimeType: 'application/pdf',
          storagePath: 'kyc/usr_merchant_01/kyc_prof_02/doc_npwp_02/npwp_perusahaan_berkah.pdf',
          version: 1,
          status: 'UNDER_REVIEW',
          signedUrl: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800&auto=format&fit=crop&q=80',
          createdAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
          updatedAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
        },
      ],
      createdAt: new Date(Date.now() - 3600 * 1000 * 12).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
    },
    {
      id: 'kyc_prof_03',
      userId: 'usr_reseller_01',
      applicantName: 'Dewi Lestari',
      email: 'reseller@indomedia.id',
      phone: '085211223344',
      accountType: 'RESELLER',
      kycLevel: KycLevel.LEVEL_2,
      status: KycApplicationStatus.NEEDS_CORRECTION,
      nikMasked: '3578016503950001',
      birthPlace: 'Surabaya',
      birthDate: '1995-03-25',
      gender: 'FEMALE',
      nationality: 'Indonesia (WNI)',
      occupation: 'Wiraswasta Distribusi Pulsa',
      businessName: 'CV Media Jaya Pulsa',
      address: 'Jl. Raya Darmo No. 55, Wonokromo',
      province: 'Jawa Timur',
      city: 'Kota Surabaya',
      district: 'Wonokromo',
      postalCode: '60241',
      correctionRequestNotes: 'Foto e-KTP buram dan silau pada bagian Nomor NIK. Mohon unggah ulang foto e-KTP dengan pencahayaan jelas.',
      submittedAt: new Date(Date.now() - 3600 * 1000 * 48).toISOString(),
      riskLevel: 'LOW',
      documents: [
        {
          id: 'doc_ktp_03',
          kycProfileId: 'kyc_prof_03',
          userId: 'usr_reseller_01',
          documentType: 'KTP',
          fileName: 'ktp_dewi_lestari_blur.jpg',
          fileSize: 920_000,
          mimeType: 'image/jpeg',
          storagePath: 'kyc/usr_reseller_01/kyc_prof_03/doc_ktp_03/ktp_dewi_lestari_blur.jpg',
          version: 1,
          status: 'REJECTED',
          rejectionReason: 'Foto buram dan teks NIK tidak terbaca jelas.',
          signedUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&auto=format&fit=crop&q=80',
          createdAt: new Date(Date.now() - 3600 * 1000 * 48).toISOString(),
          updatedAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
        },
      ],
      createdAt: new Date(Date.now() - 3600 * 1000 * 72).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
    },
  ];

  private reviews: KycReviewHistory[] = [
    {
      id: 'rev_01',
      kycProfileId: 'kyc_prof_01',
      reviewerId: 'usr_admin_01',
      reviewerName: 'Super Administrator',
      reviewerRole: UserRole.SUPER_ADMIN,
      action: 'APPROVED',
      previousStatus: KycApplicationStatus.UNDER_REVIEW,
      newStatus: KycApplicationStatus.APPROVED,
      userVisibleMessage: 'Identitas Anda telah berhasil diverifikasi.',
      internalNote: 'Semua data sesuai dengan register kependudukan Dukcapil. Face match 96.2%.',
      createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 24 * 4).toISOString(),
    },
    {
      id: 'rev_02',
      kycProfileId: 'kyc_prof_03',
      reviewerId: 'usr_admin_01',
      reviewerName: 'Super Administrator',
      reviewerRole: UserRole.SUPER_ADMIN,
      action: 'NEEDS_CORRECTION',
      previousStatus: KycApplicationStatus.UNDER_REVIEW,
      newStatus: KycApplicationStatus.NEEDS_CORRECTION,
      reasonCode: 'POOR_IMAGE_QUALITY',
      userVisibleMessage: 'Foto e-KTP buram dan silau pada bagian Nomor NIK. Mohon unggah ulang foto e-KTP dengan pencahayaan jelas.',
      internalNote: 'OCR confidence hanya 32% akibat pantulan cahaya flash.',
      affectedDocumentIds: ['doc_ktp_03'],
      createdAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
      updatedAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
    },
  ];

  async findByUserId(userId: string): Promise<KycProfile | null> {
    return this.profiles.find((p) => p.userId === userId) || null;
  }

  async findById(id: string): Promise<KycProfile | null> {
    return this.profiles.find((p) => p.id === id) || null;
  }

  async findMany(params?: {
    status?: KycApplicationStatus;
    search?: string;
  }): Promise<KycProfile[]> {
    let list = [...this.profiles];
    if (params?.status) {
      list = list.filter((p) => p.status === params.status);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (p) =>
          p.applicantName.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          (p.businessName && p.businessName.toLowerCase().includes(q))
      );
    }
    return list;
  }

  async save(profile: KycProfile): Promise<KycProfile> {
    const idx = this.profiles.findIndex((p) => p.id === profile.id);
    if (idx >= 0) {
      this.profiles[idx] = { ...profile, updatedAt: new Date().toISOString() };
      return this.profiles[idx];
    }
    this.profiles.unshift(profile);
    return profile;
  }

  async addDocument(kycProfileId: string, doc: KycDocument): Promise<KycDocument> {
    const profile = await this.findById(kycProfileId);
    if (!profile) throw new Error('Profil KYC tidak ditemukan.');
    
    // Check if replacing existing document of same type
    const existingIndex = profile.documents.findIndex((d) => d.documentType === doc.documentType);
    if (existingIndex >= 0) {
      profile.documents[existingIndex].status = 'REPLACED';
    }

    profile.documents.unshift(doc);
    profile.updatedAt = new Date().toISOString();
    return doc;
  }

  async addReview(review: Omit<KycReviewHistory, 'id' | 'createdAt' | 'updatedAt'>): Promise<KycReviewHistory> {
    const newReview: KycReviewHistory = {
      ...review,
      id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.reviews.unshift(newReview);
    return newReview;
  }

  async getReviewsForProfile(kycProfileId: string): Promise<KycReviewHistory[]> {
    return this.reviews.filter((r) => r.kycProfileId === kycProfileId);
  }
}

export const kycRepository = new KycRepository();
