import { Router } from 'express';
import {
  getStudentJourney,
  toggleSelfPreparation,
} from '../controllers/studentPortalController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// Authentication required for student portal
router.use(authenticate);

// 1. Get student 30-Juz journey, today's target, badges, and streaks
router.get(
  '/my-journey',
  authorizeRoles(
    UserRole.STUDENT,
    UserRole.PARENT,
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.TEACHER
  ),
  getStudentJourney
);

// 2. Mark self-preparation for today's target
router.post(
  '/self-check-target',
  authorizeRoles(UserRole.STUDENT, UserRole.PARENT),
  toggleSelfPreparation
);

export default router;
