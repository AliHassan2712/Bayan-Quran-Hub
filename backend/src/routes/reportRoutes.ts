import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';
import {
  generateStudentMonthlyReport,
  getAnalyticsOverview,
  getStudentsForReports,
  getLeaderboard,
} from '../controllers/reportController.js';

const router = Router();

// Protect all report routes
router.use(authenticate);

// 1. Generate in-depth AI performance report for a student
router.post('/student-monthly', generateStudentMonthlyReport);

// 2. Fetch center-wide statistical analytics (Staff only)
router.get(
  '/analytics-overview',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  getAnalyticsOverview
);

// 3. Dropdown list of students for report selection
router.get('/students-list', getStudentsForReports);

// 4. Honor Roll & Leaderboard (Open to all authenticated roles)
router.get('/leaderboard', getLeaderboard);

export default router;
