import { Router } from 'express';
import { getDashboardStats } from '../controllers/dashboardController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// Authenticated dashboard routes
router.use(authenticate);

router.get(
  '/stats',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.ACCOUNTANT
  ),
  getDashboardStats
);

export default router;
