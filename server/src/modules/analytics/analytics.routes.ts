import { Router } from 'express';
import { AnalyticsController } from './analytics.controller';
import { authenticate, requireRoles } from '../../middleware/auth';

const router = Router();
const controller = new AnalyticsController();

router.use(authenticate);
router.get(
  '/metrics',
  requireRoles('admin', 'department_reviewer'),
  (req, res, next) => controller.getDashboardMetrics(req, res, next)
);

export default router;
