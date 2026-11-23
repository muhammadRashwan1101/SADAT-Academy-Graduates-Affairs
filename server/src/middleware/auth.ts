import { Request, Response, NextFunction } from 'express';
import { LocalAuthenticationAdapter, TokenPayload } from '../integrations/AuthenticationAdapter';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { ClearanceDepartment, UserRole } from '../../../shared/types';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

const authAdapter = new LocalAuthenticationAdapter();

export const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('يرجى تسجيل الدخول للوصول إلى هذه الخدمة (Authentication token required)'));
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = authAdapter.verifyToken(token);
    req.user = payload;
    next();
  } catch (err) {
    return next(new UnauthorizedError('رمز الدخول منتهي الصلاحية أو غير صالح (Invalid or expired token)'));
  }
};

export const requireRoles = (...roles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }

    if (!roles.includes(req.user.role as UserRole)) {
      return next(new ForbiddenError(`غير مصرح بدورك الحالي (${req.user.role}) بالوصول إلى هذا المورد`));
    }

    next();
  };
};

export const requireClearanceReviewer = (departmentParamKey = 'department') => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }

    // Admins have overarching clearance authority
    if (req.user.role === 'admin') {
      return next();
    }

    // If department reviewer, verify matching department
    if (req.user.role === 'department_reviewer') {
      const targetDepartment = (req.body[departmentParamKey] || req.params[departmentParamKey]) as ClearanceDepartment;
      if (req.user.department && req.user.department === targetDepartment) {
        return next();
      }
      return next(new ForbiddenError(`أنت مفوض فقط لمراجعة قسم (${req.user.department}) وليس (${targetDepartment})`));
    }

    return next(new ForbiddenError('غير مصرح لك بمراجعة طلبات إخلاء الطرف'));
  };
};

