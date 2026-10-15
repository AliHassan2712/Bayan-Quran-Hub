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
    FIRST_TIME_CHANGE_PASSWORD: '/api/auth/first-time-change-password',
  },
  USERS: {
    LIST: '/api/auth/users',
    CREATE: '/api/auth/users',
    DETAIL: (id: string) => `/api/auth/users/${id}`,
    UPDATE: (id: string) => `/api/auth/users/${id}`,
    DELETE: (id: string) => `/api/auth/users/${id}`,
    TOGGLE_STATUS: (id: string) => `/api/auth/users/${id}/toggle-status`,
    RESET_PASSWORD: (id: string) => `/api/auth/users/${id}/reset-password`,
  },
  HALAQAT: {
    LIST: '/api/halaqat',
    CREATE: '/api/halaqat',
    DETAIL: (id: string) => `/api/halaqat/${id}`,
    UPDATE: (id: string) => `/api/halaqat/${id}`,
    DELETE: (id: string) => `/api/halaqat/${id}`,
    ASSIGNED_TEACHERS: '/api/halaqat/assigned-teachers',
  },
} as const;

export const APP_ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  DASHBOARD: '/dashboard',
  USERS: '/dashboard/users',
  USER_DETAIL: (id: string) => `/dashboard/users/${id}`,
  HALAQAT: '/dashboard/halaqat',
  HALAQAH_DETAIL: (id: string) => `/dashboard/halaqat/${id}`,
} as const;
