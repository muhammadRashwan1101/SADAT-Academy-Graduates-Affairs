import { IAcademicInfo, IPersonalInfo } from '../../../shared/types';

export interface AuthoritativeStudentData {
  studentId: string;
  nationalId: string;
  personalInfo: IPersonalInfo;
  academicInfo: IAcademicInfo;
  isEligibleForGraduation: boolean;
  holds: string[];
}

export interface IAcademicRecordsAdapter {
  fetchAuthoritativeRecord(studentId: string): Promise<AuthoritativeStudentData | null>;
  validateGraduationStatus(studentId: string): Promise<{ eligible: boolean; reason?: string }>;
}

/**
 * Mock / Development Adapter for Sadat Academy Student Information System (SIS).
 * Acts as the isolation layer as specified in architectural requirements.
 */
export class MockAcademicRecordsAdapter implements IAcademicRecordsAdapter {
  private mockDatabase: Map<string, AuthoritativeStudentData> = new Map();

  constructor() {
    this.seedMockRecords();
  }

  private seedMockRecords() {
    this.mockDatabase.set('STD-2024-001', {
      studentId: 'STD-2024-001',
      nationalId: '29901010101234',
      personalInfo: {
        fullNameAr: 'أحمد محمود إبراهيم السيد',
        fullNameEn: 'Ahmed Mahmoud Ibrahim Elsayed',
        nationalId: '29901010101234',
        birthDate: '1999-01-01',
        nationality: 'مصري',
        gender: 'male',
        phone: '01012345678',
        address: 'المعادي، القاهرة، مصر',
      },
      academicInfo: {
        faculty: 'كلية العلوم الإدارية',
        department: 'نظم المعلومات الإدارية (MIS)',
        branch: 'المقر الرئيسي - المعادي',
        studySystem: 'الساعات المعتمدة (Credit Hours)',
        enrollmentYear: 2020,
        graduationYear: 2024,
        graduationRound: 'may',
        cumulativeGpa: 3.82,
        gradeEquivalent: 'ممتاز مع مرتبة الشرف (Excellent with Honors)',
        totalCredits: 136,
      },
      isEligibleForGraduation: true,
      holds: [],
    });

    this.mockDatabase.set('STD-2024-002', {
      studentId: 'STD-2024-002',
      nationalId: '29905051234567',
      personalInfo: {
        fullNameAr: 'سارة خالد عبد الرحمن علي',
        fullNameEn: 'Sara Khaled Abdelrahman Ali',
        nationalId: '29905051234567',
        birthDate: '1999-05-05',
        nationality: 'مصرية',
        gender: 'female',
        phone: '01198765432',
        address: 'مدينة نصر، القاهرة، مصر',
      },
      academicInfo: {
        faculty: 'كلية العلوم الإدارية',
        department: 'إدارة الأعمال (Business Administration)',
        branch: 'المقر الرئيسي - المعادي',
        studySystem: 'الساعات المعتمدة (Credit Hours)',
        enrollmentYear: 2020,
        graduationYear: 2024,
        graduationRound: 'may',
        cumulativeGpa: 3.65,
        gradeEquivalent: 'جيد جداً مع مرتبة الشرف (Very Good with Honors)',
        totalCredits: 136,
      },
      isEligibleForGraduation: true,
      holds: [],
    });
  }

  async fetchAuthoritativeRecord(studentId: string): Promise<AuthoritativeStudentData | null> {
    return this.mockDatabase.get(studentId) || null;
  }

  async validateGraduationStatus(studentId: string): Promise<{ eligible: boolean; reason?: string }> {
    const record = await this.fetchAuthoritativeRecord(studentId);
    if (!record) {
      return { eligible: false, reason: 'السجل الأكاديمي غير مقيد بقاعدة البيانات المركزية' };
    }
    if (record.holds.length > 0) {
      return { eligible: false, reason: `يوجد موانع أكاديمية: ${record.holds.join(', ')}` };
    }
    if (!record.isEligibleForGraduation) {
      return { eligible: false, reason: 'متطلبات التخرج غير مكتملة لدى الكلية' };
    }
    return { eligible: true };
  }
}

