import { Router } from 'express';
import {
  VerificationController,
  companyVerificationSchema,
  contractRequestSchema,
} from './verification.controller';
import { authenticate, requireRoles } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { verificationLimiter } from '../../middleware/rateLimiter';
import { documentUpload } from '../../middleware/upload';

const router = Router();
const controller = new VerificationController();

// ── Public verification & Fawry payment flow (Rate limited) ──────────────────
router.get('/public/eligibility/:serialNumber', verificationLimiter, (req, res, next) =>
  controller.checkPublicEligibility(req, res, next)
);
router.post('/public/initiate-payment', verificationLimiter, (req, res, next) =>
  controller.initiatePublicPayment(req, res, next)
);
router.post('/public/confirm-payment', verificationLimiter, (req, res, next) =>
  controller.confirmPublicPaymentAndVerify(req, res, next)
);

// Public legacy (old paper) certificate verification via file upload & manual admin review
router.post(
  '/public/legacy-request',
  verificationLimiter,
  documentUpload.single('certificateFile'),
  (req, res, next) => controller.submitPublicLegacyRequest(req, res, next)
);
router.get('/public/legacy-status/:referenceNumber', verificationLimiter, (req, res, next) =>
  controller.getPublicLegacyStatus(req, res, next)
);

// Backward-compatible direct lookup route for authorized/internal callers & QR scanners
router.get('/public/:serialNumber', verificationLimiter, (req, res, next) =>
  controller.publicVerify(req, res, next)
);

// ── Company authenticated endpoints ──────────────────────────────────────────
router.post(
  '/company/request',
  authenticate,
  requireRoles('company'),
  validate(companyVerificationSchema),
  (req, res, next) => controller.submitCompanyRequest(req, res, next)
);
router.post(
  '/company/legacy-request',
  authenticate,
  requireRoles('company'),
  documentUpload.single('certificateFile'),
  (req, res, next) => controller.submitCompanyLegacyRequest(req, res, next)
);
router.post(
  '/company/:requestId/confirm-payment',
  authenticate,
  requireRoles('company'),
  (req, res, next) => controller.confirmPaymentAndVerify(req, res, next)
);
router.get('/company/history', authenticate, requireRoles('company'), (req, res, next) =>
  controller.getCompanyHistory(req, res, next)
);

// ── Institutional contracts ──────────────────────────────────────────────────
router.post(
  '/company/contract-request',
  authenticate,
  requireRoles('company'),
  validate(contractRequestSchema),
  (req, res, next) => controller.requestInstitutionalContract(req, res, next)
);
router.get('/company/contract-status', authenticate, requireRoles('company'), (req, res, next) =>
  controller.getCompanyContractStatus(req, res, next)
);

// ── Admin endpoints ──────────────────────────────────────────────────────────
router.get('/admin/list', authenticate, requireRoles('admin', 'department_reviewer'), (req, res, next) =>
  controller.listForAdmin(req, res, next)
);
router.patch(
  '/admin/:requestId/review',
  authenticate,
  requireRoles('admin', 'department_reviewer'),
  (req, res, next) => controller.reviewLegacyRequestByAdmin(req, res, next)
);
router.get('/admin/contracts', authenticate, requireRoles('admin'), (req, res, next) =>
  controller.listContractsForAdmin(req, res, next)
);
router.patch('/admin/contracts/:companyId', authenticate, requireRoles('admin'), (req, res, next) =>
  controller.updateContractByAdmin(req, res, next)
);

export default router;
