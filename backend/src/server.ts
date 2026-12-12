import { envConfig } from './config/env.js';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import halaqahRoutes from './routes/halaqahRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import recitationRoutes from './routes/recitationRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import weeklyPlanRoutes from './routes/weeklyPlanRoutes.js';
import alertRoutes from './routes/alertRoutes.js';
import parentRoutes from './routes/parentRoutes.js';
import studentPortalRoutes from './routes/studentPortalRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import financeRoutes from './routes/financeRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import aiAssistantRoutes from './routes/aiAssistantRoutes.js';

dotenv.config();

const app = express();
app.set('trust proxy', envConfig.trustProxy ? 1 : false);
app.disable('x-powered-by');
app.use(helmet());
const PORT = envConfig.port;
const CLIENT_URL = envConfig.clientUrl;

// الاتصال بقاعدة البيانات
connectDB();

// البرمجيات الوسيطة (Middlewares)
app.use(
  cors({
    origin: [CLIENT_URL, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
  })
);
app.use(express.json());

// مسجّل الطلبات لبيئة التطوير
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// المسارات (Routes)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    platform: 'Bayan Quran Hub API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/halaqat', halaqahRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/recitations', recitationRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/plans', weeklyPlanRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/parent', parentRoutes);
app.use('/api/student-portal', studentPortalRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', aiAssistantRoutes);

// معالج 404 (غير موجود)
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'المسار المطلوب غير موجود',
  });
});

// معالج الأخطاء العام
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Unhandled Server Error]:', err);
  res.status(500).json({
    success: false,
    message: 'حدث خطأ داخلي في الخادم',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// تشغيل الخادم
app.listen(PORT, () => {
  console.log(`\n==================================================`);
  console.log(`  Bayan Quran Hub Backend Server is Running!`);
  console.log(`  URL: http://localhost:${PORT}`);
  console.log(`  Health Check: http://localhost:${PORT}/api/health`);
  console.log(`==================================================\n`);
});

export default app;
