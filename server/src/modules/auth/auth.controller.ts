import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { z } from 'zod';

const authService = new AuthService();

export const loginSchema = z.object({
  body: z.object({
    username: z.string().min(1, 'اسم المستخدم أو البريد الإلكتروني أو الرقم الأكاديمي مطلوب'),
    password: z.string().min(1, 'كلمة المرور مطلوبة'),
  }),
});

export class AuthController {
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { username, password } = req.body;
      const result = await authService.login(username, password, req.ip);
      res.json({
        success: true,
        message: 'تم تسجيل الدخول بنجاح',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const result = await authService.getCurrentUser(userId);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}

