import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';
import {
  getSettings,
  updateSettings,
  testAiConnection,
} from '../controllers/settingsController.js';

const router = Router();

// Protect all settings routes
router.use(authenticate);

// 1. Fetch settings (All authenticated staff can view)
router.get(
  '/',
  authorizeRoles(
    UserRole.ADMIN,
    UserRole.SUPERVISOR,
    UserRole.REGISTRAR,
    UserRole.TEACHER,
    UserRole.ACCOUNTANT
  ),
  getSettings
);

// 2. Update settings (Admin only)
router.put('/', authorizeRoles(UserRole.ADMIN), updateSettings);

// 3. Test AI connectivity
router.post('/test-ai', authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR), testAiConnection);

export default router;
