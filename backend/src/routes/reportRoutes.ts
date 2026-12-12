import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { reportLimiter } from '../middlewares/rateLimiter.js';
import { UserRole } from '../types/auth.js';
import {
  generateStudentMonthlyReport,
  getAnalyticsOverview,
  getStudentsForReports,
  getLeaderboard,
} from '../controllers/reportController.js';

const router = Router();

// حماية جميع مسارات التقارير
router.use(authenticate);

// 1. توليد تقرير أداء معمّق بالذكاء الاصطناعي لطالب (محدّد بمعدل الطلبات ومدقق الصلاحية)
router.post(
  '/student-monthly',
  reportLimiter,
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.PARENT,
    UserRole.STUDENT
  ),
  generateStudentMonthlyReport
);

// 2. جلب التحليلات الإحصائية على مستوى المركز (للموظفين فقط)
router.get(
  '/analytics-overview',
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER),
  getAnalyticsOverview
);

// 3. قائمة منسدلة بالطلاب لاختيار التقرير
router.get(
  '/students-list',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.PARENT,
    UserRole.STUDENT
  ),
  getStudentsForReports
);

// 4. لوحة الشرف وقائمة المتصدرين (متاحة لجميع الأدوار المصادق عليها)
router.get('/leaderboard', getLeaderboard);

export default router;
