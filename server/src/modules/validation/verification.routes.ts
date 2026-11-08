import { Router } from 'express';
import {
  VerificationController,
  companyVerificationSchema,
} from './verification.controller';
import { authenticate, requireRoles } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { verificationLimiter } from '../../middleware/rateLimiter';

const router = Router();
const controller = new VerificationController();

// Public verification endpoint (Rate limited)
router.get('/public/:serialNumber', verificationLimiter, (req, res, next) =>
  controller.publicVerify(req, res, next)
);

// Company authenticated endpoints
router.post(
  '/company/request',
  authenticate,
  requireRoles('company'),
  validate(companyVerificationSchema),
  (req, res, next) => controller.submitCompanyRequest(req, res, next)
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

// Admin endpoints
router.get('/admin/list', authenticate, requireRoles('admin', 'department_reviewer'), (req, res, next) =>
  controller.listForAdmin(req, res, next)
);

export default router;
