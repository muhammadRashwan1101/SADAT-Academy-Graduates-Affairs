import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import { connectDB, disconnectDB } from '../config/db';
import { User } from '../models/User';
import { Graduate } from '../models/Graduate';
import { Company } from '../models/Company';
import { Clearance } from '../models/Clearance';
import { DocumentRecord } from '../models/Document';
import { CertificateRequest } from '../models/CertificateRequest';
import { Certificate } from '../models/Certificate';
import { DelegationRequest } from '../models/DelegationRequest';
import { CorrectionRequest } from '../models/CorrectionRequest';
import { VerificationRequest } from '../models/VerificationRequest';
import { Payment } from '../models/Payment';
import { Notification } from '../models/Notification';
import { AuditLog } from '../models/AuditLog';
import { LocalAuthenticationAdapter } from '../integrations/AuthenticationAdapter';
import { generateCertificatePdf } from '../modules/certificates/pdf.generator';
import { generateCertificateSerialNumber, generateQrCodeDataUrl } from '../utils/helpers';
import { config } from '../config/env';
import { seedExtendedData } from './seedExtended';

const authAdapter = new LocalAuthenticationAdapter();

export async function runSeed() {
  console.log('[Seed] Starting database seeding for Sadat Academy...');
  await connectDB();

  const currentDbName = mongoose.connection.name.toLowerCase();
  if (config.env === 'test' && currentDbName === 'sadat_academy_db') {
    const errMsg = '[CRITICAL SAFETY VIOLATION] Refusing to execute seed deletion on primary database "sadat_academy_db" during test execution!';
    console.error(errMsg);
    throw new Error(errMsg);
  }

  // Clear existing collections
  await Promise.all([
    User.deleteMany({}),
    Graduate.deleteMany({}),
    Company.deleteMany({}),
    Clearance.deleteMany({}),
    DocumentRecord.deleteMany({}),
    CertificateRequest.deleteMany({}),
    Certificate.deleteMany({}),
    DelegationRequest.deleteMany({}),
    CorrectionRequest.deleteMany({}),
    VerificationRequest.deleteMany({}),
    Payment.deleteMany({}),
    Notification.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  console.log('[Seed] Cleared existing data.');

  // Create sample uploaded file for document records
  const sampleDocDir = path.resolve(config.uploadDir, 'documents');
  if (!fs.existsSync(sampleDocDir)) {
    fs.mkdirSync(sampleDocDir, { recursive: true });
  }
  const sampleDocPath = path.join(sampleDocDir, 'sample-national-id.pdf');
  if (!fs.existsSync(sampleDocPath)) {
    fs.writeFileSync(sampleDocPath, '%PDF-1.4 ... Sadat Academy Sample Official Document Placeholder ...');
  }

  // 1. Create Admin Account
  const adminPasswordHash = await authAdapter.hashPassword('Admin@123456');
  const adminUser = await User.create({
    name: 'أ.د. محمد عبد المنعم - مدير شؤون الخريجين',
    email: 'admin@sadat.edu.eg',
    passwordHash: adminPasswordHash,
    role: 'admin',
    accountStatus: 'active',
  });

  // 2. Create 4 Department Reviewers
  const reviewerPasswordHash = await authAdapter.hashPassword('Reviewer@123456');

  const reviewerStudent = await User.create({
    name: 'أ. طارق عبد العزيز - مراجع شؤون الطلاب',
    email: 'reviewer.student@sadat.edu.eg',
    passwordHash: reviewerPasswordHash,
    role: 'department_reviewer',
    department: 'student_affairs',
    accountStatus: 'active',
  });

  const reviewerFinance = await User.create({
    name: 'أ. حازم القاضي - مراجع الحسابات والخزينة',
    email: 'reviewer.finance@sadat.edu.eg',
    passwordHash: reviewerPasswordHash,
    role: 'department_reviewer',
    department: 'finance',
    accountStatus: 'active',
  });

  const reviewerLibrary = await User.create({
    name: 'د. منى الشريف - مراجع المكتبة المركزية',
    email: 'reviewer.library@sadat.edu.eg',
    passwordHash: reviewerPasswordHash,
    role: 'department_reviewer',
    department: 'library',
    accountStatus: 'active',
  });

  const reviewerMilitary = await User.create({
    name: 'عقيد أ.ح / هشام راضي - إدارة التربية العسكرية',
    email: 'reviewer.military@sadat.edu.eg',
    passwordHash: reviewerPasswordHash,
    role: 'department_reviewer',
    department: 'military_education',
    accountStatus: 'active',
  });

  // 3. Create Company Account
  const companyPasswordHash = await authAdapter.hashPassword('Company@123456');
  const companyUser = await User.create({
    name: 'إدارة الموارد البشرية - فودافون مصر',
    email: 'hr@vodafone-eg.com',
    passwordHash: companyPasswordHash,
    role: 'company',
    accountStatus: 'active',
  });

  const companyRecord = await Company.create({
    userId: companyUser._id,
    companyName: 'شركة فودافون مصر للاتصالات (Vodafone Egypt)',
    registrationNumber: 'CR-10293847',
    authorizedPerson: 'أ. نادية سالم - مدير التوظيف والتحقق',
    contactEmail: 'hr@vodafone-eg.com',
    contactPhone: '0225292000',
    industry: 'الاتصالات وتكنولوجيا المعلومات',
    accountStatus: 'active',
  });

  // 4. Create Graduate Users
  const studentPasswordHash = await authAdapter.hashPassword('Student@123456');

  // Graduate 1: Ahmed (Clearance complete, has issued certificate)
  const userAhmed = await User.create({
    name: 'أحمد محمود إبراهيم السيد',
    email: 'ahmed.mahmoud@sadat.edu.eg',
    passwordHash: studentPasswordHash,
    role: 'student',
    accountStatus: 'active',
  });

  const gradAhmed = await Graduate.create({
    userId: userAhmed._id,
    studentId: 'STD-2024-001',
    nationalId: '29901010101234',
    personalInformation: {
      fullNameAr: 'أحمد محمود إبراهيم السيد',
      fullNameEn: 'Ahmed Mahmoud Ibrahim Elsayed',
      nationalId: '29901010101234',
      birthDate: '1999-01-01',
      nationality: 'مصري',
      gender: 'male',
      phone: '01012345678',
      address: 'المعادي، القاهرة، مصر',
    },
    academicInformation: {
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
    verificationStatus: 'verified',
  });

  const clearanceAhmed = await Clearance.create({
    graduateId: gradAhmed._id,
    studentId: gradAhmed.studentId,
    overallStatus: 'completed',
    completedAt: new Date(Date.now() - 30 * 24 * 3600 * 1000),
    stages: [
      {
        department: 'student_affairs',
        departmentNameAr: 'شؤون الطلاب والامتحانات',
        departmentNameEn: 'Student Affairs & Exams',
        status: 'approved',
        reviewedBy: reviewerStudent._id as any,
        reviewedByName: reviewerStudent.name,
        reviewedAt: new Date(Date.now() - 35 * 24 * 3600 * 1000).toISOString(),
        comments: 'استيفاء كافة المقررات والنجاح بمرتبة الشرف',
        auditTrail: [{
          status: 'approved',
          changedBy: reviewerStudent._id.toString(),
          changedByName: reviewerStudent.name,
          changedAt: new Date(Date.now() - 35 * 24 * 3600 * 1000).toISOString(),
          comments: 'استيفاء كافة المقررات والنجاح بمرتبة الشرف',
        }],
      },
      {
        department: 'finance',
        departmentNameAr: 'الحسابات والخزينة',
        departmentNameEn: 'Accounts & Treasury',
        status: 'approved',
        reviewedBy: reviewerFinance._id as any,
        reviewedByName: reviewerFinance.name,
        reviewedAt: new Date(Date.now() - 33 * 24 * 3600 * 1000).toISOString(),
        comments: 'سداد كامل المصروفات والرسوم الدراسية والتأمين',
        auditTrail: [{
          status: 'approved',
          changedBy: reviewerFinance._id.toString(),
          changedByName: reviewerFinance.name,
          changedAt: new Date(Date.now() - 33 * 24 * 3600 * 1000).toISOString(),
          comments: 'سداد كامل المصروفات والرسوم الدراسية والتأمين',
        }],
      },
      {
        department: 'library',
        departmentNameAr: 'المكتبة المركزية والأبحاث',
        departmentNameEn: 'Central Library & Research',
        status: 'approved',
        reviewedBy: reviewerLibrary._id as any,
        reviewedByName: reviewerLibrary.name,
        reviewedAt: new Date(Date.now() - 32 * 24 * 3600 * 1000).toISOString(),
        comments: 'لا توجد عهدة كتب أو مراجع معارة',
        auditTrail: [{
          status: 'approved',
          changedBy: reviewerLibrary._id.toString(),
          changedByName: reviewerLibrary.name,
          changedAt: new Date(Date.now() - 32 * 24 * 3600 * 1000).toISOString(),
          comments: 'لا توجد عهدة كتب أو مراجع معارة',
        }],
      },
      {
        department: 'military_education',
        departmentNameAr: 'إدارة التربية العسكرية',
        departmentNameEn: 'Military Education Directorate',
        status: 'approved',
        reviewedBy: reviewerMilitary._id as any,
        reviewedByName: reviewerMilitary.name,
        reviewedAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
        comments: 'اجتياز دورة التربية العسكرية بنجاح دورة يوليو 2023',
        auditTrail: [{
          status: 'approved',
          changedBy: reviewerMilitary._id.toString(),
          changedByName: reviewerMilitary.name,
          changedAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
          comments: 'اجتياز دورة التربية العسكرية بنجاح دورة يوليو 2023',
        }],
      },
    ],
  });

  gradAhmed.clearanceId = clearanceAhmed._id as any;
  await gradAhmed.save();

  // Documents for Ahmed
  const docAhmedId = await DocumentRecord.create({
    ownerId: gradAhmed._id,
    ownerType: 'graduate',
    documentType: 'national_id',
    title: 'بطاقة الرقم القومي (وجهان)',
    originalFileName: 'national-id-card.pdf',
    filePath: sampleDocPath,
    fileUrl: '/uploads/documents/sample-national-id.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 154200,
    reviewStatus: 'approved',
    reviewedBy: adminUser._id as any,
    reviewedByName: adminUser.name,
    reviewedAt: new Date(),
    reviewComment: 'تم التحقق من سريان بطاقة الرقم القومي ومطابقة الاسم الرباعي',
  });

  // Certificate Request for Ahmed
  const certReqAhmed = await CertificateRequest.create({
    graduateId: gradAhmed._id,
    studentId: gradAhmed.studentId,
    requestReference: 'REQ-20241015-8842',
    certificateType: 'graduation_certificate_ar',
    numberOfCopies: 1,
    deliveryMethod: 'digital',
    purpose: 'التقديم للوظائف الحكومية والقطاع المصرفي',
    submittedDocumentIds: [docAhmedId._id],
    requestStatus: 'issued',
    reviewedBy: adminUser._id as any,
    reviewedByName: adminUser.name,
    reviewedAt: new Date(Date.now() - 10 * 24 * 3600 * 1000),
    reviewComments: 'مستوفٍ لكافة الشروط وتم اعتماد إصدار الشهادة باللغة العربية',
  });

  // Generate Actual PDF and Issue Certificate for Ahmed
  const serialAhmed = 'SADAT-2024-ADM-88F4A1';
  const verificationUrlAhmed = `${config.publicVerificationBaseUrl}/${serialAhmed}`;
  const qrCodeAhmed = await generateQrCodeDataUrl(verificationUrlAhmed);

  const { filePath: pdfPathAhmed, relativeUrl: pdfUrlAhmed } = await generateCertificatePdf({
    serialNumber: serialAhmed,
    studentId: gradAhmed.studentId,
    studentNameAr: gradAhmed.personalInformation.fullNameAr,
    studentNameEn: gradAhmed.personalInformation.fullNameEn,
    nationalId: gradAhmed.nationalId,
    facultyAr: gradAhmed.academicInformation.faculty,
    departmentAr: gradAhmed.academicInformation.department,
    branchAr: gradAhmed.academicInformation.branch,
    graduationYear: gradAhmed.academicInformation.graduationYear,
    graduationRound: gradAhmed.academicInformation.graduationRound,
    gradeEquivalent: gradAhmed.academicInformation.gradeEquivalent,
    cumulativeGpa: gradAhmed.academicInformation.cumulativeGpa,
    issueDate: new Date(Date.now() - 10 * 24 * 3600 * 1000),
    certificateType: 'graduation_certificate_ar',
    certificateTitleAr: 'شهادة التخرج الرسمية باللغة العربية',
    certificateTitleEn: 'Official Bachelor Graduation Certificate',
    qrCodeDataUrl: qrCodeAhmed,
    verificationUrl: verificationUrlAhmed,
    tamperProofHash: 'a7c938f420b9e81b67f1234c890123ef4567890abcdef1234567890abcdef123',
    issuedByName: adminUser.name,
  });

  const certAhmed = await Certificate.create({
    graduateId: gradAhmed._id,
    studentId: gradAhmed.studentId,
    certificateRequestId: certReqAhmed._id,
    serialNumber: serialAhmed,
    certificateType: 'graduation_certificate_ar',
    certificateTitleAr: 'شهادة التخرج الرسمية باللغة العربية',
    certificateTitleEn: 'Official Bachelor Graduation Certificate',
    issueDate: new Date(Date.now() - 10 * 24 * 3600 * 1000),
    pdfPath: pdfPathAhmed,
    pdfUrl: pdfUrlAhmed,
    qrCodeDataUrl: qrCodeAhmed,
    verificationUrl: verificationUrlAhmed,
    verificationStatus: 'valid',
    signingMethod: 'institutional_visual_hash',
    signingMetadata: {
      signatoryTitleAr: 'مدير عام شؤون الخريجين والشهادات',
      signatoryNameAr: adminUser.name,
      tamperProofHash: 'a7c938f420b9e81b67f1234c890123ef4567890abcdef1234567890abcdef123',
      issuanceTimestamp: new Date(Date.now() - 10 * 24 * 3600 * 1000),
      signingAlgorithm: 'SHA256-DIGEST-SEAL-V1',
    },
    snapshot: {
      studentNameAr: gradAhmed.personalInformation.fullNameAr,
      studentNameEn: gradAhmed.personalInformation.fullNameEn,
      nationalId: gradAhmed.nationalId,
      facultyAr: gradAhmed.academicInformation.faculty,
      departmentAr: gradAhmed.academicInformation.department,
      branchAr: gradAhmed.academicInformation.branch,
      graduationYear: gradAhmed.academicInformation.graduationYear,
      graduationRound: gradAhmed.academicInformation.graduationRound,
      gradeEquivalent: gradAhmed.academicInformation.gradeEquivalent,
      cumulativeGpa: gradAhmed.academicInformation.cumulativeGpa,
    },
    issuedBy: adminUser._id,
    issuedByName: adminUser.name,
    version: 1,
  });

  certReqAhmed.issuedCertificateId = certAhmed._id as any;
  await certReqAhmed.save();

  // Graduate 2: Sara (Clearance in progress, hold in finance)
  const userSara = await User.create({
    name: 'سارة خالد عبد الرحمن علي',
    email: 'sara.khaled@sadat.edu.eg',
    passwordHash: studentPasswordHash,
    role: 'student',
    accountStatus: 'active',
  });

  const gradSara = await Graduate.create({
    userId: userSara._id,
    studentId: 'STD-2024-002',
    nationalId: '29905051234567',
    personalInformation: {
      fullNameAr: 'سارة خالد عبد الرحمن علي',
      fullNameEn: 'Sara Khaled Abdelrahman Ali',
      nationalId: '29905051234567',
      birthDate: '1999-05-05',
      nationality: 'مصرية',
      gender: 'female',
      phone: '01198765432',
      address: 'مدينة نصر، القاهرة، مصر',
    },
    academicInformation: {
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
    verificationStatus: 'verified',
  });

  const clearanceSara = await Clearance.create({
    graduateId: gradSara._id,
    studentId: gradSara.studentId,
    overallStatus: 'in_progress',
    stages: [
      {
        department: 'student_affairs',
        departmentNameAr: 'شؤون الطلاب والامتحانات',
        departmentNameEn: 'Student Affairs & Exams',
        status: 'approved',
        reviewedBy: reviewerStudent._id as any,
        reviewedByName: reviewerStudent.name,
        reviewedAt: new Date().toISOString(),
        comments: 'معتمد بعد استيفاء الساعات المقررة',
        auditTrail: [{
          status: 'approved',
          changedBy: reviewerStudent._id.toString(),
          changedByName: reviewerStudent.name,
          changedAt: new Date().toISOString(),
          comments: 'معتمد بعد استيفاء الساعات المقررة',
        }],
      },
      {
        department: 'finance',
        departmentNameAr: 'الحسابات والخزينة',
        departmentNameEn: 'Accounts & Treasury',
        status: 'action_required',
        reviewedBy: reviewerFinance._id as any,
        reviewedByName: reviewerFinance.name,
        reviewedAt: new Date().toISOString(),
        comments: 'يرجى سداد رسم شهادة التخرج النهائي وقيمته 450 ج.م بالخزينة أو إلكترونياً ورفع الإيصال.',
        auditTrail: [{
          status: 'action_required',
          changedBy: reviewerFinance._id.toString(),
          changedByName: reviewerFinance.name,
          changedAt: new Date().toISOString(),
          comments: 'يرجى سداد رسم شهادة التخرج النهائي وقيمته 450 ج.م بالخزينة أو إلكترونياً ورفع الإيصال.',
        }],
      },
      {
        department: 'library',
        departmentNameAr: 'المكتبة المركزية والأبحاث',
        departmentNameEn: 'Central Library & Research',
        status: 'approved',
        reviewedBy: reviewerLibrary._id as any,
        reviewedByName: reviewerLibrary.name,
        reviewedAt: new Date().toISOString(),
        comments: 'معتمد - لا توجد كتب معارة',
        auditTrail: [{
          status: 'approved',
          changedBy: reviewerLibrary._id.toString(),
          changedByName: reviewerLibrary.name,
          changedAt: new Date().toISOString(),
          comments: 'معتمد - لا توجد كتب معارة',
        }],
      },
      {
        department: 'military_education',
        departmentNameAr: 'إدارة التربية العسكرية',
        departmentNameEn: 'Military Education Directorate',
        status: 'approved',
        reviewedBy: reviewerMilitary._id as any,
        reviewedByName: reviewerMilitary.name,
        reviewedAt: new Date().toISOString(),
        comments: 'إناث - غير مطلوب تربية عسكرية',
        auditTrail: [{
          status: 'approved',
          changedBy: reviewerMilitary._id.toString(),
          changedByName: reviewerMilitary.name,
          changedAt: new Date().toISOString(),
          comments: 'إناث - غير مطلوب تربية عسكرية',
        }],
      },
    ],
  });

  gradSara.clearanceId = clearanceSara._id as any;
  await gradSara.save();

  // Graduate 3: Omar (Clearance completed, submitted certificate request pending admin review)
  const userOmar = await User.create({
    name: 'عمر حسن توفيق الشافعي',
    email: 'omar.hassan@sadat.edu.eg',
    passwordHash: studentPasswordHash,
    role: 'student',
    accountStatus: 'active',
  });

  const gradOmar = await Graduate.create({
    userId: userOmar._id,
    studentId: 'STD-2024-003',
    nationalId: '29811120109988',
    personalInformation: {
      fullNameAr: 'عمر حسن توفيق الشافعي',
      fullNameEn: 'Omar Hassan Tawfik Elshafei',
      nationalId: '29811120109988',
      birthDate: '1998-11-12',
      nationality: 'مصري',
      gender: 'male',
      phone: '01223344556',
      address: 'مصر الجديدة، القاهرة، مصر',
    },
    academicInformation: {
      faculty: 'كلية العلوم الإدارية',
      department: 'المحاسبة والمراجعة (Accounting & Auditing)',
      branch: 'المقر الرئيسي - المعادي',
      studySystem: 'الساعات المعتمدة',
      enrollmentYear: 2020,
      graduationYear: 2024,
      graduationRound: 'may',
      cumulativeGpa: 3.42,
      gradeEquivalent: 'جيد جداً (Very Good)',
      totalCredits: 136,
    },
    verificationStatus: 'verified',
  });

  const clearanceOmar = await Clearance.create({
    graduateId: gradOmar._id,
    studentId: gradOmar.studentId,
    overallStatus: 'completed',
    completedAt: new Date(),
    stages: [
      {
        department: 'student_affairs',
        departmentNameAr: 'شؤون الطلاب والامتحانات',
        departmentNameEn: 'Student Affairs & Exams',
        status: 'approved',
        reviewedByName: reviewerStudent.name,
        reviewedAt: new Date().toISOString(),
        auditTrail: [{ status: 'approved', changedBy: reviewerStudent._id.toString(), changedByName: reviewerStudent.name, changedAt: new Date().toISOString() }],
      },
      {
        department: 'finance',
        departmentNameAr: 'الحسابات والخزينة',
        departmentNameEn: 'Accounts & Treasury',
        status: 'approved',
        reviewedByName: reviewerFinance.name,
        reviewedAt: new Date().toISOString(),
        auditTrail: [{ status: 'approved', changedBy: reviewerFinance._id.toString(), changedByName: reviewerFinance.name, changedAt: new Date().toISOString() }],
      },
      {
        department: 'library',
        departmentNameAr: 'المكتبة المركزية والأبحاث',
        departmentNameEn: 'Central Library & Research',
        status: 'approved',
        reviewedByName: reviewerLibrary.name,
        reviewedAt: new Date().toISOString(),
        auditTrail: [{ status: 'approved', changedBy: reviewerLibrary._id.toString(), changedByName: reviewerLibrary.name, changedAt: new Date().toISOString() }],
      },
      {
        department: 'military_education',
        departmentNameAr: 'إدارة التربية العسكرية',
        departmentNameEn: 'Military Education Directorate',
        status: 'approved',
        reviewedByName: reviewerMilitary.name,
        reviewedAt: new Date().toISOString(),
        auditTrail: [{ status: 'approved', changedBy: reviewerMilitary._id.toString(), changedByName: reviewerMilitary.name, changedAt: new Date().toISOString() }],
      },
    ],
  });

  gradOmar.clearanceId = clearanceOmar._id as any;
  await gradOmar.save();

  // Omar certificate request awaiting review
  await CertificateRequest.create({
    graduateId: gradOmar._id,
    studentId: gradOmar.studentId,
    requestReference: 'REQ-20261101-5120',
    certificateType: 'detailed_transcript',
    numberOfCopies: 2,
    deliveryMethod: 'digital',
    purpose: 'التقديم للدراسات العليا بالجامعة الأمريكية',
    requestStatus: 'submitted',
  });

  // Graduate 4: Nour (Has a delegation request & a correction request)
  const userNour = await User.create({
    name: 'نور الدين علي حسن إبراهيم',
    email: 'nour.ali@sadat.edu.eg',
    passwordHash: studentPasswordHash,
    role: 'student',
    accountStatus: 'active',
  });

  const gradNour = await Graduate.create({
    userId: userNour._id,
    studentId: 'STD-2024-004',
    nationalId: '29909090104321',
    personalInformation: {
      fullNameAr: 'نور الدين علي حسن إبراهيم',
      fullNameEn: 'Nour Eldin Ali Hassan Ibrahim',
      nationalId: '29909090104321',
      birthDate: '1999-09-09',
      nationality: 'مصري',
      gender: 'male',
      phone: '01099887766',
      address: 'الدقي، الجيزة، مصر',
    },
    academicInformation: {
      faculty: 'كلية العلوم الإدارية',
      department: 'إدارة الأعمال (Business Administration)',
      branch: 'المقر الرئيسي - المعادي',
      studySystem: 'الساعات المعتمدة',
      enrollmentYear: 2020,
      graduationYear: 2024,
      graduationRound: 'may',
      cumulativeGpa: 3.51,
      gradeEquivalent: 'جيد جداً (Very Good)',
      totalCredits: 136,
    },
    verificationStatus: 'verified',
  });

  // Delegation request for Nour
  await DelegationRequest.create({
    graduateId: gradNour._id,
    studentId: gradNour.studentId,
    representativeName: 'علي حسن إبراهيم (والد الخريج)',
    representativeNationalId: '26001010109999',
    representativePhone: '01001122334',
    relationship: 'والد الخريج (درجة قرابة أولى)',
    reason: 'سفر الخريج خارج جمهورية مصر العربية للعمل',
    status: 'pending',
  });

  // Correction request for Nour
  await CorrectionRequest.create({
    graduateId: gradNour._id,
    studentId: gradNour.studentId,
    fieldToCorrect: 'personalInformation.fullNameEn',
    fieldLabel: 'الاسم باللغة الإنجليزية كما بجواز السفر',
    existingValue: 'Nour Eldin Ali Hassan Ibrahim',
    requestedValue: 'Nour Eldeen Aly Hassan Ibrahim',
    reason: 'مطابقة الاسم الإنجليزي تماماً مع جواز السفر الصادر حديثاً لتجنب مشاكل السفارات',
    status: 'pending',
    assignedAuthority: 'الإدارة العامة لشؤون الخريجين والشهادات',
  });

  // Sample Company verification request for Ahmed's certificate
  const sampleVfyPayment = await Payment.create({
    companyId: companyRecord._id,
    amount: 350,
    currency: 'EGP',
    providerReference: 'PAY-VF-DEMO-01',
    transactionId: 'TXN-99887766',
    paymentMethod: 'credit_card',
    status: 'completed',
    confirmedAt: new Date(),
  });

  await VerificationRequest.create({
    companyId: companyRecord._id,
    certificateSerialNumber: serialAhmed,
    candidateName: 'أحمد محمود إبراهيم السيد',
    purpose: 'التحقق للتوظيف في وظيفة مهندس بيانات أول (Senior Data Engineer)',
    referenceNumber: 'VFY-20261102-1001',
    feeAmount: 350,
    paymentStatus: 'completed',
    paymentId: sampleVfyPayment._id,
    verificationStatus: 'verified',
    resultSnapshot: {
      serialNumber: serialAhmed,
      status: 'valid',
      certificateType: 'graduation_certificate_ar',
      certificateTitleAr: 'شهادة التخرج الرسمية باللغة العربية',
      certificateTitleEn: 'Official Bachelor Graduation Certificate',
      studentNameAr: gradAhmed.personalInformation.fullNameAr,
      studentNameEn: gradAhmed.personalInformation.fullNameEn,
      studentId: gradAhmed.studentId,
      facultyAr: gradAhmed.academicInformation.faculty,
      facultyEn: 'Faculty of Management Sciences',
      specializationAr: gradAhmed.academicInformation.department,
      specializationEn: gradAhmed.academicInformation.department,
      graduationYear: gradAhmed.academicInformation.graduationYear,
      graduationRound: gradAhmed.academicInformation.graduationRound,
      gradeEquivalentAr: gradAhmed.academicInformation.gradeEquivalent,
      gradeEquivalentEn: gradAhmed.academicInformation.gradeEquivalent,
      issueDate: certAhmed.issueDate.toISOString(),
      issuingAuthority: 'أكاديمية السادات للعلوم الإدارية',
      verificationUrl: verificationUrlAhmed,
      isAuthentic: true,
    },
    completedAt: new Date(),
  });

  // Notifications
  await Notification.create({
    recipientId: userAhmed._id,
    title: 'تم إصدار شهادة التخرج الرسمية',
    message: `شهادتك الرسمية رقم [${serialAhmed}] أصبحت جاهزة للتحميل والطباعة.`,
    type: 'success',
  });

  await Notification.create({
    recipientId: userSara._id,
    title: 'مطلوب إجراء في إخلاء الطرف',
    message: 'إدارة الحسابات والخزينة تطلب سداد رسوم الشهادة لاستكمال إخلاء الطرف.',
    type: 'warning',
  });

  // Audit Logs
  await AuditLog.create({
    actorId: adminUser._id.toString(),
    actorRole: 'admin',
    action: 'SYSTEM_INITIALIZATION_AND_SEEDING',
    entityType: 'System',
    entityId: 'SEED_RUN',
    notes: 'Initialized production-grade seed data for Sadat Academy Graduates Affairs Platform',
    timestamp: new Date(),
  });

  // Seed rich multi-year extended dataset (additional graduates, corporate partners, requests, clearances)
  await seedExtendedData(adminUser, {
    student: reviewerStudent,
    finance: reviewerFinance,
    library: reviewerLibrary,
    military: reviewerMilitary,
  });

  console.log('[Seed] Seeding completed successfully!');
  console.log('------------------------------------------------------------');
  console.log('DEMO ACCOUNTS:');
  console.log('1. Admin: admin@sadat.edu.eg | Admin@123456');
  console.log('2. Reviewer (Student Affairs): reviewer.student@sadat.edu.eg | Reviewer@123456');
  console.log('3. Reviewer (Finance): reviewer.finance@sadat.edu.eg | Reviewer@123456');
  console.log('4. Reviewer (Library): reviewer.library@sadat.edu.eg | Reviewer@123456');
  console.log('5. Reviewer (Military): reviewer.military@sadat.edu.eg | Reviewer@123456');
  console.log('6. Graduate 1 (Ahmed - Cleared & Certified): ahmed.mahmoud@sadat.edu.eg (or STD-2024-001) | Student@123456');
  console.log('7. Graduate 2 (Sara - Clearance in progress): sara.khaled@sadat.edu.eg (or STD-2024-002) | Student@123456');
  console.log('8. Company: hr@vodafone-eg.com | Company@123456');
  console.log(`9. Issued Certificate Serial for Verification: ${serialAhmed}`);
  console.log('------------------------------------------------------------');

  await disconnectDB();
}

if (require.main === module) {
  runSeed().catch((err) => {
    console.error('Seed script failed:', err);
    process.exit(1);
  });
}

