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

  async studentPinLogin(payload: {
    pin: string;
    identifier?: string;
  }): Promise<{ user: AuthUser; message: string }> {
    const response = await apiClient.post<{ user: AuthUser; token?: string }>(
      API_ROUTES.AUTH.STUDENT_PIN_LOGIN,
      payload
    );

    if (!response.data?.user) {
      throw new Error(response.message || 'فشل تسجيل دخول الطالب بالرمز السريع');
    }

    return {
      user: response.data.user,
      message: response.message || 'تم تسجيل دخول الطالب بنجاح',
    };
  },

  async getMe(): Promise<AuthUser | null> {
    // Throws ApiError on failure — a 401 carries a reason code (error.code) so
    // callers can distinguish "session ended" from any other error.
    const response = await apiClient.get<AuthUser>(API_ROUTES.AUTH.ME);
    return response.data ?? null;
  },

  async logout(): Promise<{ restoredParentSession?: boolean } | undefined> {
    try {
      const response = await apiClient.post<{ restoredParentSession?: boolean }>(
        API_ROUTES.AUTH.LOGOUT
      );
      return response.data ?? undefined;
    } catch {
      // Logout succeeds locally even if the server is unreachable
      return undefined;
    }
  },

  async changePassword(passwords: ChangePasswordData): Promise<string> {
    const response = await apiClient.post(
      API_ROUTES.AUTH.CHANGE_PASSWORD,
      passwords
    );
    return response.message || 'تم تغيير كلمة المرور بنجاح';
  },

  async forgotPassword(
    payload: ForgotPasswordData
  ): Promise<{ message: string; cooldownSeconds?: number }> {
    const response = await apiClient.post<{ cooldownSeconds?: number }>(
      API_ROUTES.AUTH.FORGOT_PASSWORD,
      payload
    );
    return {
      message: response.message || 'تم إرسال رمز التحقق بنجاح',
      cooldownSeconds: response.data?.cooldownSeconds ?? 60,
    };
  },

  async verifyOtp(payload: { email: string; otp: string }): Promise<string> {
    const response = await apiClient.post(
      API_ROUTES.AUTH.VERIFY_OTP,
      payload
    );
    return response.message || 'تم التحقق من الرمز بنجاح';
  },

  async resetPassword(payload: ResetPasswordData): Promise<string> {
    const response = await apiClient.post(
      API_ROUTES.AUTH.RESET_PASSWORD,
      payload
    );
    return response.message || 'تم إعادة تعيين كلمة المرور بنجاح';
  },

  async firstTimeChangePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<string> {
    const response = await apiClient.post(
      API_ROUTES.AUTH.FIRST_TIME_CHANGE_PASSWORD,
      payload
    );
    return response.message || 'تم تحديث كلمة المرور بنجاح';
  },
};
