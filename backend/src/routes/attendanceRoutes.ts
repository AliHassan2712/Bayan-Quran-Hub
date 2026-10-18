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

// All attendance routes require authentication
router.use(authenticate);

// 1. Center-wide overview statistics (Admin, Supervisor, Registrar)
router.get(
  '/stats/overview',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR),
  getAttendanceOverviewStats
);

// 2. Halaqah attendance sheet for a date (Admin, Supervisor, Registrar, Teacher)
router.get(
  '/halaqah/:halaqahId',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  getHalaqahAttendance
);

// 3. Record or update bulk attendance for halaqah (Admin, Supervisor, Registrar, Teacher)
router.post(
  '/bulk',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  recordBulkAttendance
);

// 4. Student attendance history and stats (Accessible to authenticated users)
router.get(
  '/student/:studentId',
  getStudentAttendance
);

// 5. Update specific attendance record / excuse (Admin, Supervisor, Registrar, Teacher)
router.patch(
  '/:id',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  updateAttendanceRecord
);

export default router;
