import { connectDB, disconnectDB } from '../config/db';
import { User } from '../models/User';
import { Graduate } from '../models/Graduate';
import { Clearance } from '../models/Clearance';
import { LocalAuthenticationAdapter } from '../integrations/AuthenticationAdapter';

async function main() {
  await connectDB();
  const auth = new LocalAuthenticationAdapter();
  const passwordHash = await auth.hashPassword('Student@123456');

  const freshSpecs = [
    {
      email: 'omar.tarek@sadat.edu.eg',
      studentId: 'STD-2026-101',
      nationalId: '30203150104411',
      fullNameAr: 'عمر طارق حسن',
      fullNameEn: 'Omar Tarek Hassan',
      gender: 'male' as const,
      gpa: 3.45,
      department: 'نظم المعلومات الإدارية (MIS)',
    },
    {
      email: 'nour.mostafa@sadat.edu.eg',
      studentId: 'STD-2026-102',
      nationalId: '30207220105522',
      fullNameAr: 'نور الهدى مصطفى',
      fullNameEn: 'Nour El-Hoda Mostafa',
      gender: 'female' as const,
      gpa: 3.62,
      department: 'إدارة الأعمال (Business Administration)',
    },
  ];

  for (const spec of freshSpecs) {
    let user = await User.findOne({ email: spec.email });
    if (!user) {
      user = await User.create({
        name: spec.fullNameAr,
        email: spec.email,
        passwordHash,
        role: 'student',
        accountStatus: 'active',
      });
    }

    let grad = await Graduate.findOne({ studentId: spec.studentId });
    if (!grad) {
      grad = await Graduate.create({
        userId: user._id,
        studentId: spec.studentId,
        nationalId: spec.nationalId,
        personalInformation: {
          fullNameAr: spec.fullNameAr,
          fullNameEn: spec.fullNameEn,
          nationalId: spec.nationalId,
          birthDate: '2002-05-15',
          nationality: 'مصري',
          gender: spec.gender,
          phone: '01099887766',
          address: 'القاهرة الجديدة، مصر',
        },
        academicInformation: {
          faculty: 'كلية العلوم الإدارية',
          department: spec.department,
          branch: 'المقر الرئيسي - المعادي',
          studySystem: 'الساعات المعتمدة (Credit Hours)',
          enrollmentYear: 2022,
          graduationYear: 2026,
          graduationRound: 'may',
          cumulativeGpa: spec.gpa,
          gradeEquivalent: 'جيد جداً (Very Good)',
          totalCredits: 136,
        },
        verificationStatus: 'pending',
      });
    }

    let clearance = await Clearance.findOne({ studentId: spec.studentId });
    if (!clearance) {
      clearance = await Clearance.create({
        graduateId: grad._id,
        studentId: spec.studentId,
        overallStatus: 'in_progress',
        stages: [
          { department: 'student_affairs', departmentNameAr: 'شؤون الطلاب والامتحانات', departmentNameEn: 'Student Affairs & Exams', status: 'pending', auditTrail: [] },
          { department: 'finance', departmentNameAr: 'الحسابات والخزينة', departmentNameEn: 'Accounts & Treasury', status: 'pending', auditTrail: [] },
          { department: 'library', departmentNameAr: 'المكتبة المركزية والأبحاث', departmentNameEn: 'Central Library & Research', status: 'pending', auditTrail: [] },
          { department: 'military_education', departmentNameAr: 'إدارة التربية العسكرية', departmentNameEn: 'Military Education Directorate', status: 'pending', auditTrail: [] },
        ],
      });
      grad.clearanceId = clearance._id as any;
      await grad.save();
    }

    console.log('READY:', spec.studentId, spec.email, 'Clearance:', clearance.overallStatus, 'Pending stages:', clearance.stages.filter((s) => s.status === 'pending').length);
  }

  await disconnectDB();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
