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

// All finance routes require authentication and ACCOUNTANT or ADMIN role
router.use(authenticate);
router.use(authorizeRoles(UserRole.ACCOUNTANT, UserRole.ADMIN));

// 1. Overview and Statistics
router.get('/overview', getFinanceOverview);

// 2. Halaqat Budgets and Cost Allocation
router.get('/halaqat-budgets', getHalaqatBudgets);

// 3. Transactions List & Filter
router.get('/transactions', getTransactions);

// 4. Record Donation
router.post('/donations', recordDonation);

// 5. Record Expense
router.post('/expenses', recordExpense);

export default router;
