import { Router } from 'express';
import {
  createWeeklyPlan,
  generateAdaptivePlan,
  generateAIPlanRecommendation,
  getStudentActivePlan,
  getStudentPlansHistory,
  getHalaqahWeeklyPlans,
  updateDailyTargetStatus,
  updateWeeklyPlan,
  deleteWeeklyPlan,
} from '../controllers/weeklyPlanController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// All plan routes require authentication
router.use(authenticate);

// 1. Manually create weekly plan
router.post(
  '/',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  createWeeklyPlan
);

// 2. Generate adaptive weekly plan preview or directly save
router.post(
  '/adaptive/generate',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  generateAdaptivePlan
);

// 2.b Generate AI pedagogical diagnosis and intelligent adaptive plan
router.post(
  '/adaptive/ai-recommendation',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  generateAIPlanRecommendation
);

// 3. Get active weekly plan for a student (Accessible to student, parent, teacher, admin, supervisor, registrar)
router.get(
  '/student/:studentId/active',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.PARENT,
    UserRole.STUDENT
  ),
  getStudentActivePlan
);

// 4. Get student plan history
router.get(
  '/student/:studentId/history',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.PARENT,
    UserRole.STUDENT
  ),
  getStudentPlansHistory
);

// 5. Get halaqah plans for a week
router.get(
  '/halaqah/:halaqahId',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  getHalaqahWeeklyPlans
);

// 6. Update daily target completion status
router.patch(
  '/:id/daily-target',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  updateDailyTargetStatus
);

// 7. Update weekly plan
router.patch(
  '/:id',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  updateWeeklyPlan
);

// 8. Delete weekly plan
router.delete(
  '/:id',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  deleteWeeklyPlan
);

export default router;
