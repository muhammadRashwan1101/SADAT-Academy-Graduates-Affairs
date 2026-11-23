import { Router } from 'express';
import { NotificationsController } from './notifications.controller';
import { authenticate } from '../../middleware/auth';

const router = Router();
const controller = new NotificationsController();

router.use(authenticate);

router.get('/', (req, res, next) => controller.getMyNotifications(req, res, next));
router.patch('/:id/read', (req, res, next) => controller.markAsRead(req, res, next));
router.patch('/read-all', (req, res, next) => controller.markAllAsRead(req, res, next));

export default router;

