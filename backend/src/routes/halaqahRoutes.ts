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

// 1. List Halaqat (Admin, Supervisor, Registrar, Teacher)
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

// 2. Get Teacher Assignments (Teacher to Halaqah 1:1 mapping)
router.get(
  '/assigned-teachers',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  getTeacherAssignments
);

// 3. Get Single Halaqah By ID
router.get(
  '/:id',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  getHalaqahById
);

// 3.1 Get Eligible Students for Halaqah
router.get(
  '/:id/eligible-students',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR, UserRole.SUPERVISOR, UserRole.TEACHER),
  getEligibleStudentsForHalaqah
);

// 3.2 Assign / Enroll Existing Students into Halaqah
router.post(
  '/:id/assign-students',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR, UserRole.SUPERVISOR),
  assignStudentsToHalaqah
);

// 3. Create Halaqah (Admin & Registrar only)
router.post(
  '/',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  createHalaqah
);

// 4. Update Halaqah (Admin & Registrar only)
router.put(
  '/:id',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  updateHalaqah
);

// 5. Delete Halaqah (Admin only)
router.delete(
  '/:id',
  authenticate,
  authorizeRoles(UserRole.ADMIN),
  deleteHalaqah
);

export default router;
