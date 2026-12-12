import { Router } from 'express';
import {
  getStudentJourney,
  toggleSelfPreparation,
} from '../controllers/studentPortalController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// المصادقة مطلوبة لبوابة الطالب
router.use(authenticate);

// 1. جلب رحلة الـ 30 جزءًا للطالب، وهدف اليوم، والأوسمة، وسلاسل المواظبة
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

// 2. تسجيل التحضير الذاتي لهدف اليوم
router.post(
  '/self-check-target',
  authorizeRoles(UserRole.STUDENT, UserRole.PARENT),
  toggleSelfPreparation
);

export default router;
