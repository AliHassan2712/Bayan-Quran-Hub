import mongoose from 'mongoose';

/**
 * تأسيس الاتصال بقاعدة بيانات MongoDB عند إقلاع الخادم
 * يُنهي العملية فوراً عند فشل الاتصال لتجنب تشغيل الخادم بحالة غير متصلة.
 */
export const connectDB = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/bayan_quran_hub';
    const conn = await mongoose.connect(mongoUri);
    console.log(`[تم الاتصال بـ MongoDB]: ${conn.connection.host}`);
  } catch (error) {
    console.error('[خطأ الاتصال بقاعدة البيانات MongoDB]:', error);
    process.exit(1);
  }
};
