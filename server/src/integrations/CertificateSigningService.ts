import crypto from 'crypto';

export interface SignatureMetadata {
  signatoryTitleAr: string;
  signatoryNameAr: string;
  signatoryTitleEn: string;
  signatoryNameEn: string;
  institutionSealName: string;
  issuanceTimestamp: Date;
  serialNumber: string;
  tamperProofHash: string;
  isCryptographic: boolean;
  signingAlgorithm: string;
}

export interface ICertificateSigningService {
  generateVisualSignatureBlock(params: {
    serialNumber: string;
    studentId: string;
    studentNameAr: string;
    facultyAr: string;
    graduationYear: number;
    adminId: string;
    adminName: string;
  }): Promise<SignatureMetadata>;

  verifyCertificateIntegrity(serialNumber: string, expectedHash: string, dataPayload: any): boolean;
}

/**
 * Institutional Visual & Tamper-Evident Signature Service for Sadat Academy.
 * Combines institutional visual signature block, academy stamp, and cryptographic payload hashing.
 * Designed to seamlessly plug in an HSM or PKI X.509 digital certificate in the future.
 */
export class VisualDigitalSignatureService implements ICertificateSigningService {
  async generateVisualSignatureBlock(params: {
    serialNumber: string;
    studentId: string;
    studentNameAr: string;
    facultyAr: string;
    graduationYear: number;
    adminId: string;
    adminName: string;
  }): Promise<SignatureMetadata> {
    const issuanceTimestamp = new Date();
    
    // Generate tamper-evident SHA-256 hash of core academic credential facts
    const rawPayload = `${params.serialNumber}|${params.studentId}|${params.studentNameAr}|${params.facultyAr}|${params.graduationYear}|${issuanceTimestamp.toISOString()}`;
    const tamperProofHash = crypto.createHash('sha256').update(rawPayload).digest('hex');

    return {
      signatoryTitleAr: 'مدير عام شؤون الخريجين والشهادات',
      signatoryNameAr: params.adminName || 'أ.د. عميد الكلية ورئيس الإدارة المركزية',
      signatoryTitleEn: 'Director General of Graduates Affairs & Certification',
      signatoryNameEn: 'Sadat Academy Graduation Directorate',
      institutionSealName: 'خاتم شعار الجمهورية وأكاديمية السادات للعلوم الإدارية',
      issuanceTimestamp,
      serialNumber: params.serialNumber,
      tamperProofHash,
      isCryptographic: false, // Explicitly marked as institutional visual block with cryptographic SHA-256 integrity hash
      signingAlgorithm: 'SHA256-DIGEST-SEAL-V1',
    };
  }

  verifyCertificateIntegrity(serialNumber: string, expectedHash: string, dataPayload: any): boolean {
    const rawPayload = `${serialNumber}|${dataPayload.studentId}|${dataPayload.studentNameAr}|${dataPayload.facultyAr}|${dataPayload.graduationYear}|${dataPayload.issuanceTimestamp}`;
    const calculatedHash = crypto.createHash('sha256').update(rawPayload).digest('hex');
    return calculatedHash === expectedHash;
  }
}

