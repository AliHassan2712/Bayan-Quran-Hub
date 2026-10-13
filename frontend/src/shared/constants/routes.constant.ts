/**
 * Single Source of Truth for all API endpoints and Application Routes
 * across the entire Bayan Quran Hub platform.
 */

export const API_ROUTES = {
  AUTH: {
    LOGIN: '/api/auth/login',
    LOGOUT: '/api/auth/logout',
    ME: '/api/auth/me',
    CHANGE_PASSWORD: '/api/auth/change-password',
    FORGOT_PASSWORD: '/api/auth/forgot-password',
    VERIFY_OTP: '/api/auth/verify-otp',
    RESET_PASSWORD: '/api/auth/reset-password',
  },
  USERS: {
    LIST: '/api/auth/users',
    CREATE: '/api/auth/users',
    TOGGLE_STATUS: (id: string) => `/api/auth/users/${id}/toggle-status`,
    RESET_PASSWORD: (id: string) => `/api/auth/users/${id}/reset-password`,
  },
} as const;

export const APP_ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  DASHBOARD: '/dashboard',
  USERS: '/dashboard/users',
} as const;
