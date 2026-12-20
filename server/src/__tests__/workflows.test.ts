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

  // WORKFLOW K: Document Review, Clearance Synchronization & Date Filtering
  describe('Workflow K: Document Reviews, Clearance Synchronization & KPI Date Filtering', () => {
    let uploadedDocId = '';
    let saraClearanceId = '';

    it('Scenario A: should allow student to upload document, notify admins, and show in pending list', async () => {
      // 1. Student uploads document
      const uploadRes = await request(app)
        .post('/api/documents/upload')
        .set('Authorization', `Bearer ${studentSaraToken}`)
        .field('documentType', 'clearance_receipt')
        .field('title', 'إيصال سداد الرسوم المالية')
        .attach('file', Buffer.from('%PDF-1.4 test dummy pdf content'), 'finance_receipt.pdf');

      expect(uploadRes.status).toBe(201);
      expect(uploadRes.body.success).toBe(true);
      expect(uploadRes.body.data.reviewStatus).toBe('pending');
      uploadedDocId = uploadRes.body.data._id;

      // 2. Admin receives notification for the new document
      const notifRes = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(notifRes.status).toBe(200);
      const docNotif = notifRes.body.data.notifications.find(
        (n: any) => n.relatedEntity?.entityId === uploadedDocId
      );
      expect(docNotif).toBeDefined();
      expect(docNotif.title).toContain('مستند جديد يتطلب المراجعة');

      // 3. Document appears in admin pending review list with graduate details
      const pendingRes = await request(app)
        .get('/api/documents/admin/pending?status=pending')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(pendingRes.status).toBe(200);
      expect(pendingRes.body.data.documents.length).toBeGreaterThan(0);
      const found = pendingRes.body.data.documents.find((d: any) => d._id === uploadedDocId);
      expect(found).toBeDefined();
      expect(found.graduate).toBeDefined();
      expect(found.graduate.studentId).toBe('STD-2024-002');
      saraClearanceId = found.graduate.clearanceId;
    });

    it('Scenario B: should approve document and automatically synchronize clearance matrix', async () => {
      // Verify initial clearance state has finance pending/unapproved
      const initialClearanceRes = await request(app)
        .get('/api/clearance/my')
        .set('Authorization', `Bearer ${studentSaraToken}`);
      const initialFinanceStage = initialClearanceRes.body.data.clearance.stages.find(
        (s: any) => s.department === 'finance'
      );
      expect(initialFinanceStage.status).not.toBe('approved');

      // Admin reviews and approves document WITH automatic clearance update
      const reviewRes = await request(app)
        .patch(`/api/documents/${uploadedDocId}/review-with-clearance`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'approved',
          comment: 'تم التحقق من إيصال السداد البنكي واعتماده رسمياً',
          clearanceDept: 'finance',
          clearanceId: saraClearanceId,
        });

      expect(reviewRes.status).toBe(200);
      expect(reviewRes.body.success).toBe(true);
      expect(reviewRes.body.data.document.reviewStatus).toBe('approved');
      expect(reviewRes.body.data.clearance).toBeDefined();

      // Verify that finance clearance stage is now automatically approved
      const updatedClearanceRes = await request(app)
        .get('/api/clearance/my')
        .set('Authorization', `Bearer ${studentSaraToken}`);
      const updatedFinanceStage = updatedClearanceRes.body.data.clearance.stages.find(
        (s: any) => s.department === 'finance'
      );
      expect(updatedFinanceStage.status).toBe('approved');
      expect(updatedFinanceStage.comments).toContain('تمت الموافقة تلقائياً بعد اعتماد المستند');

      // Verify student received approval notification
      const studentNotifRes = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${studentSaraToken}`);
      const approvalNotif = studentNotifRes.body.data.notifications.find(
        (n: any) => n.relatedEntity?.entityId === uploadedDocId
      );
      expect(approvalNotif).toBeDefined();
      expect(approvalNotif.type).toBe('success');
    });

    it('Scenario C: should reject document or request correction with comment and notify student', async () => {
      // 1. Upload another document to test rejection
      const uploadRes = await request(app)
        .post('/api/documents/upload')
        .set('Authorization', `Bearer ${studentSaraToken}`)
        .field('documentType', 'military_service')
        .field('title', 'شهادة أداء الخدمة العسكرية غير الواضحة')
        .attach('file', Buffer.from('dummy image content'), 'military.jpg');

      const docToRejectId = uploadRes.body.data._id;

      // 2. Reject requiring comment
      const badRejectRes = await request(app)
        .patch(`/api/documents/${docToRejectId}/review-with-clearance`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'needs_correction', comment: '' });
      expect(badRejectRes.status).toBe(400);

      // 3. Reject with valid reason
      const rejectRes = await request(app)
        .patch(`/api/documents/${docToRejectId}/review-with-clearance`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'needs_correction',
          comment: 'الصورة غير واضحة والختم غير مقروء، يرجى مسح المستند ضوئياً بجودة عالية',
        });

      expect(rejectRes.status).toBe(200);
      expect(rejectRes.body.data.document.reviewStatus).toBe('rejected');

      // 4. Student receives warning notification
      const studentNotifRes = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${studentSaraToken}`);
      const rejectNotif = studentNotifRes.body.data.notifications.find(
        (n: any) => n.relatedEntity?.entityId === docToRejectId
      );
      expect(rejectNotif).toBeDefined();
      expect(rejectNotif.type).toBe('warning');
      expect(rejectNotif.message).toContain('مسح المستند');
    });

    it('Scenario D: should filter KPI metrics by period (this_week, this_month, this_term, this_year, custom)', async () => {
      // This week
      const weekRes = await request(app)
        .get('/api/analytics/metrics?period=this_week')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(weekRes.status).toBe(200);
      expect(weekRes.body.data.period).toBe('this_week');
      expect(weekRes.body.data.summary).toBeDefined();

      // This month
      const monthRes = await request(app)
        .get('/api/analytics/metrics?period=this_month')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(monthRes.status).toBe(200);
      expect(monthRes.body.data.period).toBe('this_month');

      // This academic term
      const termRes = await request(app)
        .get('/api/analytics/metrics?period=this_term')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(termRes.status).toBe(200);
      expect(termRes.body.data.period).toBe('this_term');

      // This year
      const yearRes = await request(app)
        .get('/api/analytics/metrics?period=this_year')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(yearRes.status).toBe(200);
      expect(yearRes.body.data.period).toBe('this_year');

      // Custom date range
      const customRes = await request(app)
        .get('/api/analytics/metrics?period=custom&startDate=2026-01-01&endDate=2026-12-31')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(customRes.status).toBe(200);
      expect(customRes.body.data.period).toBe('custom');
      expect(customRes.body.data.dateRange).toBeDefined();
    });
  });

  // WORKFLOW L: Public Fawry Verification & Institutional Company Contracts
  describe('Workflow L: Public FawryPay Verification & Institutional Company Contracts', () => {
    let publicPaymentIntentId: string;
    let publicVerificationRequestId: string;

    it('Scenario A: Public visitor checks certificate eligibility and sees fee without sensitive student PII', async () => {
      const res = await request(app).get('/api/verification/public/eligibility/SADAT-2024-ADM-88F4A1');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isEligible).toBe(true);
      expect(res.body.data.feeAmount).toBe(350);
      expect(res.body.data.currency).toBe('EGP');
      expect(res.body.data.provider).toBe('FawryPay');
      // Crucial: ensure student private details are NOT returned before payment
      expect((res.body.data as any).studentNameAr).toBeUndefined();
      expect((res.body.data as any).gpa).toBeUndefined();
    });

    it('Scenario B: Public visitor initiates payment intent and confirms successfully with FawryPay', async () => {
      // 1. Initiate payment
      const initRes = await request(app)
        .post('/api/verification/public/initiate-payment')
        .send({
          serialNumber: 'SADAT-2024-ADM-88F4A1',
          payerEmail: 'visitor@example.com',
          payerPhone: '01012345678',
        });

      expect(initRes.status).toBe(201);
      expect(initRes.body.success).toBe(true);
      expect(initRes.body.data.paymentIntentId).toBeDefined();
      expect(initRes.body.data.merchantRefNum).toMatch(/^PUB-PAY-/);
      expect(initRes.body.data.amount).toBe(350);

      publicPaymentIntentId = initRes.body.data.paymentIntentId;

      // 2. Confirm payment with Fawry adapter simulation
      const confirmRes = await request(app)
        .post('/api/verification/public/confirm-payment')
        .send({
          paymentIntentId: publicPaymentIntentId,
          simulateScenario: 'success',
        });

      expect(confirmRes.status).toBe(200);
      expect(confirmRes.body.success).toBe(true);
      expect(confirmRes.body.data.payment.status).toBe('completed');
      expect(confirmRes.body.data.payment.transactionId).toBeDefined();
      // Now authenticated details are unsealed
      expect(confirmRes.body.data.result.isAuthentic).toBe(true);
      expect(confirmRes.body.data.result.studentNameAr).toContain('أحمد');
      expect(confirmRes.body.data.result.issuingAuthority).toContain('أكاديمية السادات');
    });

    it('Scenario C: Public payment decline keeps certificate unsealed and returns error', async () => {
      const initRes = await request(app)
        .post('/api/verification/public/initiate-payment')
        .send({
          serialNumber: 'SADAT-2024-ADM-88F4A1',
          payerEmail: 'declined@example.com',
        });

      expect(initRes.status).toBe(201);

      const declineRes = await request(app)
        .post('/api/verification/public/confirm-payment')
        .send({
          paymentIntentId: initRes.body.data.paymentIntentId,
          simulateScenario: 'failure',
        });

      expect(declineRes.status).toBe(400);
      expect(declineRes.body.success).toBe(false);
      expect(declineRes.body.message).toContain('رفض');
    });

    it('Scenario D: Company requests institutional agreement and Admin approves with quota allowance', async () => {
      // 1. Company submits contract request
      const reqRes = await request(app)
        .post('/api/verification/company/contract-request')
        .set('Authorization', `Bearer ${companyToken}`)
        .send({
          requestedQuota: 50,
          planName: 'باقة التوظيف السنوية - 50 فحص',
          notes: 'اتفاقية فحص وتدقيق مرشحي التوظيف الجدد لعام 2026',
        });

      expect(reqRes.status).toBe(201);
      expect(reqRes.body.success).toBe(true);
      expect(reqRes.body.data.status).toBe('pending_approval');
      expect(reqRes.body.data.requestedQuota).toBe(50);

      // 2. Admin retrieves contracts
      const adminListRes = await request(app)
        .get('/api/verification/admin/contracts')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(adminListRes.status).toBe(200);
      expect(adminListRes.body.success).toBe(true);
      const companyEntry = adminListRes.body.data.contracts.find((c: any) => c.status === 'pending_approval');
      expect(companyEntry).toBeDefined();

      // 3. Admin approves contract with 50 checks
      const approveRes = await request(app)
        .patch(`/api/verification/admin/contracts/${companyEntry.companyId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          action: 'approve',
          totalAllowance: 50,
          durationMonths: 12,
          discountedFeePerCheck: 200,
          notes: 'معتمد بقرار مجلس الإدارة رقم 88',
        });

      expect(approveRes.status).toBe(200);
      expect(approveRes.body.success).toBe(true);
      expect(approveRes.body.data.status).toBe('active');
      expect(approveRes.body.data.totalAllowance).toBe(50);
      expect(approveRes.body.data.usedAllowance).toBe(0);

      // 4. Company checks contract status
      const statusRes = await request(app)
        .get('/api/verification/company/contract-status')
        .set('Authorization', `Bearer ${companyToken}`);

      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.hasActiveContract).toBe(true);
      expect(statusRes.body.data.remainingAllowance).toBe(50);
    });

    it('Scenario E: Company with active contract performs verification without per-transaction fee and atomically deducts quota', async () => {
      const verifyRes = await request(app)
        .post('/api/verification/company/request')
        .set('Authorization', `Bearer ${companyToken}`)
        .send({
          certificateSerialNumber: 'SADAT-2024-ADM-88F4A1',
          candidateName: 'أحمد محمود علي',
          purpose: 'استكمال مسوغات التعيين - فحص الرصيد التعاقدي',
        });

      expect(verifyRes.status).toBe(201);
      expect(verifyRes.body.success).toBe(true);
      expect(verifyRes.body.data.usedContractAllowance).toBe(true);
      expect(verifyRes.body.data.paymentStatus).toBe('contract_allowance');
      expect(verifyRes.body.data.verificationStatus).toBe('verified');
      expect(verifyRes.body.data.remainingAllowance).toBe(49);
    });

    it('Scenario F: Admin suspends contract and company cannot consume contract allowance', async () => {
      // 1. Get company id
      const contractsRes = await request(app)
        .get('/api/verification/admin/contracts')
        .set('Authorization', `Bearer ${adminToken}`);
      const activeContract = contractsRes.body.data.contracts.find((c: any) => c.status === 'active');
      expect(activeContract).toBeDefined();

      // 2. Admin suspends contract
      const suspendRes = await request(app)
        .patch(`/api/verification/admin/contracts/${activeContract.companyId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          action: 'suspend',
          notes: 'إيقاف مؤقت لمراجعة السجل التجاري',
        });

      expect(suspendRes.status).toBe(200);
      expect(suspendRes.body.data.status).toBe('suspended');

      // 3. Company checks status - hasActiveContract is now false
      const statusRes = await request(app)
        .get('/api/verification/company/contract-status')
        .set('Authorization', `Bearer ${companyToken}`);

      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.hasActiveContract).toBe(false);
      expect(statusRes.body.data.contract.status).toBe('suspended');
    });
  });

  describe('Workflow M: Legacy Paper Certificate Upload & Manual Admin Verification', () => {
    let publicLegacyRef = '';
    let companyLegacyId = '';

    it('Scenario A: Public visitor uploads legacy certificate scan & metadata for manual admin review', async () => {
      const res = await request(app)
        .post('/api/verification/public/legacy-request')
        .attach('certificateFile', Buffer.from('%PDF-1.4 Legacy Certificate Scan'), 'legacy_cert_2004.pdf')
        .field('graduateFullNameAr', 'طارق محمد عبد الحميد الشناوي')
        .field('graduateFullNameEn', 'Tarek Mohamed Abdelhamid')
        .field('faculty', 'كلية العلوم الإدارية')
        .field('department', 'إدارة الأعمال')
        .field('graduationYear', '2004')
        .field('graduationRound', 'may')
        .field('gradeEquivalent', 'جيد جداً')
        .field('certificateType', 'graduation_certificate_ar')
        .field('paperCertificateNumber', 'ARCH-2004-991')
        .field('purpose', 'توثيق شهادة قديمة للتعيين بالخارج')
        .field('requesterName', 'شركة النيل القابضة')
        .field('requesterEmail', 'verify@nileholding.com');

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.verificationType).toBe('legacy_upload');
      expect(res.body.data.verificationStatus).toBe('in_review');
      expect(res.body.data.referenceNumber).toMatch(/^LEG-/);
      publicLegacyRef = res.body.data.referenceNumber;
    });

    it('Scenario B: Admin reviews uploaded legacy certificate and manually approves it', async () => {
      const listRes = await request(app)
        .get('/api/verification/admin/list?verificationType=legacy_upload')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(listRes.status).toBe(200);
      const item = listRes.body.data.requests.find((r: any) => r.referenceNumber === publicLegacyRef);
      expect(item).toBeDefined();
      expect(item.uploadedCertificate?.fileUrl).toMatch(/^\/uploads\/documents\//);

      const approveRes = await request(app)
        .patch(`/api/verification/admin/${item._id}/review`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          decision: 'approved',
          reviewComments: 'تمت المطابقة مع سجل الخريجين الورقي لعام 2004 بملف رقم 991.',
        });

      expect(approveRes.status).toBe(200);
      expect(approveRes.body.data.verificationStatus).toBe('verified');
      expect(approveRes.body.data.resultSnapshot?.isAuthentic).toBe(true);

      const statusRes = await request(app).get(`/api/verification/public/legacy-status/${publicLegacyRef}`);
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.verificationStatus).toBe('verified');
      expect(statusRes.body.data.resultSnapshot?.studentNameAr).toBe('طارق محمد عبد الحميد الشناوي');
    });

    it('Scenario C: Company submits legacy certificate and Admin rejects with mismatch reason', async () => {
      const res = await request(app)
        .post('/api/verification/company/legacy-request')
        .set('Authorization', `Bearer ${companyToken}`)
        .attach('certificateFile', Buffer.from('%PDF-1.4 Legacy Fake Scan'), 'old_cert_mismatch.pdf')
        .field('graduateFullNameAr', 'شخص غير مقيد بالأرشيف')
        .field('faculty', 'كلية العلوم الإدارية')
        .field('department', 'المحاسبة')
        .field('graduationYear', '1999')
        .field('gradeEquivalent', 'ممتاز')
        .field('certificateType', 'graduation_certificate_ar')
        .field('purpose', 'تدقيق وظيفي');

      expect(res.status).toBe(201);
      companyLegacyId = res.body.data.verificationRequest._id;

      const rejectRes = await request(app)
        .patch(`/api/verification/admin/${companyLegacyId}/review`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          decision: 'rejected',
          reviewComments: 'البيانات والختم غير مطابقين لدفتر تخرج عام 1999.',
        });

      expect(rejectRes.status).toBe(200);
      expect(rejectRes.body.data.verificationStatus).toBe('rejected');
      expect(rejectRes.body.data.adminReview?.decision).toBe('rejected');
    });
  });
});

