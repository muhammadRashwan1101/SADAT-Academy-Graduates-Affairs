import { Router } from 'express';
import { AiController } from './ai.controller';
import { authenticate } from '../../middleware/auth';

const router = Router();
const controller = new AiController();

router.post('/chat', authenticate, (req, res, next) => controller.chat(req, res, next));

export default router;
