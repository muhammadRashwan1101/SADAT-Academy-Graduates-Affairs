import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';

export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction) => {
  logger.error(`Error: ${err.message}`, { stack: err.stack, details: err.details });

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      details: err.details || null,
    });
  }

  // Handle Mongoose Duplicate Key Error (E11000)
  if (err.name === 'MongoServerError' && err.code === 11000) {
    const keys = Object.keys(err.keyValue || {});
    return res.status(409).json({
      success: false,
      message: `سجل مكرر: القيمة المدخلة في (${keys.join(', ')}) مسجلة بالفعل بالنظام.`,
    });
  }

  // Handle Mongoose Validation Error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e: any) => e.message);
    return res.status(400).json({
      success: false,
      message: 'خطأ في التحقق من صحة البيانات',
      details: messages,
    });
  }

  // Default fallback
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'حدث خطأ غير متوقع في الخادم، يرجى المحاولة لاحقاً' 
    : err.message || 'Internal Server Error';

  return res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};

