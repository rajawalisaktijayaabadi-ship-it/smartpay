/**
 * Verification Engine Adapters
 * Modular abstraction layer for OCR, Face Liveness/Match, AML/Sanctions, and Manual Verification.
 */

export interface OcrResult {
  isSuccess: boolean;
  documentType: string;
  confidenceScore: number;
  extractedFields: {
    nik?: string;
    fullName?: string;
    birthPlace?: string;
    birthDate?: string;
    gender?: 'MALE' | 'FEMALE';
    address?: string;
    rtRw?: string;
    subDistrict?: string;
    district?: string;
    city?: string;
    province?: string;
    religion?: string;
    maritalStatus?: string;
    occupation?: string;
    citizenship?: string;
    validUntil?: string;
  };
  rawText?: string;
  warnings?: string[];
}

export interface FaceMatchResult {
  isMatch: boolean;
  similarityScore: number; // 0 - 100
  isLive: boolean;
  livenessConfidence: number;
  warnings?: string[];
}

export interface ComplianceAmlResult {
  isClean: boolean;
  riskScore: number; // 0 - 100
  isPep: boolean; // Politically Exposed Person
  isSanctioned: boolean;
  matchedEntities: {
    listName: string;
    matchedName: string;
    similarity: number;
  }[];
}

/**
 * Adapter Interfaces
 */
export interface DocumentOCRAdapter {
  extractData(file: File | string, documentType: string): Promise<OcrResult>;
}

export interface FaceVerificationAdapter {
  verifyFace(selfieFile: File | string, idCardFile: File | string): Promise<FaceMatchResult>;
}

export interface ComplianceCheckAdapter {
  screenIdentity(name: string, nik?: string, birthDate?: string): Promise<ComplianceAmlResult>;
}

/**
 * Standard Implementation Adapters (Ready for vendor SDK injection)
 */
export class DefaultOcrAdapter implements DocumentOCRAdapter {
  async extractData(file: File | string, documentType: string): Promise<OcrResult> {
    // Simulated high-fidelity OCR parser for demo/sandbox inspection
    return {
      isSuccess: true,
      documentType,
      confidenceScore: 94.8,
      extractedFields: {
        nik: '3273011508920002',
        fullName: 'AHMAD FAUZI PRATAMA',
        birthPlace: 'BANDUNG',
        birthDate: '1992-08-15',
        gender: 'MALE',
        address: 'JL. ASIA AFRIKA NO. 142',
        subDistrict: 'BRAGA',
        district: 'SUMUR BANDUNG',
        city: 'KOTA BANDUNG',
        province: 'JAWA BARAT',
        religion: 'ISLAM',
        maritalStatus: 'BELUM KAWIN',
        occupation: 'WIRASWASTA',
        citizenship: 'WNI',
        validUntil: 'SEUMUR HIDUP',
      },
      warnings: [],
    };
  }
}

export class DefaultFaceVerificationAdapter implements FaceVerificationAdapter {
  async verifyFace(): Promise<FaceMatchResult> {
    return {
      isMatch: true,
      similarityScore: 96.2,
      isLive: true,
      livenessConfidence: 98.4,
      warnings: [],
    };
  }
}

export class DefaultComplianceAdapter implements ComplianceCheckAdapter {
  async screenIdentity(name: string): Promise<ComplianceAmlResult> {
    const isSuspicious = name.toLowerCase().includes('sanction');
    return {
      isClean: !isSuspicious,
      riskScore: isSuspicious ? 92 : 12,
      isPep: false,
      isSanctioned: isSuspicious,
      matchedEntities: isSuspicious
        ? [{ listName: 'OFAC Sanctions List', matchedName: name, similarity: 98 }]
        : [],
    };
  }
}

export const ocrAdapter: DocumentOCRAdapter = new DefaultOcrAdapter();
export const faceVerificationAdapter: FaceVerificationAdapter = new DefaultFaceVerificationAdapter();
export const complianceAdapter: ComplianceCheckAdapter = new DefaultComplianceAdapter();
