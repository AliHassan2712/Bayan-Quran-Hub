import { Router } from 'express';
import {
  recordDonation,
  recordExpense,
  getTransactions,
  getFinanceOverview,
  getHalaqatBudgets,
} from '../controllers/financeController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// تتطلب جميع مسارات المالية المصادقة ودور ACCOUNTANT أو ADMIN
router.use(authenticate);
router.use(authorizeRoles(UserRole.ACCOUNTANT, UserRole.ADMIN));

// 1. النظرة العامة والإحصائيات
router.get('/overview', getFinanceOverview);

// 2. ميزانيات الحلقات وتوزيع التكاليف
router.get('/halaqat-budgets', getHalaqatBudgets);

// 3. قائمة المعاملات والتصفية
router.get('/transactions', getTransactions);

// 4. تسجيل تبرع
router.post('/donations', recordDonation);

// 5. تسجيل مصروف
router.post('/expenses', recordExpense);

export default router;
