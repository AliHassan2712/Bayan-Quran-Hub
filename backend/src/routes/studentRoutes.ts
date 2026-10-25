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

// All student routes require authentication
router.use(authenticate);

// 1. Available student users for registration
router.get(
  '/available-users',
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  getAvailableStudents
);

// 2. Halaqah roster
router.get(
  '/by-halaqah/:halaqahId',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  getStudentsByHalaqah
);

// 2.1 Students by Parent ID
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

// 3. By User ID (for profile & user view)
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

// 4. List all students with pagination & filters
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

// 5. Enroll new student (Closed registration: Admin & Registrar)
router.post(
  '/',
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  enrollStudent
);

// 6. Get single student by ID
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

// 7. Update student details / transfer halaqah
router.put(
  '/:id',
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR, UserRole.TEACHER),
  updateStudent
);

// 8. Delete student record
router.delete(
  '/:id',
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  deleteStudent
);

export default router;
