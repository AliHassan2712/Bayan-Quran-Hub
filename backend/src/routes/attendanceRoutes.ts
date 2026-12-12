import { Router } from 'express';
import {
  recordBulkAttendance,
  getHalaqahAttendance,
  getStudentAttendance,
  updateAttendanceRecord,
  getAttendanceOverviewStats,
} from '../controllers/attendanceController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// تتطلب جميع مسارات الحضور المصادقة
router.use(authenticate);

// 1. إحصائيات النظرة العامة على مستوى المركز (Admin و Supervisor و Registrar)
router.get(
  '/stats/overview',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR),
  getAttendanceOverviewStats
);

// 2. كشف حضور الحلقة لتاريخ محدد (Admin و Supervisor و Registrar و Teacher)
router.get(
  '/halaqah/:halaqahId',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  getHalaqahAttendance
);

// 3. تسجيل أو تحديث الحضور الجماعي لحلقة (Admin و Supervisor و Registrar و Teacher)
router.post(
  '/bulk',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  recordBulkAttendance
);

// 4. سجل حضور الطالب وإحصائياته (متاح للمستخدمين المصادق عليهم)
router.get(
  '/student/:studentId',
  getStudentAttendance
);

// 5. تحديث سجل حضور محدد / عذر (Admin و Supervisor و Registrar و Teacher)
router.patch(
  '/:id',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  updateAttendanceRecord
);

export default router;
