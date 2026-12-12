'use client';

import { useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { APP_ROUTES } from '@/shared';
import { loginSchema, LoginFormData } from '../schemas/auth.schema';
import { authService } from '../services/auth.service';
import { useAuthSession } from './useAuthSession';

export const useLoginForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuthSession();

  const sessionExpired = searchParams.get('session') === 'expired';
  const resetSuccess = searchParams.get('reset') === 'success';

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
    mode: 'onTouched',
  });

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = form;

  const onSubmit = async (data: LoginFormData) => {
    clearErrors('root');
    try {
      await authService.login({
        email: data.email,
        password: data.password,
      });

      // تحديث حالة الجلسة وإعادة التوجيه مع الحماية من إعادة التوجيه المفتوحة
      await refreshUser();
      const rawCallbackUrl = searchParams.get('callbackUrl');
      const isSafeRelativeUrl =
        rawCallbackUrl &&
        rawCallbackUrl.startsWith('/') &&
        !rawCallbackUrl.startsWith('//') &&
        !rawCallbackUrl.includes('://');

      const targetUrl = isSafeRelativeUrl ? rawCallbackUrl : APP_ROUTES.DASHBOARD;
      router.push(targetUrl);
    } catch (error: any) {
      setError('root', {
        type: 'server',
        message: error.message || 'فشل تسجيل الدخول، يرجى التحقق من صحة البيانات المدخلة',
      });
    }
  };

  const selectDemoAccount = useCallback((email: string, pass: string) => {
    clearErrors('root');
    setValue('email', email, { shouldValidate: true, shouldDirty: true });
    setValue('password', pass, { shouldValidate: true, shouldDirty: true });
  }, [clearErrors, setValue]);

  return {
    register,
    handleSubmit: handleSubmit(onSubmit),
    errors,
    isSubmitting,
    sessionExpired,
    resetSuccess,
    selectDemoAccount,
  };
};

export type UseLoginFormReturn = ReturnType<typeof useLoginForm>;
