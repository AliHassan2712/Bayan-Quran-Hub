import { Router } from 'express';
import { authenticate } from '../middlewares/authMiddleware.js';
import {
  generateStudentMonthlyReport,
  getAnalyticsOverview,
  getStudentsForReports,
} from '../controllers/reportController.js';

const router = Router();

// Protect all report routes
router.use(authenticate);

// 1. Generate in-depth AI performance report for a student
router.post('/student-monthly', generateStudentMonthlyReport);

// 2. Fetch center-wide statistical analytics
router.get('/analytics-overview', getAnalyticsOverview);

// 3. Dropdown list of students for report selection
router.get('/students-list', getStudentsForReports);

export default router;
