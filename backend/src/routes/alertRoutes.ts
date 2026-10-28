import { Router } from 'express';
import {
  getAlerts,
  getAlertsStats,
  getStudentAlerts,
  scanHalaqahAlerts,
  scanStudentAlerts,
  updateAlertStatus,
} from '../controllers/alertController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { scanLimiter } from '../middlewares/rateLimiter.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// All early warning routes require authentication
router.use(authenticate);

// 1. List alerts (with filtering & pagination)
router.get(
  '/',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  getAlerts
);

// 2. Overview statistics
router.get(
  '/stats',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  getAlertsStats
);

// 3. Get active alerts for a single student
router.get(
  '/student/:studentId',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.PARENT
  ),
  getStudentAlerts
);

// 4. Trigger early warning scan for all students in a halaqah
router.post(
  '/scan/halaqah/:halaqahId',
  scanLimiter,
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  scanHalaqahAlerts
);

// 5. Trigger early warning scan for a single student
router.post(
  '/scan/student/:studentId',
  scanLimiter,
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  scanStudentAlerts
);

// 6. Update alert status & document remediation notes
router.patch(
  '/:id/status',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER
  ),
  updateAlertStatus
);

export default router;
