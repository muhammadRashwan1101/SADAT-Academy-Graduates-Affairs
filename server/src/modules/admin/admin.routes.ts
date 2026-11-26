import { Router } from 'express';
import { AdminController, createUserSchema } from './admin.controller';
import { authenticate, requireRoles } from '../../middleware/auth';
import { validate } from '../../middleware/validate';

const router = Router();
const controller = new AdminController();

router.use(authenticate);

// Global multi-model search for anyone/anything in the system (accessible by admin & reviewer)
router.get('/global-search', requireRoles('admin', 'department_reviewer'), (req, res, next) =>
  controller.globalSearch(req, res, next)
);

router.use(requireRoles('admin'));

router.get('/users', (req, res, next) => controller.listUsers(req, res, next));
router.post('/users', validate(createUserSchema), (req, res, next) => controller.createUser(req, res, next));
router.patch('/users/:id/toggle-status', (req, res, next) => controller.toggleUserStatus(req, res, next));
router.get('/audit-logs', (req, res, next) => controller.getAuditLogs(req, res, next));

export default router;

