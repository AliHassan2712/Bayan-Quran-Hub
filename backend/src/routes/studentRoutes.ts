import { Router } from 'express';
import {
  getStudents,
  getStudentById,
  getStudentByUserId,
  getStudentsByHalaqah,
  getStudentsByParent,
  getAvailableStudents,
  enrollStudent,
  updateStudent,
  deleteStudent,
} from '../controllers/studentController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// تتطلب جميع مسارات الطلاب المصادقة
router.use(authenticate);

// 1. حسابات الطلاب المتاحة للتسجيل
router.get(
  '/available-users',
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  getAvailableStudents
);

// 2. قائمة طلاب الحلقة
router.get(
  '/by-halaqah/:halaqahId',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  getStudentsByHalaqah
);

// 2.1 الطلاب حسب معرّف ولي الأمر
router.get(
  '/by-parent/:parentId',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.PARENT
  ),
  getStudentsByParent
);

// 3. حسب User ID (لعرض الملف الشخصي والمستخدم)
router.get(
  '/by-user/:userId',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.STUDENT,
    UserRole.PARENT
  ),
  getStudentByUserId
);

// 4. عرض قائمة جميع الطلاب مع التصفح بالصفحات والفلاتر
router.get(
  '/',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.ACCOUNTANT
  ),
  getStudents
);

// 5. تسجيل طالب جديد (تسجيل مغلق: Admin و Registrar)
router.post(
  '/',
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  enrollStudent
);

// 6. جلب طالب واحد بواسطة المعرّف ID
router.get(
  '/:id',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.STUDENT,
    UserRole.PARENT
  ),
  getStudentById
);

// 7. تحديث تفاصيل الطالب / نقل الحلقة
router.put(
  '/:id',
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR, UserRole.TEACHER),
  updateStudent
);

// 8. حذف سجل الطالب
router.delete(
  '/:id',
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  deleteStudent
);

export default router;
