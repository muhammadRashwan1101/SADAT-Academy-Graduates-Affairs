import { Router } from 'express';
import { GraduatesController, updateContactSchema } from './graduates.controller';
import { authenticate, requireRoles } from '../../middleware/auth';
import { validate } from '../../middleware/validate';

const router = Router();
const controller = new GraduatesController();

router.use(authenticate);

router.get('/me', requireRoles('student'), (req, res, next) => controller.getMyProfile(req, res, next));
router.get('/search', requireRoles('admin', 'department_reviewer'), (req, res, next) => controller.search(req, res, next));
router.get('/:id', requireRoles('admin', 'department_reviewer'), (req, res, next) => controller.getGraduateById(req, res, next));
router.patch('/:id/contact', validate(updateContactSchema), (req, res, next) => controller.updateContact(req, res, next));

export default router;

