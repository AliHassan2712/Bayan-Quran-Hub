import { Router } from 'express';
import {
  login,
  getMe,
  createUser,
  getUsers,
  toggleUserStatus,
  changePassword,
} from '../controllers/authController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// Public routes
router.post('/login', login);

// Authenticated routes
router.get('/me', authenticate, getMe);
router.post('/change-password', authenticate, changePassword);

// Management routes (Admin & Registrar)
router.post(
  '/users',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  createUser
);

router.get(
  '/users',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR),
  getUsers
);

router.patch(
  '/users/:id/toggle-status',
  authenticate,
  authorizeRoles(UserRole.ADMIN),
  toggleUserStatus
);

export default router;
