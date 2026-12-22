import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { config } from '../../config/env';
import { OcrScan, OcrDocType, OcrReviewStatus } from '../../models/OcrScan';
import { BadRequestError, NotFoundError } from '../../utils/errors';

const PYTHON_OCR_URL = process.env.INTELLIGENCE_RPC_URL || 'http://127.0.0.1:8000';
const OCR_DIR = path.join(config.uploadDir, 'ocr');

const ALLOWED_DOC_TYPES = new Set<OcrDocType>([
  'english_certificate',
  'arabic_certificate',
  'arabic_transcript',
  'english_transcript',
]);

const ALLOWED_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/jpg']);
const MAX_OCR_BYTES = 10 * 1024 * 1024; // 10 MB

if (!fs.existsSync(OCR_DIR)) {
  fs.mkdirSync(OCR_DIR, { recursive: true });
}

async function callPythonOcr(endpoint: string, method: 'GET' | 'POST', body?: unknown) {
  const res = await fetch(`${PYTHON_OCR_URL}${endpoint}`, {
    method,
    headers: { 
      'Content-Type': 'application/json',
      'X-Internal-Token': process.env.INTERNAL_API_SECRET || '',
     },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `OCR service error (${res.status})`);
  }
  return data as Record<string, any>;
}

export class OcrController {
  async getStatus(_req: Request, res: Response, _next: NextFunction) {
    try {
      const diag = await callPythonOcr('/internal/ocr/status', 'GET');
      res.json({ success: true, data: diag });
    } catch (err: any) {
      res.json({
        success: true,
        data: {
          tesseract_available: false,
          arabic_available: false,
          llm_fallback_configured: false,
          error: err.message,
        },
      });
    }
  }

  async listScans(req: Request, res: Response, next: NextFunction) {
    try {
      const scans = await OcrScan.find({ userId: req.user!.userId }).sort({ createdAt: -1 });
      res.json({ success: true, data: scans });
    } catch (err) {
      next(err);
    }
  }

  async extract(req: Request, res: Response, next: NextFunction) {
    try {
      const { docType, filename, mimeType, fileBase64, useLlmFallback } = req.body || {};
      const cleanDocType = String(docType || '').trim() as OcrDocType;
      const rawMime = String(mimeType || 'image/jpeg').toLowerCase().trim();
      const cleanName = String(filename || 'document.jpg').trim();
      const cleanMime = cleanName.toLowerCase().endsWith('.pdf') && (!rawMime || rawMime === 'application/octet-stream')
        ? 'application/pdf'
        : rawMime;
      const rawB64 = String(fileBase64 || '').trim();

      if (!ALLOWED_DOC_TYPES.has(cleanDocType)) {
        throw new BadRequestError('فئة المستند غير مدعومة (Unsupported document category)');
      }
      if (!ALLOWED_MIMES.has(cleanMime)) {
        throw new BadRequestError('يرجى رفع ملف PDF أو صورة بصيغة JPG أو PNG أو WEBP فقط');
      }
      if (!rawB64) {
        throw new BadRequestError('لم يتم إرفاق بيانات الملف');
      }

      const cleanB64 = rawB64.replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleanB64, 'base64');
      if (buffer.length === 0 || buffer.length > MAX_OCR_BYTES) {
        throw new BadRequestError('حجم الملف يجب أن يكون بين 1 بايت و 10 ميجابايت');
      }

      const scanUid = crypto.randomUUID();
      const ext = cleanMime.includes('pdf')
        ? '.pdf'
        : cleanMime.includes('png')
        ? '.png'
        : cleanMime.includes('webp')
        ? '.webp'
        : '.jpg';
      const storedPath = path.join(OCR_DIR, `ocr_${req.user!.userId}_${scanUid}${ext}`);
      fs.writeFileSync(storedPath, buffer);

      const ocrResult = await callPythonOcr('/internal/ocr/extract', 'POST', {
        doc_type: cleanDocType,
        image_base64: cleanB64,
        use_llm_fallback: useLlmFallback !== false,
      });

      const rawExtracted = cleanDocType.includes('transcript')
        ? ocrResult.data || {}
        : ocrResult.fields || {};
      const issues: string[] = Array.isArray(ocrResult.issues) ? ocrResult.issues : [];
      const reviewStatus: OcrReviewStatus =
        ocrResult.needs_review || issues.length > 0 ? 'needs_review' : 'extracted';

      const scan = await OcrScan.create({
        userId: req.user!.userId,
        docType: cleanDocType,
        originalFilename: cleanName,
        storedPath,
        mimeType: cleanMime,
        fileSize: buffer.length,
        extractionSource: ocrResult.source || 'ocr',
        rawExtracted,
        correctedData: rawExtracted,
        issues,
        reviewStatus,
        verifiedByInstitution: false,
        rawText: ocrResult.raw_text || '',
      });

      res.status(201).json({ success: true, data: scan });
    } catch (err) {
      next(err);
    }
  }

  async reviewScan(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { correctedData, reviewStatus } = req.body || {};
      const nextStatus: OcrReviewStatus =
        reviewStatus === 'confirmed' ? 'confirmed' : 'student_corrected';

      const scan = await OcrScan.findOne({ _id: id, userId: req.user!.userId });
      if (!scan) {
        throw new NotFoundError('سجل المسح الضوئي غير موجود');
      }

      scan.correctedData = correctedData || scan.correctedData;
      scan.reviewStatus = nextStatus;
      scan.verifiedByInstitution = false; // Human review by student never auto-verifies official records
      await scan.save();

      res.json({ success: true, data: scan });
    } catch (err) {
      next(err);
    }
  }
}
