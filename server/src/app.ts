import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { config } from './config/env';
import { errorHandler } from './middleware/errorHandler';

// Route imports
import authRoutes from './modules/auth/auth.routes';
import graduatesRoutes from './modules/graduates/graduates.routes';
import documentsRoutes from './modules/documents/documents.routes';
import clearanceRoutes from './modules/clearance/clearance.routes';
import certificatesRoutes from './modules/certificates/certificates.routes';
import delegationRoutes from './modules/delegation/delegation.routes';
import correctionsRoutes from './modules/corrections/corrections.routes';
import verificationRoutes from './modules/validation/verification.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import adminRoutes from './modules/admin/admin.routes';
import aiRoutes from './modules/ai/ai.routes';
import ocrRoutes from './modules/ocr/ocr.routes';

const app: Application = express();

// Security and utility middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin: [config.clientUrl.replace(/\/+$/, ''), 'http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
}));

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

if (config.env !== 'test') {
  app.use(morgan('dev'));
}

// Serve uploaded documents and generated certificate PDFs
app.use('/uploads', express.static(config.uploadDir));

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'Sadat Academy - Graduates Affairs Digital Services API',
    timestamp: new Date().toISOString(),
  });
});

// Mount module routes
app.use('/api/auth', authRoutes);
app.use('/api/graduates', graduatesRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/clearance', clearanceRoutes);
app.use('/api/certificates', certificatesRoutes);
app.use('/api/delegation', delegationRoutes);
app.use('/api/corrections', correctionsRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/ocr', ocrRoutes);

// Catch-all 404 for undefined routes
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'المسار المطلوب غير موجود على الخادم (API route not found)',
  });
});

// Centralized error handling
app.use(errorHandler);

export default app;

