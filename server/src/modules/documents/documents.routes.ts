import { Router } from 'express';
import { DocumentsController } from './documents.controller';
import { authenticate, requireRoles } from '../../middleware/auth';
import { documentUpload } from '../../middleware/upload';

const router = Router();
const controller = new DocumentsController();

router.use(authenticate);

// Student routes
router.post('/upload', documentUpload.single('file'), (req, res, next) => controller.upload(req, res, next));
router.get('/my', (req, res, next) => controller.getMyDocuments(req, res, next));

// Admin routes
router.get(
  '/admin/pending',
  requireRoles('admin', 'department_reviewer'),
  (req, res, next) => controller.getPendingDocuments(req, res, next)
);
router.get(
  '/owner/:ownerId',
  requireRoles('admin', 'department_reviewer'),
  (req, res, next) => controller.getDocumentsByOwner(req, res, next)
);

// Review endpoints
router.patch(
  '/:id/review',
  requireRoles('admin', 'department_reviewer'),
  (req, res, next) => controller.review(req, res, next)
);
router.patch(
  '/:id/review-with-clearance',
  requireRoles('admin', 'department_reviewer'),
  (req, res, next) => controller.reviewWithClearance(req, res, next)
);

router.delete('/:id', (req, res, next) => controller.delete(req, res, next));

export default router;
