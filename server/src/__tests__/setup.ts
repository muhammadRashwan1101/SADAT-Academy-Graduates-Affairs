import dotenv from 'dotenv';
import path from 'path';

// Force NODE_ENV to test
process.env.NODE_ENV = 'test';

// Explicitly load .env.test with override
const envTestPath = path.resolve(__dirname, '../../.env.test');
dotenv.config({ path: envTestPath, override: true });

// Strict safety check: Fail immediately if targeting primary development database
const currentUri = process.env.MONGODB_URI || '';
const uriLower = currentUri.toLowerCase();

if (
  uriLower.includes('sadat_academy_db') &&
  !uriLower.includes('test') &&
  !uriLower.includes('verify')
) {
  const errMsg = `[CRITICAL SAFETY VIOLATION] Automated tests attempted to run against primary database: "${currentUri}". Execution blocked to prevent data destruction!`;
  console.error(errMsg);
  throw new Error(errMsg);
}

if (!uriLower.includes('test')) {
  console.warn(`[WARNING] Test MongoDB URI does not contain "test": ${currentUri}`);
}

console.log(`[Test Setup] Test environment initialized safely. Target Database URI: ${process.env.MONGODB_URI}`);
