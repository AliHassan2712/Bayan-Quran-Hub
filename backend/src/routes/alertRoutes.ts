import { Router } from 'express';
import {
  getAlerts,
  getAlertsStats,
  getStudentAlerts,
  scanHalaqahAlerts,
  scanStudentAlerts,
  updateAlertStatus,
} from '../controllers/alertController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { scanLimiter } from '../middlewares/rateLimiter.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// تتطلب جميع مسارات الإنذار المبكر المصادقة
router.use(authenticate);

// 1. عرض قائمة التنبيهات (مع التصفية والتصفح بالصفحات)
router.get(
  '/',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  getAlerts
);

// 2. إحصائيات النظرة العامة
router.get(
  '/stats',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  getAlertsStats
);

// 3. جلب التنبيهات النشطة لطالب واحد
router.get(
  '/student/:studentId',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.PARENT
  ),
  getStudentAlerts
);

// 4. تشغيل فحص الإنذار المبكر لجميع الطلاب في حلقة
router.post(
  '/scan/halaqah/:halaqahId',
  scanLimiter,
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  scanHalaqahAlerts
);

// 5. تشغيل فحص الإنذار المبكر لطالب واحد
router.post(
  '/scan/student/:studentId',
  scanLimiter,
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  scanStudentAlerts
);

// 6. تحديث حالة التنبيه وتوثيق ملاحظات المعالجة
router.patch(
  '/:id/status',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  updateAlertStatus
);

export default router;
