import dotenv from 'dotenv';
import path from 'path';

dotenv.config();
if (!process.env.JWT_SECRET) {
  dotenv.config({ path: path.resolve(process.cwd(), 'backend', '.env') });
}

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.trim() === '') {
  console.error('\n❌ [FATAL CONFIG ERROR]: JWT_SECRET environment variable is missing.');
  console.error('The server refuses to start with insecure or missing credentials.');
  console.error('Please configure JWT_SECRET in your backend/.env file.\n');
  process.exit(1);
}

export const envConfig = {
  port: process.env.PORT || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/bayan_quran_hub',
  jwtSecret: JWT_SECRET as string,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  nodeEnv: process.env.NODE_ENV || 'development',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  trustProxy: process.env.TRUST_PROXY === 'true',
};
