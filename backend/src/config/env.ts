import dotenv from 'dotenv';
import path from 'path';

// تحميل متغيرات البيئة من ملف .env الرئيسي أو من مجلد backend عند التشغيل من الجذر
dotenv.config();
if (!process.env.JWT_SECRET) {
  dotenv.config({ path: path.resolve(process.cwd(), 'backend', '.env') });
}

// التحقق الإلزامي من وجود مفتاح التوقيع JWT_SECRET قبل تشغيل الخادم لحماية الجلسات
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.trim() === '') {
  console.error('\n❌ [خطأ تهيئة حرج]: متغير البيئة JWT_SECRET غير موجود.');
  console.error('يرفض الخادم التشغيل دون مفاتيح أمان صالحة.');
  console.error('يرجى ضبط JWT_SECRET داخل ملف backend/.env.\n');
  process.exit(1);
}

/**
 * الإعدادات المركزية لبيئة تشغيل الخادم (المنافذ، قاعدة البيانات، المصادقة، والذكاء الاصطناعي)
 */
export const envConfig = {
  port: process.env.PORT || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/bayan_quran_hub',
  jwtSecret: JWT_SECRET as string,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  nodeEnv: process.env.NODE_ENV || 'development',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  trustProxy: process.env.TRUST_PROXY === 'true',
};
