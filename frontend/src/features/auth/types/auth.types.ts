import { UserRole } from '@/shared';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  isActive: boolean;
  mustChangePassword?: boolean;
  halaqahId?: string;
  halaqahName?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordData {
  email: string;
}

export interface ResetPasswordData {
  email: string;
  otp: string;
  newPassword: string;
}

export interface ForgotPasswordResponse {
  email: string;
  cooldownSeconds?: number;
}

export interface AuthContextState {
  user: AuthUser | null;
  isLoading: boolean;
  /** Arabic message explaining why the session ended, shown on the login page */
  sessionEndedNotice: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}
