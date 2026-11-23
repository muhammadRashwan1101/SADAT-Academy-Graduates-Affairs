import QRCode from 'qrcode';
import crypto from 'crypto';
import { AuditLog } from '../models/AuditLog';

/**
 * Generates an official unique Certificate Serial Number
 * Format: SADAT-YYYY-[FACULTY_CODE]-[RANDOM_HEX_6]
 * e.g. SADAT-2024-MS-7F9C2B
 */
export function generateCertificateSerialNumber(graduationYear: number, facultyPrefix = 'ADM'): string {
  const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SADAT-${graduationYear}-${facultyPrefix}-${randomHex}`;
}

/**
 * Generates an official Certificate Request Reference
 * Format: REQ-YYYYMMDD-XXXX
 */
export function generateRequestReference(prefix = 'REQ'): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${dateStr}-${randomStr}`;
}

/**
 * Generates QR Code Data URL from verification URL
 */
export async function generateQrCodeDataUrl(url: string): Promise<string> {
  return await QRCode.toDataURL(url, {
    errorCorrectionLevel: 'H',
    margin: 2,
    width: 250,
    color: {
      dark: '#183153',
      light: '#FFFFFF',
    },
  });
}

/**
 * Audit log helper
 */
export async function recordAuditLog(params: {
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  previousState?: any;
  newState?: any;
  notes?: string;
  ipAddress?: string;
}) {
  try {
    await AuditLog.create({
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      previousState: params.previousState,
      newState: params.newState,
      notes: params.notes,
      ipAddress: params.ipAddress,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('Failed to record audit log:', err);
  }
}

