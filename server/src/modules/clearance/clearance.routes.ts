import { Router } from 'express';
import { ClearanceController, updateStageSchema } from './clearance.controller';
import { authenticate, requireRoles } from '../../middleware/auth';
import { validate } from '../../middleware/validate';

const router = Router();
const controller = new ClearanceController();

router.use(authenticate);

router.get('/my', requireRoles('student'), (req, res, next) => controller.getMyClearance(req, res, next));
router.get('/list', requireRoles('admin', 'department_reviewer'), (req, res, next) => controller.list(req, res, next));
router.get('/eligibility/:graduateId', (req, res, next) => controller.checkEligibility(req, res, next));
router.get('/:graduateId', requireRoles('admin', 'department_reviewer'), (req, res, next) => controller.getClearanceByGraduateId(req, res, next));
router.patch('/:id/stage', requireRoles('admin', 'department_reviewer'), validate(updateStageSchema), (req, res, next) =>
  controller.updateStage(req, res, next)
);

export default router;

