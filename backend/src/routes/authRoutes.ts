import { Router } from 'express';
import {
  login,
  studentPinLogin,
  logout,
  getMe,
  createUser,
  getUsers,
  getUserById,
  toggleUserStatus,
  changePassword,
  forgotPassword,
  verifyOtp,
  resetPassword,
  adminResetPassword,
  updateUser,
  deleteUser,
  firstTimeChangePassword,
} from '../controllers/authController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { authLimiter, otpLimiter } from '../middlewares/rateLimiter.js';
import { UserRole } from '../types/auth.js';

const router = Router();

// Public routes with rate limiting protection
router.post('/login', authLimiter, login);
router.post('/student-pin-login', authLimiter, studentPinLogin);
router.post('/logout', logout);
router.post('/forgot-password', otpLimiter, forgotPassword);
router.post('/verify-otp', otpLimiter, verifyOtp);
router.post('/reset-password', otpLimiter, resetPassword);

// Authenticated routes
router.get('/me', authenticate, getMe);
router.post('/change-password', authenticate, changePassword);
router.post('/first-time-change-password', authenticate, firstTimeChangePassword);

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

router.get(
  '/users/:id',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR),
  getUserById
);

router.put(
  '/users/:id',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.REGISTRAR),
  updateUser
);

router.delete(
  '/users/:id',
  authenticate,
  authorizeRoles(UserRole.ADMIN),
  deleteUser
);

router.patch(
  '/users/:id/toggle-status',
  authenticate,
  authorizeRoles(UserRole.ADMIN),
  toggleUserStatus
);

router.post(
  '/users/:id/reset-password',
  authenticate,
  authorizeRoles(UserRole.ADMIN),
  adminResetPassword
);

export default router;
