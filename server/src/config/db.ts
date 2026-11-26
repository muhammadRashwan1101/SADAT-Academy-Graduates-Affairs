import mongoose from 'mongoose';
import { config } from './env';

export const connectDB = async (): Promise<typeof mongoose> => {
  try {
    if (config.env === 'test') {
      const uriLower = config.mongodbUri.toLowerCase();
      if (uriLower.includes('sadat_academy_db') && !uriLower.includes('test') && !uriLower.includes('verify')) {
        const errMsg = `[CRITICAL SAFETY VIOLATION] connectDB blocked! Attempted connection to primary database "${config.mongodbUri}" during tests.`;
        console.error(errMsg);
        throw new Error(errMsg);
      }
    }

    const conn = await mongoose.connect(config.mongodbUri);

    if (config.env === 'test') {
      const dbName = conn.connection.name.toLowerCase();
      if (dbName === 'sadat_academy_db') {
        await mongoose.disconnect();
        const errMsg = `[CRITICAL SAFETY VIOLATION] Connected to primary database "${conn.connection.name}" during tests! Disconnected immediately.`;
        console.error(errMsg);
        throw new Error(errMsg);
      }
    }

    console.log(`[MongoDB] Connected successfully to: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error('[MongoDB] Connection error:', error);
    if (config.env === 'test') {
      throw error;
    }
    process.exit(1);
  }
};

export const disconnectDB = async (): Promise<void> => {
  await mongoose.disconnect();
  console.log('[MongoDB] Disconnected');
};


