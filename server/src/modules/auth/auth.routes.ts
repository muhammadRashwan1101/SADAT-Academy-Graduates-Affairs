import { Router } from 'express';
import { AuthController, loginSchema } from './auth.controller';
import { validate } from '../../middleware/validate';
import { authenticate } from '../../middleware/auth';
import { authLimiter } from '../../middleware/rateLimiter';

const router = Router();
const controller = new AuthController();

router.post('/login', authLimiter, validate(loginSchema), (req, res, next) => controller.login(req, res, next));
router.get('/me', authenticate, (req, res, next) => controller.me(req, res, next));

export default router;

