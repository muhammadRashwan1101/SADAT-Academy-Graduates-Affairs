export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public details?: any;

  constructor(message: string, statusCode = 500, details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'المورد المطلوب غير موجود (Resource Not Found)') {
    super(message, 404);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'جلسة العمل غير صالحة أو غير مسجل الدخول (Unauthorized)') {
    super(message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'ليس لديك الصلاحية لتنفيذ هذا الإجراء (Forbidden)') {
    super(message, 403);
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, details);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
  }
}

