'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { APP_ROUTES } from '@/shared';
import { AuthUser, AuthContextState, LoginCredentials } from '../types/auth.types';
import { authService } from '../services/auth.service';
import { ApiError } from '@/shared';
const AuthSessionContext = createContext<AuthContextState | undefined>(undefined);

// Machine-readable 401 reason codes -> Arabic messages shown on the login page
const SESSION_END_MESSAGES: Record<string, string> = {
  ACCOUNT_DISABLED: 'تم تعطيل حسابك، يرجى مراجعة إدارة المركز',
  SESSION_INVALIDATED: 'انتهت جلستك بسبب تغيّر بيانات الحساب، يرجى تسجيل الدخول من جديد',
  ROLE_CHANGED: 'تم تحديث صلاحياتك، يرجى تسجيل الدخول من جديد لتطبيقها',
  SESSION_INVALID: 'انتهت جلستك، يرجى تسجيل الدخول من جديد',
  NO_SESSION: 'يرجى تسجيل الدخول للمتابعة',
};

export const AuthSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionEndedNotice, setSessionEndedNotice] = useState<string | null>(null);
  const router = useRouter();

  const fetchCurrentUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const currentUser = await authService.getMe();
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      setUser(null);

      // Loop-breaker: on session rejection, clear the dead HttpOnly cookie via
      // the logout endpoint BEFORE any redirect, so the middleware can never
      // bounce the user between /login and /dashboard.
      if (error instanceof ApiError && error.status === 401) {
        const result = await authService.logout();

        if (result?.restoredParentSession) {
          // Parent was impersonating a child whose session died; the server
          // already restored the parent's cookie — reload into their dashboard.
          window.location.assign(APP_ROUTES.FAMILY);
          return null;
        }

        setSessionEndedNotice(
          (error.code && SESSION_END_MESSAGES[error.code]) || SESSION_END_MESSAGES.SESSION_INVALID
        );
      }

      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (credentials: LoginCredentials): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await authService.login(credentials);
      setUser(result.user);
      setSessionEndedNotice(null);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await authService.logout();
      setUser(null);
      setSessionEndedNotice(null);

      if (result?.restoredParentSession) {
        // Exiting an impersonated child session: back to the parent's account
        window.location.assign(APP_ROUTES.FAMILY);
        return;
      }

      router.push(APP_ROUTES.LOGIN);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUser = async (): Promise<void> => {
    await fetchCurrentUser();
  };

  return (
    <AuthSessionContext.Provider
      value={{
        user,
        isLoading,
        sessionEndedNotice,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthSessionContext.Provider>
  );
};

export const useAuthSession = (): AuthContextState => {
  const context = useContext(AuthSessionContext);
  if (!context) {
    throw new Error('useAuthSession must be used within an AuthSessionProvider');
  }
  return context;
};
