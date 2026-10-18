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
  STUDENTS: {
    LIST: '/api/students',
    CREATE: '/api/students',
    DETAIL: (id: string) => `/api/students/${id}`,
    BY_USER: (userId: string) => `/api/students/by-user/${userId}`,
    BY_HALAQAH: (halaqahId: string) => `/api/students/by-halaqah/${halaqahId}`,
    BY_PARENT: (parentId: string) => `/api/students/by-parent/${parentId}`,
    AVAILABLE_USERS: '/api/students/available-users',
    UPDATE: (id: string) => `/api/students/${id}`,
    DELETE: (id: string) => `/api/students/${id}`,
  },
  RECITATIONS: {
    LIST: '/api/recitations',
    CREATE: '/api/recitations',
    DETAIL: (id: string) => `/api/recitations/${id}`,
    UPDATE: (id: string) => `/api/recitations/${id}`,
    DELETE: (id: string) => `/api/recitations/${id}`,
    BY_STUDENT_SUMMARY: (studentId: string) => `/api/recitations/student/${studentId}/summary`,
    BY_HALAQAH_TODAY: (halaqahId: string) => `/api/recitations/halaqah/${halaqahId}/today`,
  },
  ATTENDANCE: {
    BULK: '/api/attendance/bulk',
    HALAQAH: (halaqahId: string) => `/api/attendance/halaqah/${halaqahId}`,
    STUDENT: (studentId: string) => `/api/attendance/student/${studentId}`,
    UPDATE: (id: string) => `/api/attendance/${id}`,
    STATS_OVERVIEW: '/api/attendance/stats/overview',
  },
  PLANS: {
    CREATE: '/api/plans',
    GENERATE_ADAPTIVE: '/api/plans/adaptive/generate',
    AI_RECOMMENDATION: '/api/plans/adaptive/ai-recommendation',
    STUDENT_ACTIVE: (studentId: string) => `/api/plans/student/${studentId}/active`,
    STUDENT_HISTORY: (studentId: string) => `/api/plans/student/${studentId}/history`,
    HALAQAH_PLANS: (halaqahId: string) => `/api/plans/halaqah/${halaqahId}`,
    UPDATE_DAILY_TARGET: (planId: string) => `/api/plans/${planId}/daily-target`,
    UPDATE: (planId: string) => `/api/plans/${planId}`,
    DELETE: (planId: string) => `/api/plans/${planId}`,
  },
  DASHBOARD: {
    STATS: '/api/dashboard/stats',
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
  STUDENTS: '/dashboard/students',
  STUDENT_DETAIL: (id: string) => `/dashboard/students/${id}`,
  RECITATIONS: '/dashboard/recitations',
  ATTENDANCE: '/dashboard/attendance',
  PLANS: '/dashboard/plans',
} as const;
