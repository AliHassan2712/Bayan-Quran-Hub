import { Router } from 'express';
import {
  getHalaqat,
  getHalaqahById,
  createHalaqah,
  updateHalaqah,
  deleteHalaqah,
  getTeacherAssignments,
  getEligibleStudentsForHalaqah,
  assignStudentsToHalaqah,
} from '../controllers/halaqahController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// 1. عرض قائمة الحلقات (Admin و Supervisor و Registrar و Teacher)
router.get(
  '/',
  authenticate,
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.ACCOUNTANT
  ),
  getHalaqat
);

// 2. جلب تعيينات المعلمين (ربط المعلم بالحلقة بعلاقة 1:1)
router.get(
  '/assigned-teachers',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  getTeacherAssignments
);

// 3. جلب حلقة واحدة بواسطة المعرّف ID
router.get(
  '/:id',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  getHalaqahById
);

// 3.1 جلب الطلاب المؤهلين للحلقة
router.get(
  '/:id/eligible-students',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR, UserRole.SUPERVISOR, UserRole.TEACHER),
  getEligibleStudentsForHalaqah
);

// 3.2 تعيين / تسجيل الطلاب الحاليين في حلقة
router.post(
  '/:id/assign-students',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR, UserRole.SUPERVISOR),
  assignStudentsToHalaqah
);

// 3. إنشاء حلقة (Admin و Registrar فقط)
router.post(
  '/',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  createHalaqah
);

// 4. تحديث حلقة (Admin و Registrar فقط)
router.put(
  '/:id',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  updateHalaqah
);

// 5. حذف حلقة (Admin فقط)
router.delete(
  '/:id',
  authenticate,
  authorizeRoles(UserRole.ADMIN),
  deleteHalaqah
);

export default router;
