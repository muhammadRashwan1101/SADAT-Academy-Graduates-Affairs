import { Router } from 'express';
import {
  CertificatesController,
  requestCertificateSchema,
  reviewCertificateRequestSchema,
  revokeCertificateSchema,
} from './certificates.controller';
import { authenticate, requireRoles } from '../../middleware/auth';
import { validate } from '../../middleware/validate';

const router = Router();
const controller = new CertificatesController();

router.use(authenticate);

// Student Endpoints
router.post('/request', requireRoles('student'), validate(requestCertificateSchema), (req, res, next) =>
  controller.requestCertificate(req, res, next)
);
router.get('/my-requests', requireRoles('student'), (req, res, next) => controller.getMyRequests(req, res, next));
router.get('/my-issued', requireRoles('student'), (req, res, next) => controller.getMyIssuedCertificates(req, res, next));

// Admin Endpoints
router.get('/admin/requests', requireRoles('admin', 'department_reviewer'), (req, res, next) =>
  controller.listRequestsForAdmin(req, res, next)
);
router.patch(
  '/admin/requests/:id/review',
  requireRoles('admin'),
  validate(reviewCertificateRequestSchema),
  (req, res, next) => controller.reviewRequest(req, res, next)
);
router.get('/admin/all', requireRoles('admin', 'department_reviewer'), (req, res, next) =>
  controller.listAllCertificates(req, res, next)
);
router.patch('/admin/:id/revoke', requireRoles('admin'), validate(revokeCertificateSchema), (req, res, next) =>
  controller.revoke(req, res, next)
);

// Shared Viewers (with ownership checks)
router.get('/requests/:id', (req, res, next) => controller.getRequestById(req, res, next));
router.get('/:id', (req, res, next) => controller.getCertificateById(req, res, next));

export default router;

