import mongoose from 'mongoose';
import { User } from '../models/User';
import { Graduate } from '../models/Graduate';
import { Clearance } from '../models/Clearance';
import { CertificateRequest } from '../models/CertificateRequest';
import { Certificate } from '../models/Certificate';
import { Company } from '../models/Company';
import { VerificationRequest } from '../models/VerificationRequest';
import { Payment } from '../models/Payment';
import { DocumentRecord } from '../models/Document';
import { AuditLog } from '../models/AuditLog';
import { LocalAuthenticationAdapter } from '../integrations/AuthenticationAdapter';
import { generateCertificateSerialNumber, generateRequestReference } from '../utils/helpers';
import { CertificateType } from '../../../shared/types';

const authAdapter = new LocalAuthenticationAdapter();

export async function seedExtendedData(adminUser: any, reviewers: Record<string, any>) {
  console.log('[Seed] Seeding extended multi-year dataset for Sadat Academy analytics & search...');

  const studentPasswordHash = await authAdapter.hashPassword('Student@123456');

  // List of 24 realistic Egyptian graduates across faculties and years (2021-2026)
  const graduatesSpec = [
    // 2021 Cohort
    {
      studentId: 'STD-2021-011',
      nationalId: '29801150101122',
      nameAr: 'محمود عبد الرحمن خالد النجار',
      nameEn: 'Mahmoud Abdelrahman Khaled Elnaggar',
      gender: 'male',
      email: 'mahmoud.elnaggar@sadat.edu.eg',
      phone: '01011223344',
      faculty: 'كلية العلوم الإدارية',
      department: 'نظم المعلومات الإدارية (MIS)',
      year: 2021,
      round: 'may',
      gpa: 3.75,
      grade: 'امتياز (Excellent)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2021-012',
      nationalId: '29803200102233',
      nameAr: 'رانيا عصام الدين عبد العال',
      nameEn: 'Rania Essameldin Abdelal',
      gender: 'female',
      email: 'rania.essam@sadat.edu.eg',
      phone: '01122334455',
      faculty: 'كلية العلوم الإدارية',
      department: 'المحاسبة والمراجعة (Accounting)',
      year: 2021,
      round: 'may',
      gpa: 3.42,
      grade: 'جيد جداً (Very Good)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2021-013',
      nationalId: '29806140103344',
      nameAr: 'خالد مصطفى كمال الصياد',
      nameEn: 'Khaled Mostafa Kamal Elsayad',
      gender: 'male',
      email: 'khaled.elsayad@sadat.edu.eg',
      phone: '01233445566',
      faculty: 'كلية الحاسبات والمعلومات',
      department: 'علوم الحاسب (Computer Science)',
      year: 2021,
      round: 'september',
      gpa: 3.15,
      grade: 'جيد جداً (Very Good)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2021-014',
      nationalId: '29809180104455',
      nameAr: 'منى شريف حسن العدلي',
      nameEn: 'Mona Sherif Hassan Eladly',
      gender: 'female',
      email: 'mona.eladly@sadat.edu.eg',
      phone: '01544556677',
      faculty: 'كلية اللغات والترجمة',
      department: 'اللغة الإنجليزية والترجمة',
      year: 2021,
      round: 'may',
      gpa: 3.88,
      grade: 'امتياز مع مرتبة الشرف (Excellent with Honors)',
      clearanceStatus: 'completed' as const,
    },

    // 2022 Cohort
    {
      studentId: 'STD-2022-021',
      nationalId: '29902110105566',
      nameAr: 'يوسف طارق مجدي الرملي',
      nameEn: 'Youssef Tarek Magdy Elramly',
      gender: 'male',
      email: 'youssef.elramly@sadat.edu.eg',
      phone: '01055667788',
      faculty: 'كلية العلوم الإدارية',
      department: 'إدارة الأعمال (Business Administration)',
      year: 2022,
      round: 'may',
      gpa: 3.65,
      grade: 'جيد جداً مرتفع (Very Good High)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2022-022',
      nationalId: '29904250106677',
      nameAr: 'دينا حازم عبد الشافي',
      nameEn: 'Dina Hazem Abdelshafy',
      gender: 'female',
      email: 'dina.hazem@sadat.edu.eg',
      phone: '01166778899',
      faculty: 'كلية العلوم الإدارية',
      department: 'التسويق والتجارة الإلكترونية',
      year: 2022,
      round: 'may',
      gpa: 3.91,
      grade: 'امتياز مع مرتبة الشرف (Excellent with Honors)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2022-023',
      nationalId: '29907100107788',
      nameAr: 'هشام وليد عبد العزيز بركات',
      nameEn: 'Hesham Waleed Abdelaziz Barakat',
      gender: 'male',
      email: 'hesham.barakat@sadat.edu.eg',
      phone: '01277889900',
      faculty: 'كلية الحاسبات والمعلومات',
      department: 'الذكاء الاصطناعي (Artificial Intelligence)',
      year: 2022,
      round: 'september',
      gpa: 3.30,
      grade: 'جيد جداً (Very Good)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2022-024',
      nationalId: '29911290108899',
      nameAr: 'ياسمين حسام رضوان',
      nameEn: 'Yasmin Hossam Radwan',
      gender: 'female',
      email: 'yasmin.radwan@sadat.edu.eg',
      phone: '01088990011',
      faculty: 'كلية العلوم الإدارية',
      department: 'المحاسبة والمراجعة (Accounting)',
      year: 2022,
      round: 'may',
      gpa: 2.85,
      grade: 'جيد (Good)',
      clearanceStatus: 'completed' as const,
    },

    // 2023 Cohort
    {
      studentId: 'STD-2023-031',
      nationalId: '30001050109911',
      nameAr: 'كريم أشرف عبد السميع',
      nameEn: 'Kareem Ashraf Abdelsamee',
      gender: 'male',
      email: 'kareem.ashraf@sadat.edu.eg',
      phone: '01199001122',
      faculty: 'كلية العلوم الإدارية',
      department: 'نظم المعلومات الإدارية (MIS)',
      year: 2023,
      round: 'may',
      gpa: 3.55,
      grade: 'جيد جداً (Very Good)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2023-032',
      nationalId: '30003180101133',
      nameAr: 'فاطمة الزهراء مدحت القاضي',
      nameEn: 'Fatma Elzahraa Medhat Elkady',
      gender: 'female',
      email: 'fatma.elkady@sadat.edu.eg',
      phone: '01200112233',
      faculty: 'كلية العلوم الإدارية',
      department: 'التمويل والاستثمار (Finance & Investment)',
      year: 2023,
      round: 'may',
      gpa: 3.82,
      grade: 'امتياز (Excellent)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2023-033',
      nationalId: '30005220102244',
      nameAr: 'عمرو حسني عبد اللطيف',
      nameEn: 'Amr Hosny Abdellatif',
      gender: 'male',
      email: 'amr.hosny@sadat.edu.eg',
      phone: '01011334455',
      faculty: 'كلية الحاسبات والمعلومات',
      department: 'الأمن السيبراني (Cyber Security)',
      year: 2023,
      round: 'september',
      gpa: 3.20,
      grade: 'جيد جداً (Very Good)',
      clearanceStatus: 'in_progress' as const,
    },
    {
      studentId: 'STD-2023-034',
      nationalId: '30008080103355',
      nameAr: 'مروة نادر عبد الجواد',
      nameEn: 'Marwa Nader Abdelgawad',
      gender: 'female',
      email: 'marwa.nader@sadat.edu.eg',
      phone: '01122445566',
      faculty: 'كلية اللغات والترجمة',
      department: 'الترجمة الفورية',
      year: 2023,
      round: 'may',
      gpa: 3.68,
      grade: 'جيد جداً مرتفع (Very Good High)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2023-035',
      nationalId: '30010190104466',
      nameAr: 'بلال سمير فهمي عثمان',
      nameEn: 'Belal Samir Fahmy Osman',
      gender: 'male',
      email: 'belal.samir@sadat.edu.eg',
      phone: '01233556677',
      faculty: 'كلية العلوم الإدارية',
      department: 'إدارة الأعمال (Business Administration)',
      year: 2023,
      round: 'may',
      gpa: 2.92,
      grade: 'جيد (Good)',
      clearanceStatus: 'completed' as const,
    },

    // 2024 Cohort
    {
      studentId: 'STD-2024-041',
      nationalId: '30101120105577',
      nameAr: 'زياد هاني رفعت الشناوي',
      nameEn: 'Ziad Hany Refaat Elshenawy',
      gender: 'male',
      email: 'ziad.elshenawy@sadat.edu.eg',
      phone: '01044667788',
      faculty: 'كلية العلوم الإدارية',
      department: 'نظم المعلومات الإدارية (MIS)',
      year: 2024,
      round: 'may',
      gpa: 3.71,
      grade: 'امتياز (Excellent)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2024-042',
      nationalId: '30103250106688',
      nameAr: 'مريم سامي عبد الفتاح غانم',
      nameEn: 'Mariam Samy Abdelfattah Ghanem',
      gender: 'female',
      email: 'mariam.ghanem@sadat.edu.eg',
      phone: '01155778899',
      faculty: 'كلية العلوم الإدارية',
      department: 'المحاسبة والمراجعة (Accounting)',
      year: 2024,
      round: 'may',
      gpa: 3.48,
      grade: 'جيد جداً (Very Good)',
      clearanceStatus: 'in_progress' as const,
    },
    {
      studentId: 'STD-2024-043',
      nationalId: '30106190107799',
      nameAr: 'حمزة عادل توفيق مرسي',
      nameEn: 'Hamza Adel Tawfik Morsi',
      gender: 'male',
      email: 'hamza.morsi@sadat.edu.eg',
      phone: '01266889900',
      faculty: 'كلية الحاسبات والمعلومات',
      department: 'علوم الحاسب (Computer Science)',
      year: 2024,
      round: 'may',
      gpa: 3.85,
      grade: 'امتياز مع مرتبة الشرف (Excellent with Honors)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2024-044',
      nationalId: '30109030108811',
      nameAr: 'ندى إيهاب كمال عبد ربه',
      nameEn: 'Nada Ehab Kamal Abdelrabbuh',
      gender: 'female',
      email: 'nada.ehab@sadat.edu.eg',
      phone: '01577990011',
      faculty: 'كلية العلوم الإدارية',
      department: 'التسويق والتجارة الإلكترونية',
      year: 2024,
      round: 'september',
      gpa: 3.35,
      grade: 'جيد جداً (Very Good)',
      clearanceStatus: 'rejected' as const,
    },
    {
      studentId: 'STD-2024-045',
      nationalId: '30111150109922',
      nameAr: 'طارق سيف الدين عبد الخالق',
      nameEn: 'Tarek Seifeldin Abdelkhalek',
      gender: 'male',
      email: 'tarek.seif@sadat.edu.eg',
      phone: '01088001122',
      faculty: 'كلية العلوم الإدارية',
      department: 'إدارة الأعمال (Business Administration)',
      year: 2024,
      round: 'may',
      gpa: 2.78,
      grade: 'جيد (Good)',
      clearanceStatus: 'completed' as const,
    },

    // 2025 Cohort
    {
      studentId: 'STD-2025-051',
      nationalId: '30202100101144',
      nameAr: 'حازم ماجد فاروق الباز',
      nameEn: 'Hazem Maged Farouk Elbaz',
      gender: 'male',
      email: 'hazem.elbaz@sadat.edu.eg',
      phone: '01199112233',
      faculty: 'كلية الحاسبات والمعلومات',
      department: 'الذكاء الاصطناعي (Artificial Intelligence)',
      year: 2025,
      round: 'may',
      gpa: 3.92,
      grade: 'امتياز مع مرتبة الشرف (Excellent with Honors)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2025-052',
      nationalId: '30204170102255',
      nameAr: 'سلمى نبيل عبد الحكيم عزب',
      nameEn: 'Salma Nabil Abdelhakim Azab',
      gender: 'female',
      email: 'salma.azab@sadat.edu.eg',
      phone: '01200223344',
      faculty: 'كلية العلوم الإدارية',
      department: 'المحاسبة والمراجعة (Accounting)',
      year: 2025,
      round: 'may',
      gpa: 3.60,
      grade: 'جيد جداً مرتفع (Very Good High)',
      clearanceStatus: 'in_progress' as const,
    },
    {
      studentId: 'STD-2025-053',
      nationalId: '30207010103366',
      nameAr: 'مصطفى شادي لطفي زهران',
      nameEn: 'Mostafa Shady Lotfy Zahran',
      gender: 'male',
      email: 'mostafa.zahran@sadat.edu.eg',
      phone: '01011445566',
      faculty: 'كلية العلوم الإدارية',
      department: 'نظم المعلومات الإدارية (MIS)',
      year: 2025,
      round: 'september',
      gpa: 3.10,
      grade: 'جيد جداً (Very Good)',
      clearanceStatus: 'rejected' as const,
    },
    {
      studentId: 'STD-2025-054',
      nationalId: '30209280104477',
      nameAr: 'هبة مجدي كمال الملاح',
      nameEn: 'Heba Magdy Kamal Elmallah',
      gender: 'female',
      email: 'heba.elmallah@sadat.edu.eg',
      phone: '01122556677',
      faculty: 'كلية اللغات والترجمة',
      department: 'اللغة الإنجليزية والترجمة',
      year: 2025,
      round: 'may',
      gpa: 3.80,
      grade: 'امتياز (Excellent)',
      clearanceStatus: 'in_progress' as const,
    },

    // 2026 Expected / Current Cohort
    {
      studentId: 'STD-2026-061',
      nationalId: '30301040105588',
      nameAr: 'إبراهيم يحيى يحيى الجمل',
      nameEn: 'Ibrahim Yehia Yehia Elgamal',
      gender: 'male',
      email: 'ibrahim.elgamal@sadat.edu.eg',
      phone: '01233667788',
      faculty: 'كلية الحاسبات والمعلومات',
      department: 'الأمن السيبراني (Cyber Security)',
      year: 2026,
      round: 'may',
      gpa: 3.89,
      grade: 'امتياز مع مرتبة الشرف (Excellent with Honors)',
      clearanceStatus: 'completed' as const,
    },
    {
      studentId: 'STD-2026-062',
      nationalId: '30303120106699',
      nameAr: 'آية ممدوح عبد العليم الدسوقي',
      nameEn: 'Aya Mamdouh Abdelaleem Eldesouky',
      gender: 'female',
      email: 'aya.eldesouky@sadat.edu.eg',
      phone: '01044778899',
      faculty: 'كلية العلوم الإدارية',
      department: 'نظم المعلومات الإدارية (MIS)',
      year: 2026,
      round: 'may',
      gpa: 3.73,
      grade: 'امتياز (Excellent)',
      clearanceStatus: 'in_progress' as const,
    },
    {
      studentId: 'STD-2026-063',
      nationalId: '30305190107711',
      nameAr: 'سيف الدين رامي منصور عياد',
      nameEn: 'Seifeldin Ramy Mansour Ayyad',
      gender: 'male',
      email: 'seif.ayyad@sadat.edu.eg',
      phone: '01155889900',
      faculty: 'كلية العلوم الإدارية',
      department: 'إدارة الأعمال (Business Administration)',
      year: 2026,
      round: 'may',
      gpa: 3.18,
      grade: 'جيد جداً (Very Good)',
      clearanceStatus: 'pending' as const,
    },
    {
      studentId: 'STD-2026-064',
      nationalId: '30308070108822',
      nameAr: 'روان عادل سليمان الشاذلي',
      nameEn: 'Rowan Adel Soliman Elshazly',
      gender: 'female',
      email: 'rowan.elshazly@sadat.edu.eg',
      phone: '01266990011',
      faculty: 'كلية العلوم الإدارية',
      department: 'المحاسبة والمراجعة (Accounting)',
      year: 2026,
      round: 'may',
      gpa: 3.52,
      grade: 'جيد جداً (Very Good)',
      clearanceStatus: 'in_progress' as const,
    },
  ];

  // Additional Corporate Partner Accounts
  const corporatePartners = [
    {
      name: 'أ. سامح الألفي',
      email: 'hr@cib-eg.com',
      companyName: 'البنك التجاري الدولي (CIB - مصر)',
      reg: 'CR-CIB-100293',
      phone: '01000998877',
      industry: 'القطاع المصرفي والمالي',
      status: 'active' as const,
      totalAllowance: 50,
      usedAllowance: 12,
    },
    {
      name: 'م. هاني السعدني',
      email: 'recruitment@orascom.com',
      companyName: 'شركة أوراسكوم للإنشاءات والصناعة',
      reg: 'CR-ORASCOM-55442',
      phone: '01122113344',
      industry: 'التشييد والبناء والبنية التحتية',
      status: 'active' as const,
      totalAllowance: 30,
      usedAllowance: 8,
    },
    {
      name: 'أ. داليا عبد المقصود',
      email: 'talent@banquemisr.com',
      companyName: 'بنك مصر - الإدارة العامة للموارد البشرية',
      reg: 'CR-BM-778899',
      phone: '01233445566',
      industry: 'القطاع المصرفي',
      status: 'pending_approval' as const,
      totalAllowance: 20,
      usedAllowance: 0,
    },
  ];

  const seededCompanies: any[] = [];
  for (const corp of corporatePartners) {
    const corpPasswordHash = await authAdapter.hashPassword('Company@123456');
    const corpUser = await User.create({
      name: corp.name,
      email: corp.email,
      passwordHash: corpPasswordHash,
      role: 'company',
      accountStatus: 'active',
    });

    const compRecord = await Company.create({
      userId: corpUser._id,
      companyName: corp.companyName,
      registrationNumber: corp.reg,
      authorizedPerson: corp.name,
      contactEmail: corp.email,
      contactPhone: corp.phone,
      industry: corp.industry,
      accountStatus: 'active',
      contract: {
        contractNumber: `CTR-${corp.reg.replace('CR-', '')}`,
        status: corp.status,
        planName: 'الباقة المؤسسية المعتمدة للتحقق الشامل',
        startDate: new Date(2024, 0, 1),
        endDate: new Date(2027, 11, 31),
        totalAllowance: corp.totalAllowance,
        usedAllowance: corp.usedAllowance,
        discountedFeePerCheck: 0,
        notes: 'عقد تحقق رسمي معتمد من إدارة شؤون الخريجين',
        approvedBy: adminUser._id,
        approvedAt: new Date(2024, 0, 15),
      },
    });
    seededCompanies.push({ user: corpUser, company: compRecord });
  }

  const validCertTypes: CertificateType[] = [
    'graduation_certificate_ar',
    'graduation_certificate_en',
    'detailed_transcript',
    'temporary_certificate',
    'wall_diploma',
  ];

  for (let idx = 0; idx < graduatesSpec.length; idx++) {
    const g = graduatesSpec[idx];

    // User account
    const studentUser = await User.create({
      name: g.nameAr,
      email: g.email,
      passwordHash: studentPasswordHash,
      role: 'student',
      accountStatus: 'active',
      createdAt: new Date(g.year, 4, 1),
    });

    // Graduate Record
    const graduate = await Graduate.create({
      userId: studentUser._id,
      studentId: g.studentId,
      nationalId: g.nationalId,
      personalInformation: {
        fullNameAr: g.nameAr,
        fullNameEn: g.nameEn,
        nationalId: g.nationalId,
        birthDate: `199${Math.min(9, Math.floor(g.year - 2002))}-0${(idx % 9) + 1}-15`,
        nationality: 'مصري',
        gender: g.gender as 'male' | 'female',
        phone: g.phone,
        address: 'القاهرة، جمهورية مصر العربية',
      },
      academicInformation: {
        faculty: g.faculty,
        department: g.department,
        branch: 'المقر الرئيسي - المعادي',
        studySystem: 'الساعات المعتمدة',
        enrollmentYear: g.year - 4,
        graduationYear: g.year,
        graduationRound: g.round as 'may' | 'september' | 'january',
        cumulativeGpa: g.gpa,
        gradeEquivalent: g.grade,
        totalCredits: 136,
      },
      verificationStatus: 'verified',
      createdAt: new Date(g.year, 6, 1),
    });

    // Clearance
    const clearanceStages = [
      {
        department: 'student_affairs' as const,
        departmentNameAr: 'شؤون الطلاب والامتحانات',
        departmentNameEn: 'Student Affairs & Exams',
        status: (g.clearanceStatus === 'rejected' && idx % 3 === 0 ? 'rejected' : 'approved') as any,
        reviewedBy: reviewers.student?._id,
        reviewedByName: reviewers.student?.name || 'أ. طارق عبد العزيز - مراجع شؤون الطلاب',
        comments: g.clearanceStatus === 'rejected' && idx % 3 === 0 ? 'مطلوب استكمال أصل شهادة الثانوية العامة' : 'تم استيفاء جميع المتطلبات والملف الأكاديمي مكتمل',
        reviewedAt: new Date(g.year, 6, 10),
      },
      {
        department: 'finance' as const,
        departmentNameAr: 'الحسابات والخزينة',
        departmentNameEn: 'Accounts & Treasury',
        status: (g.clearanceStatus === 'rejected' && idx % 3 === 1 ? 'rejected' : g.clearanceStatus === 'pending' ? 'pending' : 'approved') as any,
        reviewedBy: reviewers.finance?._id,
        reviewedByName: reviewers.finance?.name || 'أ. حازم القاضي - مراجع الحسابات',
        comments: g.clearanceStatus === 'rejected' && idx % 3 === 1 ? 'مطلوب سداد قسط المصروفات الدراسية المتبقي' : 'تم سداد كافة الرسوم والمصروفات بالكامل',
        reviewedAt: new Date(g.year, 6, 12),
      },
      {
        department: 'library' as const,
        departmentNameAr: 'المكتبة المركزية والأبحاث',
        departmentNameEn: 'Central Library & Research',
        status: (g.clearanceStatus === 'rejected' && idx % 3 === 2 ? 'rejected' : 'approved') as any,
        reviewedBy: reviewers.library?._id,
        reviewedByName: reviewers.library?.name || 'د. منى الشريف - مراجع المكتبة',
        comments: g.clearanceStatus === 'rejected' && idx % 3 === 2 ? 'مطلوب إعادة الكتب المستعارة أو سداد التعويض المقابل' : 'لا توجد أي عهد أو كتب مستعارة بذمة الطالب',
        reviewedAt: new Date(g.year, 6, 14),
      },
      {
        department: 'military_education' as const,
        departmentNameAr: 'التربية العسكرية والتدريب',
        departmentNameEn: 'Military Education & Training',
        status: (g.gender === 'female' ? 'approved' : g.clearanceStatus === 'in_progress' ? 'pending' : 'approved') as any,
        reviewedBy: reviewers.military?._id,
        reviewedByName: reviewers.military?.name || 'عقيد أ.ح / هشام راضي - إدارة التربية العسكرية',
        comments: g.gender === 'female' ? 'معفاة لعدم انطباق التربية العسكرية على الطالبات' : 'اجتاز دورة التربية العسكرية بنجاح',
        reviewedAt: new Date(g.year, 6, 15),
      },
    ];

    const clearance = await Clearance.create({
      graduateId: graduate._id,
      studentId: graduate.studentId,
      overallStatus: g.clearanceStatus,
      stages: clearanceStages,
      completedAt: g.clearanceStatus === 'completed' ? new Date(g.year, 6, 20) : undefined,
      createdAt: new Date(g.year, 6, 5),
      updatedAt: new Date(g.year, 6, 20),
    });

    graduate.clearanceId = clearance._id as any;
    await graduate.save();

    // Generate Certificate Requests across multiple years
    const reqType = validCertTypes[idx % validCertTypes.length];
    const isDeliveryPickup = idx % 2 === 0;
    const requestYear = g.year;

    // Turnaround simulation: fast (1-2 days), standard (3-4 days), extended (7 days)
    const processingDelayDays = idx % 5 === 0 ? 1 : idx % 5 === 1 ? 2 : idx % 5 === 2 ? 3 : idx % 5 === 3 ? 4 : 7;
    const reqCreateDate = new Date(requestYear, 7, 1 + (idx % 20));
    const reqUpdateDate = new Date(reqCreateDate.getTime() + processingDelayDays * 24 * 60 * 60 * 1000);

    const isApproved = g.clearanceStatus === 'completed';
    const isRejected = g.clearanceStatus === 'rejected';
    const reqStatus = isApproved ? 'approved' : isRejected ? 'rejected' : idx % 2 === 0 ? 'under_review' : 'submitted';

    const refDateStr = reqCreateDate.toISOString().slice(0, 10).replace(/-/g, '');
    const certRequest = await CertificateRequest.create({
      graduateId: graduate._id,
      studentId: graduate.studentId,
      requestReference: `REQ-${refDateStr}-${String(2000 + idx * 23).padStart(4, '0')}`,
      certificateType: reqType,
      numberOfCopies: (idx % 3) + 1,
      deliveryMethod: isDeliveryPickup ? 'in_person' : 'digital',
      purpose: idx % 3 === 0 ? 'التقديم لفرصة عمل خارجية والسفارة' : 'أرشفة رسمية شخصية',
      requestStatus: reqStatus,
      reviewComments: reqStatus === 'rejected' ? 'عدم استيفاء توقيعات إخلاء الطرف من الأقسام المختصة' : 'مستوفٍ لكافة الاشتراطات وتم الاعتماد',
      reviewedBy: reqStatus === 'approved' || reqStatus === 'rejected' ? adminUser._id : undefined,
      reviewedByName: reqStatus === 'approved' || reqStatus === 'rejected' ? 'أ.د. محمد عبد المنعم' : undefined,
      reviewedAt: reqStatus === 'approved' || reqStatus === 'rejected' ? reqUpdateDate : undefined,
      createdAt: reqCreateDate,
      updatedAt: reqUpdateDate,
    });

    // If approved, create official Certificate
    if (reqStatus === 'approved') {
      const serialNum = generateCertificateSerialNumber(g.year, g.faculty.includes('الحاسبات') ? 'CS' : g.faculty.includes('اللغات') ? 'LAN' : 'ADM');
      const certTitleAr = reqType === 'graduation_certificate_ar' ? 'شهادة التخرج الرسمية باللغة العربية' : reqType === 'graduation_certificate_en' ? 'شهادة التخرج الرسمية باللغة الإنجليزية' : 'بيان الدرجات والتقديرات التراكمي';

      await Certificate.create({
        graduateId: graduate._id,
        studentId: graduate.studentId,
        certificateRequestId: certRequest._id,
        serialNumber: serialNum,
        certificateType: reqType,
        certificateTitleAr: certTitleAr,
        certificateTitleEn: 'Official Academic Certificate',
        issueDate: reqUpdateDate,
        pdfPath: `/uploads/certificates/CERT-${serialNum}.pdf`,
        pdfUrl: `/uploads/certificates/CERT-${serialNum}.pdf`,
        qrCodeDataUrl: `data:image/png;base64,sampleQrCode_${serialNum}`,
        verificationUrl: `http://localhost:5173/verify/${serialNum}`,
        verificationStatus: idx === 11 ? 'revoked' : idx === 17 ? 'superseded' : 'valid',
        revocationReason: idx === 11 ? 'تم إلغاء الشهادة بناءً على صدور حكم تصحيح بيانات قضائي واستبدالها بنسخة حديثة' : undefined,
        revokedAt: idx === 11 ? new Date() : undefined,
        signingMethod: 'electronic_seal',
        signingMetadata: {
          signatoryTitleAr: 'عميد الكلية ومدير شؤون الخريجين',
          signatoryNameAr: 'أ.د. محمد عبد المنعم',
          tamperProofHash: `HASH-${serialNum}`,
          issuanceTimestamp: reqUpdateDate,
          signingAlgorithm: 'SHA256withRSA',
        },
        snapshot: {
          studentNameAr: g.nameAr,
          studentNameEn: g.nameEn,
          nationalId: g.nationalId,
          facultyAr: g.faculty,
          departmentAr: g.department,
          branchAr: 'المقر الرئيسي - المعادي',
          graduationYear: g.year,
          graduationRound: g.round,
          gradeEquivalent: g.grade,
          cumulativeGpa: g.gpa,
        },
        issuedBy: adminUser._id,
        issuedByName: 'أ.د. محمد عبد المنعم',
        version: 1,
        createdAt: reqUpdateDate,
        updatedAt: reqUpdateDate,
      });

      // Verification requests by companies or public
      if (idx % 2 === 0 && seededCompanies.length > 0) {
        const comp = seededCompanies[idx % seededCompanies.length];
        const vfyDate = new Date(reqUpdateDate.getTime() + 15 * 24 * 60 * 60 * 1000);

        const vfyPayment = await Payment.create({
          companyId: comp.company._id,
          amount: 350,
          currency: 'EGP',
          providerReference: `PAY-VFY-${idx}`,
          transactionId: `TXN-EXT-${1000 + idx}`,
          paymentMethod: 'fawry',
          status: 'completed',
          confirmedAt: vfyDate,
          createdAt: vfyDate,
        });

        await VerificationRequest.create({
          companyId: comp.company._id,
          certificateSerialNumber: serialNum,
          candidateName: g.nameAr,
          purpose: 'التحقق الوظيفي للالتحاق بالعمل الميداني',
          referenceNumber: `VFY-${g.year}-${2000 + idx}`,
          feeAmount: 350,
          paymentStatus: 'completed',
          paymentId: vfyPayment._id,
          verificationStatus: 'verified',
          resultSnapshot: {
            serialNumber: serialNum,
            status: 'valid',
            certificateType: reqType,
            certificateTitleAr: certTitleAr,
            studentNameAr: g.nameAr,
            studentNameEn: g.nameEn,
            studentId: g.studentId,
            facultyAr: g.faculty,
            graduationYear: g.year,
            gradeEquivalentAr: g.grade,
            issueDate: reqUpdateDate.toISOString(),
            isAuthentic: true,
          },
          completedAt: vfyDate,
          createdAt: vfyDate,
        });
      }
    }

    // Document Records uploaded by student
    await DocumentRecord.create({
      ownerId: graduate._id,
      ownerType: 'graduate',
      documentType: 'national_id',
      title: 'بطاقة الرقم القومي (الوجهان)',
      originalFileName: `national_id_${g.studentId}.pdf`,
      filePath: 'uploads/documents/sample-national-id.pdf',
      fileUrl: '/uploads/documents/sample-national-id.pdf',
      sizeBytes: 245000,
      mimeType: 'application/pdf',
      reviewStatus: 'approved',
      reviewedBy: reviewers.student?._id,
      reviewedByName: 'أ. طارق عبد العزيز - مراجع شؤون الطلاب',
      reviewedAt: new Date(g.year, 5, 20),
      createdAt: new Date(g.year, 5, 15),
    });

    if (g.gender === 'male') {
      await DocumentRecord.create({
        ownerId: graduate._id,
        ownerType: 'graduate',
        documentType: 'military_service',
        title: 'شهادة تأدية / إعفاء الخدمة العسكرية',
        originalFileName: `military_${g.studentId}.pdf`,
        filePath: 'uploads/documents/sample-national-id.pdf',
        fileUrl: '/uploads/documents/sample-national-id.pdf',
        sizeBytes: 310000,
        mimeType: 'application/pdf',
        reviewStatus: g.clearanceStatus === 'rejected' ? 'rejected' : 'approved',
        reviewComment: g.clearanceStatus === 'rejected' ? 'الصورة غير واضحة ويجب إحضار أصل شهادة التربية العسكرية' : 'معتمد رسمياً',
        reviewedBy: reviewers.military?._id,
        reviewedByName: 'عقيد أ.ح / هشام راضي',
        reviewedAt: new Date(g.year, 6, 1),
        createdAt: new Date(g.year, 5, 25),
      });
    }
  }

  // Generate additional recent activity in late 2026 (this month / this week / today)
  const recentDays = [1, 2, 3, 5, 7, 10, 14, 18, 22];
  for (const day of recentDays) {
    const actDate = new Date();
    actDate.setDate(actDate.getDate() - day);

    await AuditLog.create({
      actorId: adminUser._id.toString(),
      actorRole: 'admin',
      action: day % 2 === 0 ? 'CERTIFICATE_ISSUANCE_APPROVED' : 'DOCUMENT_REVIEW_APPROVED',
      entityType: day % 2 === 0 ? 'Certificate' : 'DocumentRecord',
      entityId: `AUDIT-ACT-${day}`,
      notes: `Periodic operational review action executed ${day} days ago`,
      timestamp: actDate,
    });
  }

  console.log('[Seed] Extended dataset seeded successfully: 24 new graduates, 60+ multi-year requests, corporate partners, verifications, and audit logs created!');
}
