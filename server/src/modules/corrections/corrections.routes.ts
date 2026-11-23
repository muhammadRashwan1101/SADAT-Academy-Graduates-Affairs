import { Router } from 'express';
import { CorrectionsController, createCorrectionSchema, reviewCorrectionSchema } from './corrections.controller';
import { authenticate, requireRoles } from '../../middleware/auth';
import { validate } from '../../middleware/validate';

const router = Router();
const controller = new CorrectionsController();

router.use(authenticate);

router.post('/', requireRoles('student'), validate(createCorrectionSchema), (req, res, next) =>
  controller.create(req, res, next)
);
router.get('/my', requireRoles('student'), (req, res, next) => controller.getMyCorrections(req, res, next));
router.get('/admin', requireRoles('admin', 'department_reviewer'), (req, res, next) =>
  controller.listForAdmin(req, res, next)
);
router.patch('/:id/review', requireRoles('admin'), validate(reviewCorrectionSchema), (req, res, next) =>
  controller.review(req, res, next)
);

export default router;

