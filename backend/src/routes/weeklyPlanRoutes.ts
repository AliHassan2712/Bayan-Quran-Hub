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

// تتطلب جميع مسارات الخطط المصادقة
router.use(authenticate);

// 1. إنشاء خطة أسبوعية يدويًا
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

// 2. توليد معاينة خطة أسبوعية تكيفية أو الحفظ مباشرةً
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

// 2.b توليد تشخيص تربوي بالذكاء الاصطناعي وخطة تكيفية ذكية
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

// 3. جلب الخطة الأسبوعية النشطة لطالب (متاحة للطالب وولي الأمر والمعلم والمدير والمشرف والمسجّل)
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

// 4. جلب سجل خطط الطالب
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

// 5. جلب خطط الحلقة لأسبوع محدد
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

// 6. تحديث حالة إنجاز الهدف اليومي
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

// 7. تحديث الخطة الأسبوعية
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

// 8. حذف الخطة الأسبوعية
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
