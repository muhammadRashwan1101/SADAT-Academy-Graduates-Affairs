import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';
import { runSeed } from '../seeds/seed';

describe('Sadat Academy Graduates Affairs Platform — Core Workflows Integration Tests', () => {
  beforeAll(async () => {
    await connectDB();
    await runSeed();
    await connectDB(); // Ensure active connection after seed disconnect
  });

  afterAll(async () => {
    await disconnectDB();
  });

  let adminToken = '';
  let studentAhmedToken = '';
  let studentSaraToken = '';
  let companyToken = '';

  // WORKFLOW A: Authentication & Role-Based Access Control
  describe('Workflow A: Authentication', () => {
    it('should authenticate Admin user and return JWT token', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'admin@sadat.edu.eg', password: 'Admin@123456' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.role).toBe('admin');
      adminToken = res.body.data.token;
    });

    it('should authenticate Graduate user via student ID (STD-2024-001)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'STD-2024-001', password: 'Student@123456' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('student');
      studentAhmedToken = res.body.data.token;
    });

    it('should authenticate Graduate user via email (sara.khaled@sadat.edu.eg)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'sara.khaled@sadat.edu.eg', password: 'Student@123456' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('student');
      studentSaraToken = res.body.data.token;
    });

    it('should authenticate Company user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'hr@vodafone-eg.com', password: 'Company@123456' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('company');
      companyToken = res.body.data.token;
    });

    it('should reject invalid credentials with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'admin@sadat.edu.eg', password: 'WRONG_PASSWORD' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject unauthorized requests to protected admin endpoints without token', async () => {
      const res = await request(app).get('/api/admin/users');
      expect(res.status).toBe(401);
    });

    it('should block Student from accessing Admin routes with 403', async () => {
      const res = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${studentAhmedToken}`);
      expect(res.status).toBe(403);
    });
  });

  // WORKFLOW B: Graduate Profile & Documents
  describe('Workflow B: Graduate Profile & Documents', () => {
    it('should allow student to fetch their own profile', async () => {
      const res = await request(app)
        .get('/api/graduates/me')
        .set('Authorization', `Bearer ${studentAhmedToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.graduate.studentId).toBe('STD-2024-001');
      expect(res.body.data.graduate.personalInformation.fullNameAr).toContain('أحمد');
      expect(res.body.data.clearance.overallStatus).toBe('completed');
    });

    it('should allow student to fetch their uploaded documents', async () => {
      const res = await request(app)
        .get('/api/documents/my')
        .set('Authorization', `Bearer ${studentAhmedToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // WORKFLOW C & D: Four-Department Clearance & Certificate Request Eligibility
  describe('Workflow C & D: Clearance Enforcement & Certificate Request', () => {
    it('should block Sara from requesting certificate because her clearance is incomplete', async () => {
      const res = await request(app)
        .post('/api/certificates/request')
        .set('Authorization', `Bearer ${studentSaraToken}`)
        .send({
          certificateType: 'graduation_certificate_ar',
          numberOfCopies: 1,
          purpose: 'محاولة طلب بدون استكمال إخلاء الطرف',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('لا يمكنك طلب استخراج شهادة قبل استكمال إخلاء الطرف');
    });

    it('should allow Ahmed to request certificate because his clearance is completed', async () => {
      const res = await request(app)
        .post('/api/certificates/request')
        .set('Authorization', `Bearer ${studentAhmedToken}`)
        .send({
          certificateType: 'graduation_certificate_en',
          numberOfCopies: 1,
          purpose: 'التقديم على منحة دراسية دولية',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.requestReference).toMatch(/^REQ-/);
      expect(res.body.data.requestStatus).toBe('submitted');
    });
  });

  // WORKFLOW E & F: Administrative Review and Certificate Issuance
  describe('Workflow E & F: Administrative Review & Issuance', () => {
    it('should allow Admin to list certificate requests', async () => {
      const res = await request(app)
        .get('/api/certificates/admin/requests')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.requests.length).toBeGreaterThan(0);
    });

    it('should allow Admin to approve request and automatically issue certificate with unique serial and PDF', async () => {
      // Find the submitted request for Omar or Ahmed
      const listRes = await request(app)
        .get('/api/certificates/admin/requests?status=submitted')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(listRes.body.data.requests.length).toBeGreaterThan(0);
      const pendingReq = listRes.body.data.requests[0];

      const reviewRes = await request(app)
        .patch(`/api/certificates/admin/requests/${pendingReq._id}/review`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          decision: 'approved',
          comments: 'تم التحقق من استيفاء المتطلبات واعتماد الإصدار رسمياً',
          autoIssue: true,
        });

      expect(reviewRes.status).toBe(200);
      expect(reviewRes.body.success).toBe(true);
      expect(reviewRes.body.data.certificate).toBeDefined();
      expect(reviewRes.body.data.certificate.serialNumber).toMatch(/^SADAT-\d{4}-/);
      expect(reviewRes.body.data.certificate.pdfUrl).toBeDefined();
      expect(reviewRes.body.data.certificate.qrCodeDataUrl).toBeDefined();
    });
  });

  // WORKFLOW G: Certificate Verification & QR Lookup
  describe('Workflow G: Public Certificate Verification', () => {
    it('should verify the seeded certificate SADAT-2024-ADM-88F4A1 and return authentic status', async () => {
      const res = await request(app).get('/api/verification/public/SADAT-2024-ADM-88F4A1');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.status).toBe('valid');
      expect(res.body.data.isAuthentic).toBe(true);
      expect(res.body.data.studentNameAr).toContain('أحمد');
      expect(res.body.data.facultyAr).toContain('العلوم الإدارية');
      // Crucial security requirement: ensure private data is NOT exposed
      expect((res.body.data as any).nationalId).toBeUndefined();
      expect((res.body.data as any).phone).toBeUndefined();
      expect((res.body.data as any).address).toBeUndefined();
    });

    it('should return 404 with not_found status for non-existent certificate serial', async () => {
      const res = await request(app).get('/api/verification/public/SADAT-NONEXISTENT-999');

      expect(res.status).toBe(404);
      expect(res.body.status).toBe('not_found');
      expect(res.body.data.isAuthentic).toBe(false);
    });
  });

  // WORKFLOW H: Company Verification & Payment Handoff
  describe('Workflow H: Company Verification', () => {
    let createdReqId = '';

    it('should allow Company to submit a verification request', async () => {
      const res = await request(app)
        .post('/api/verification/company/request')
        .set('Authorization', `Bearer ${companyToken}`)
        .send({
          certificateSerialNumber: 'SADAT-2024-ADM-88F4A1',
          candidateName: 'أحمد محمود إبراهيم السيد',
          purpose: 'تدقيق أمني وتوظيف',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.verificationRequest.paymentStatus).toBe('pending');
      createdReqId = res.body.data.verificationRequest._id;
    });

    it('should confirm payment through PaymentAdapter and return verified result', async () => {
      const res = await request(app)
        .post(`/api/verification/company/${createdReqId}/confirm-payment`)
        .set('Authorization', `Bearer ${companyToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.paymentStatus).toBe('completed');
      expect(res.body.data.verificationStatus).toBe('verified');
      expect(res.body.data.resultSnapshot.isAuthentic).toBe(true);
    });

    it('should allow company to view only its own verification history', async () => {
      const res = await request(app)
        .get('/api/verification/company/history')
        .set('Authorization', `Bearer ${companyToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('should block company from accessing student private profile directly', async () => {
      const res = await request(app)
        .get('/api/graduates/me')
        .set('Authorization', `Bearer ${companyToken}`);

      expect(res.status).toBe(403);
    });
  });

  // WORKFLOW I & J: Delegation & Correction
  describe('Workflow I & J: Delegation & Data Correction', () => {
    it('should allow student to submit delegation request', async () => {
      const res = await request(app)
        .post('/api/delegation')
        .set('Authorization', `Bearer ${studentSaraToken}`)
        .send({
          representativeName: 'محمد خالد عبد الرحمن علي',
          representativeNationalId: '29801010105555',
          representativePhone: '01011223344',
          relationship: 'شقيق الخريجة',
          reason: 'وجود الخريجة خارج المحافظة لظروف العمل',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('pending');
    });

    it('should allow student to submit data correction request', async () => {
      const res = await request(app)
        .post('/api/corrections')
        .set('Authorization', `Bearer ${studentSaraToken}`)
        .send({
          fieldToCorrect: 'personalInformation.phone',
          fieldLabel: 'رقم الهاتف الشخصي',
          existingValue: '01198765432',
          requestedValue: '01198760000',
          reason: 'تغيير شريحة الهاتف',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('pending');
    });
  });

  // OPERATIONAL DASHBOARD & ANALYTICS
  describe('Operational Dashboard & Analytics', () => {
    it('should return operational metrics reflecting real database records', async () => {
      const res = await request(app)
        .get('/api/analytics/metrics')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.totalGraduates).toBeGreaterThan(0);
      expect(res.body.data.summary.issuedCertificates).toBeGreaterThan(0);
      expect(res.body.data.departmentBreakdown.student_affairs).toBeDefined();
      expect(res.body.data.departmentBreakdown.finance).toBeDefined();
    });
  });
});
