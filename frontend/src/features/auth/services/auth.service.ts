import { apiClient, API_ROUTES } from '@/shared';
import {
  AuthUser,
  LoginCredentials,
  ChangePasswordData,
  ForgotPasswordData,
  ResetPasswordData,
} from '../types/auth.types';

export const authService = {
  async login(credentials: LoginCredentials): Promise<{ user: AuthUser; message: string }> {
    const response = await apiClient.post<{ user: AuthUser; token?: string }>(
      API_ROUTES.AUTH.LOGIN,
      credentials
    );

    if (!response.data?.user) {
      throw new Error(response.message || 'فشل استرجاع بيانات المستخدم');
    }

    return {
      user: response.data.user,
      message: response.message || 'تم تسجيل الدخول بنجاح',
    };
  },

  async getMe(): Promise<AuthUser | null> {
    try {
      const response = await apiClient.get<AuthUser>(API_ROUTES.AUTH.ME);
      return response.data ?? null;
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post(API_ROUTES.AUTH.LOGOUT);
    } catch {
      // Logout succeeds locally
    }
  },

  async changePassword(passwords: ChangePasswordData): Promise<string> {
    const response = await apiClient.post(
      API_ROUTES.AUTH.CHANGE_PASSWORD,
      passwords
    );
    return response.message || 'تم تغيير كلمة المرور بنجاح';
  },

  async forgotPassword(payload: ForgotPasswordData): Promise<string> {
    const response = await apiClient.post(
      API_ROUTES.AUTH.FORGOT_PASSWORD,
      payload
    );
    return response.message || 'تم إرسال تعليمات استعادة كلمة المرور';
  },

  async resetPassword(payload: ResetPasswordData): Promise<string> {
    const response = await apiClient.post(
      API_ROUTES.AUTH.RESET_PASSWORD,
      payload
    );
    return response.message || 'تم إعادة تعيين كلمة المرور بنجاح';
  },
};
