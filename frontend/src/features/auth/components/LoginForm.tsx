'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, LockKeyhole, Eye, EyeOff, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button, Input } from '@/shared';
import { UseLoginFormReturn } from '../hooks/useLoginForm';

interface LoginFormProps {
  form: UseLoginFormReturn;
}

export const LoginForm: React.FC<LoginFormProps> = ({ form }) => {
  const { register, handleSubmit, errors, isSubmitting, sessionExpired, resetSuccess } = form;
  const [showPassword, setShowPassword] = useState<boolean>(false);

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 sm:gap-4 w-full" noValidate>
        {/* تنبيه نجاح إعادة تعيين كلمة المرور */}
        {resetSuccess && (
          <div
            role="status"
            className="p-3 sm:p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-900 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>✓ تم تغيير كلمة المرور بنجاح، سجّل دخولك الآن</span>
          </div>
        )}

        {/* تنبيه انتهاء الجلسة (من ?session=expired) */}
        {sessionExpired && (
          <div
            role="alert"
            className="p-3 sm:p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-900 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200"
          >
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>⚠ انتهت الجلسة، يرجى إعادة تسجيل الدخول</span>
          </div>
        )}

        {/* تنبيه خطأ الخادم الجذري */}
        {errors.root?.message && (
          <div
            role="alert"
            className="p-3 sm:p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-900 text-xs font-semibold flex items-start gap-2 animate-in fade-in duration-200"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 text-red-600 shrink-0" />
            <span>{errors.root.message}</span>
          </div>
        )}

        {/* حقل البريد الإلكتروني */}
        <div>
          <Input
            id="login-email"
            label="البريد الإلكتروني"
            type="email"
            placeholder="name@bayan.com"
            autoComplete="email"
            startIcon={<Mail className="w-4 h-4 text-slate-400" />}
            error={errors.email?.message}
            {...register('email')}
          />
        </div>

        {/* حقل كلمة المرور */}
        <div>
          <Input
            id="login-password"
            label="كلمة المرور"
            type={showPassword ? 'text' : 'password'}
            placeholder="أدخل كلمة المرور"
            autoComplete="current-password"
            startIcon={<LockKeyhole className="w-4 h-4 text-slate-400" />}
            endIcon={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-md focus:outline-none cursor-pointer"
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            }
            error={errors.password?.message}
            {...register('password')}
          />
        </div>

        {/* صف الخيارات: تذكرني ونسيت كلمة المرور */}
        <div className="flex items-center justify-between text-xs my-0.5 select-none">
          <label className="flex items-center gap-2 text-slate-600 hover:text-slate-900 cursor-pointer py-1">
            <input
              type="checkbox"
              {...register('rememberMe')}
              className="w-4 h-4 rounded border-slate-300 text-bayan-olive-800 focus:ring-bayan-olive-700/20 cursor-pointer"
            />
            <span className="font-medium">تذكرني</span>
          </label>

          <Link
            href="/forgot-password"
            className="text-bayan-olive-800 hover:text-bayan-gold-600 font-semibold transition-colors hover:underline py-1"
          >
            نسيت كلمة المرور؟
          </Link>
        </div>

        {/* زر الإرسال */}
        <div className="mt-1 sm:mt-2">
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
            {isSubmitting ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
          </Button>
        </div>
      </form>
    </div>
  );
};
