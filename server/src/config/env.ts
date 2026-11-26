import dotenv from 'dotenv';
import path from 'path';

const isTest = process.env.NODE_ENV === 'test';
const envFileName = isTest ? '../../.env.test' : '../../.env';

dotenv.config({
  path: path.resolve(__dirname, envFileName),
  override: isTest,
});

const resolvedEnv = process.env.NODE_ENV || 'development';
const defaultMongoUri = resolvedEnv === 'test'
  ? 'mongodb://127.0.0.1:27017/sadat_academy_test_db'
  : 'mongodb://127.0.0.1:27017/sadat_academy_db';

const resolvedMongoUri = process.env.MONGODB_URI || defaultMongoUri;

if (resolvedEnv === 'test') {
  const uriLower = resolvedMongoUri.toLowerCase();
  if (uriLower.includes('sadat_academy_db') && !uriLower.includes('test') && !uriLower.includes('verify')) {
    const errMsg = `[CRITICAL SAFETY VIOLATION] Test environment configured to connect to primary database "${resolvedMongoUri}". Refusing to load environment!`;
    console.error(errMsg);
    throw new Error(errMsg);
  }
}

export const config = {
  env: resolvedEnv,
  port: parseInt(process.env.PORT || (resolvedEnv === 'test' ? '5001' : '5000'), 10),
  mongodbUri: resolvedMongoUri,
  jwtSecret: process.env.JWT_SECRET || (resolvedEnv === 'test' ? 'sadat_academy_test_jwt_secret_key_2026' : 'sadat_academy_super_secret_jwt_key_2026_dev'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || (resolvedEnv === 'test' ? '1d' : '7d'),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  uploadDir: path.resolve(__dirname, process.env.UPLOAD_DIR || (resolvedEnv === 'test' ? '../../../uploads_test' : '../../../uploads')),
  publicVerificationBaseUrl: process.env.PUBLIC_VERIFICATION_BASE_URL || 'http://localhost:5173/verify',
  simulatePayments: process.env.SIMULATE_PAYMENTS === 'true',
  officialVerificationFeeEgp: parseInt(process.env.OFFICIAL_VERIFICATION_FEE_EGP || '350', 10),
};


