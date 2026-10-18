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

// All recitation routes require authentication
router.use(authenticate);

// 1. Get today's sessions for a halaqah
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

// 2. Get student recitation summary and metrics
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

// 3. List recitations with filtering & pagination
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

// 4. Create new recitation session
router.post(
  '/',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER),
  createRecitation
);

// 5. Get single recitation session details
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

// 6. Update recitation session
router.put(
  '/:id',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER),
  updateRecitation
);

// 7. Delete recitation session
router.delete(
  '/:id',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER),
  deleteRecitation
);

export default router;
