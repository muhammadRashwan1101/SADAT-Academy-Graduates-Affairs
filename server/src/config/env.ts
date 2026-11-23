import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sadat_academy_db',
  jwtSecret: process.env.JWT_SECRET || 'sadat_academy_super_secret_jwt_key_2026_dev',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  uploadDir: path.resolve(__dirname, process.env.UPLOAD_DIR || '../../../uploads'),
  publicVerificationBaseUrl: process.env.PUBLIC_VERIFICATION_BASE_URL || 'http://localhost:5173/verify',
  simulatePayments: process.env.SIMULATE_PAYMENTS === 'true',
  officialVerificationFeeEgp: parseInt(process.env.OFFICIAL_VERIFICATION_FEE_EGP || '350', 10),
};

