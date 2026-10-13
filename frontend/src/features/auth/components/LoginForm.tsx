'use client';

import React from 'react';
import { Mail, Lock, AlertCircle, ArrowLeft } from 'lucide-react';
import { Button, Input } from '@/shared';
import { useLoginForm } from '../hooks/useLoginForm';

interface LoginFormProps {
  onRegisterDemoPrefill?: (prefillFn: (email: string, pass: string) => void) => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onRegisterDemoPrefill }) => {
  const { register, handleSubmit, errors, isSubmitting, selectDemoAccount } = useLoginForm();

  // Expose prefill function cleanly to parent view without any DOM manipulation
  React.useEffect(() => {
    if (onRegisterDemoPrefill) {
      onRegisterDemoPrefill(selectDemoAccount);
    }
  }, [onRegisterDemoPrefill, selectDemoAccount]);

  return (
    <div className="w-full">
      {/* Root Server Error Message from React Hook Form */}
      {errors.root?.message && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 p-3.5 rounded-xl bg-red-50 border border-red-200/80 text-red-800 text-xs leading-relaxed animate-in fade-in duration-200"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 text-red-600 shrink-0" />
          <span>{errors.root.message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="البريد الإلكتروني"
          type="email"
          dir="ltr"
          placeholder="name@bayan.com"
          autoComplete="email"
          startIcon={<Mail className="w-4 h-4 text-slate-400" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="كلمة المرور"
          type="password"
          dir="ltr"
          placeholder="••••••••"
          autoComplete="current-password"
          startIcon={<Lock className="w-4 h-4 text-slate-400" />}
          error={errors.password?.message}
          {...register('password')}
        />

        <Button
          type="submit"
          variant="primary"
          size="md"
          isLoading={isSubmitting}
          className="w-full mt-2 group"
        >
          <span>تسجيل الدخول إلى بَيَان</span>
          <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-0.5 transition-transform" />
        </Button>
      </form>
    </div>
  );
};
