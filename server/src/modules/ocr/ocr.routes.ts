import { Router } from 'express';
import { OcrController } from './ocr.controller';
import { authenticate, requireRoles } from '../../middleware/auth';

const router = Router();
const controller = new OcrController();

router.get('/status', authenticate, (req, res, next) => controller.getStatus(req, res, next));
router.get('/scans', authenticate, requireRoles('student'), (req, res, next) => controller.listScans(req, res, next));
router.post('/extract', authenticate, requireRoles('student'), (req, res, next) => controller.extract(req, res, next));
router.put('/scans/:id/review', authenticate, requireRoles('student'), (req, res, next) => controller.reviewScan(req, res, next));

export default router;
