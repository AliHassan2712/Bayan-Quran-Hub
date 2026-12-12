'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LockKeyhole, KeyRound, Mail, Eye, EyeOff, AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { Button, Input, APP_ROUTES } from '@/shared';
import { resetPasswordSchema, ResetPasswordFormData } from '../schemas/auth.schema';
import { authService } from '../services/auth.service';

export const ResetPasswordForm: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get('email') || '';
  const otpParam = searchParams.get('otp') || '';

  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: emailParam,
      otp: otpParam,
      newPassword: '',
      confirmPassword: '',
    },
    mode: 'onTouched',
  });

  const onSubmit = async (data: ResetPasswordFormData) => {
    clearErrors('root');
    try {
      await authService.resetPassword({
        email: data.email,
        otp: data.otp,
        newPassword: data.newPassword,
      });

      // إعادة التوجيه إلى صفحة تسجيل الدخول مع معامل الاستعلام reset=success
      router.push(`${APP_ROUTES.LOGIN}?reset=success`);
    } catch (err: any) {
      setError('root', {
        type: 'server',
        message: err.message || 'تعذر إعادة تعيين كلمة المرور، يرجى التحقق من صحة الرمز والبريد',
      });
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 w-full" noValidate>
        {/* تنبيه الخطأ الجذري */}
        {errors.root?.message && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-900 text-xs font-semibold flex items-start gap-2.5 animate-in fade-in duration-200"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 text-red-600 shrink-0" />
            <span>{errors.root.message}</span>
          </div>
        )}

        {/* حقل البريد الإلكتروني */}
        <div>
          <Input
            id="reset-email"
            label="البريد الإلكتروني المعتمد"
            type="email"
            placeholder="name@bayan.com"
            autoComplete="email"
            startIcon={<Mail className="w-4 h-4 text-slate-400" />}
            error={errors.email?.message}
            {...register('email')}
          />
        </div>

        {/* حقل رمز OTP */}
        <div>
          <Input
            id="reset-otp"
            label="رمز التحقق (6 أرقام)"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="123456"
            autoComplete="one-time-code"
            startIcon={<KeyRound className="w-4 h-4 text-slate-400" />}
            error={errors.otp?.message}
            {...register('otp')}
          />
        </div>

        {/* كلمة المرور الجديدة */}
        <div>
          <Input
            id="reset-new-password"
            label="كلمة المرور الجديدة"
            type={showPassword ? 'text' : 'password'}
            placeholder="أدخل ٦ أحرف على الأقل"
            autoComplete="new-password"
            startIcon={<LockKeyhole className="w-4 h-4 text-slate-400" />}
            endIcon={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-md focus:outline-none cursor-pointer"
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
        </div>

        {/* تأكيد كلمة المرور */}
        <div>
          <Input
            id="reset-confirm-password"
            label="تأكيد كلمة المرور الجديدة"
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder="أعد إدخال كلمة المرور"
            autoComplete="new-password"
            startIcon={<LockKeyhole className="w-4 h-4 text-slate-400" />}
            endIcon={
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-md focus:outline-none cursor-pointer"
                aria-label={showConfirmPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </div>

        {/* زر الإرسال */}
        <div className="mt-2 space-y-3">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            className="w-full h-12 text-base font-bold shadow-md hover:shadow-lg transition-all group"
            icon={
              !isSubmitting ? (
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1.5 transition-transform duration-200" />
              ) : undefined
            }
            iconPosition="end"
          >
            {isSubmitting ? 'جاري تعيين كلمة المرور...' : 'تأكيد وحفظ كلمة المرور'}
          </Button>

          <Link href={APP_ROUTES.LOGIN} className="block text-center">
            <span className="text-xs font-bold text-slate-600 hover:text-bayan-olive-800 transition-colors inline-flex items-center gap-1.5 py-1">
              <ArrowRight className="w-3.5 h-3.5" />
              <span>إلغاء والعودة لتسجيل الدخول</span>
            </span>
          </Link>
        </div>
      </form>
    </div>
  );
};
