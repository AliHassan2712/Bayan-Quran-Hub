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

// All parent routes require authentication
router.use(authenticate);

// 1. Get all children linked to parent with 360° summary
router.get(
  '/children',
  authorizeRoles(UserRole.PARENT, UserRole.ADMIN, UserRole.SUPERVISOR),
  getParentChildren
);

// 2. Generate 1-click switch token to child's account
router.post(
  '/children/:studentId/switch-token',
  authorizeRoles(UserRole.PARENT, UserRole.ADMIN),
  generateChildSwitchToken
);

// 3. Update child's quick PIN (password) directly
router.patch(
  '/children/:studentId/quick-pin',
  authorizeRoles(UserRole.PARENT, UserRole.ADMIN),
  updateChildQuickPin
);

// 4. Submit an excused absence
router.post(
  '/children/:studentId/excuse-absence',
  authorizeRoles(UserRole.PARENT, UserRole.ADMIN),
  submitAbsenceExcuse
);

export default router;
