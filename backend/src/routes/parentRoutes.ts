import { Router } from 'express';
import {
  getParentChildren,
  generateChildSwitchToken,
  updateChildQuickPin,
  submitAbsenceExcuse,
} from '../controllers/parentController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// تتطلب جميع مسارات ولي الأمر المصادقة
router.use(authenticate);

// 1. جلب جميع الأبناء المرتبطين بولي الأمر مع ملخص شامل 360°
router.get(
  '/children',
  authorizeRoles(UserRole.PARENT, UserRole.ADMIN, UserRole.SUPERVISOR),
  getParentChildren
);

// 2. توليد رمز تبديل بنقرة واحدة إلى حساب الابن
router.post(
  '/children/:studentId/switch-token',
  authorizeRoles(UserRole.PARENT, UserRole.ADMIN),
  generateChildSwitchToken
);

// 3. تحديث رمز PIN السريع (كلمة المرور) للابن مباشرةً
router.patch(
  '/children/:studentId/quick-pin',
  authorizeRoles(UserRole.PARENT, UserRole.ADMIN),
  updateChildQuickPin
);

// 4. تقديم غياب بعذر
router.post(
  '/children/:studentId/excuse-absence',
  authorizeRoles(UserRole.PARENT, UserRole.ADMIN),
  submitAbsenceExcuse
);

export default router;
