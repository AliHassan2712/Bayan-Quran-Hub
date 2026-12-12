import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';
import {
  getSettings,
  updateSettings,
  testAiConnection,
} from '../controllers/settingsController.js';

const router = Router();

// حماية جميع مسارات الإعدادات
router.use(authenticate);

// 1. جلب الإعدادات (يمكن لجميع الموظفين المصادق عليهم عرضها)
router.get(
  '/',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.ACCOUNTANT
  ),
  getSettings
);

// 2. تحديث الإعدادات (Admin فقط)
router.put('/', authorizeRoles(UserRole.ADMIN), updateSettings);

// 3. اختبار اتصال الذكاء الاصطناعي
router.post('/test-ai', authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR), testAiConnection);

export default router;
