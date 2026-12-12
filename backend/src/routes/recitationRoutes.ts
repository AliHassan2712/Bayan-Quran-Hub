import { Router } from 'express';
import {
  createRecitation,
  getRecitations,
  getRecitationById,
  updateRecitation,
  deleteRecitation,
  getStudentRecitationSummary,
  getHalaqahTodayRecitations,
} from '../controllers/recitationController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// تتطلب جميع مسارات التسميع المصادقة
router.use(authenticate);

// 1. جلب جلسات اليوم لحلقة
router.get(
  '/halaqah/:halaqahId/today',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.TEACHER,
    UserRole.REGISTRAR
  ),
  getHalaqahTodayRecitations
);

// 2. جلب ملخص ومقاييس تسميع الطالب
router.get(
  '/student/:studentId/summary',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.TEACHER,
    UserRole.PARENT,
    UserRole.STUDENT
  ),
  getStudentRecitationSummary
);

// 3. عرض قائمة التسميعات مع التصفية والتصفح بالصفحات
router.get(
  '/',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.TEACHER,
    UserRole.PARENT,
    UserRole.STUDENT,
    UserRole.REGISTRAR
  ),
  getRecitations
);

// 4. إنشاء جلسة تسميع جديدة
router.post(
  '/',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER),
  createRecitation
);

// 5. جلب تفاصيل جلسة تسميع واحدة
router.get(
  '/:id',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.TEACHER,
    UserRole.PARENT,
    UserRole.STUDENT
  ),
  getRecitationById
);

// 6. تحديث جلسة تسميع
router.put(
  '/:id',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER),
  updateRecitation
);

// 7. حذف جلسة تسميع
router.delete(
  '/:id',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER),
  deleteRecitation
);

export default router;
