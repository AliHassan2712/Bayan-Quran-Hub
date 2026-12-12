'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { Button, Input, APP_ROUTES } from '@/shared';
import {
  forgotPasswordSchema,
  ForgotPasswordFormData,
  changePasswordSchema,
  ChangePasswordFormData,
} from '../schemas/auth.schema';
import { authService } from '../services/auth.service';
import { OtpPinInput } from './OtpPinInput';

export const ForgotPasswordForm: React.FC = () => {
  const router = useRouter();

  // آلة حالات من 3 خطوات:
  // الخطوة 1: التحقق من البريد الإلكتروني
  // الخطوة 2: التحقق من رمز OTP المكون من 6 أرقام + المؤقت
  // الخطوة 3: تعيين كلمة المرور الجديدة وتأكيدها
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [email, setEmail] = useState<string>('');
  const [otp, setOtp] = useState<string>('');
  const [cooldown, setCooldown] = useState<number>(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState<boolean>(false);

  // حالات إظهار وإخفاء كلمة المرور
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  // نموذج الخطوة 1 (البريد الإلكتروني)
  const emailForm = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
    mode: 'onTouched',
  });

  // نموذج الخطوة 3 (كلمة المرور الجديدة + التأكيد)
  const passwordForm = useForm<{ newPassword: string; confirmPassword: string }>({
    defaultValues: { newPassword: '', confirmPassword: '' },
    mode: 'onTouched',
  });

  // مؤقت العد التنازلي لإعادة إرسال رمز OTP
  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  // =========================================================================
  // الخطوة 1: التحقق من وجود البريد الإلكتروني وطلب رمز OTP
  // =========================================================================
  const onEmailSubmit = async (data: ForgotPasswordFormData) => {
    setServerError(null);
    try {
      const result = await authService.forgotPassword(data);
      // تم التحقق من البريد الإلكتروني! حفظ البريد والانتقال إلى الخطوة 2
      setEmail(data.email);
      setCooldown(result.cooldownSeconds ?? 60);
      setStep(2);
    } catch (err: any) {
      // البريد الإلكتروني غير موجود أو حدث خطأ في الخادم -> إظهار خطأ وعدم الانتقال
      setServerError(
        err.message || 'البريد الإلكتروني المدخل غير مسجل في النظام'
      );
    }
  };

  // =========================================================================
  // الخطوة 2: معالج إعادة إرسال رمز OTP
  // =========================================================================
  const handleResendOtp = async () => {
    if (cooldown > 0 || !email) return;
    setServerError(null);
    try {
      const result = await authService.forgotPassword({ email });
      setCooldown(result.cooldownSeconds ?? 60);
    } catch (err: any) {
      setServerError(err.message || 'تعذر إعادة إرسال رمز التحقق');
    }
  };

  // =========================================================================
  // الخطوة 2: التحقق من رمز OTP
  // =========================================================================
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setServerError('يرجى إدخال رمز التحقق كاملاً المكون من 6 أرقام');
      return;
    }

    setServerError(null);
    setIsVerifyingOtp(true);
    try {
      await authService.verifyOtp({ email, otp });
      // رمز OTP صالح! الانتقال إلى الخطوة 3: كلمة المرور الجديدة
      setStep(3);
    } catch (err: any) {
      setServerError(err.message || 'رمز التحقق غير صحيح، يرجى المحاولة مرة أخرى');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // =========================================================================
  // الخطوة 3: إرسال كلمة المرور الجديدة
  // =========================================================================
  const onPasswordSubmit = async (data: { newPassword: string; confirmPassword: string }) => {
    setServerError(null);

    if (data.newPassword.length < 6) {
      setServerError('كلمة المرور يجب أن لا تقل عن 6 أحرف');
      return;
    }

    if (data.newPassword !== data.confirmPassword) {
      setServerError('كلمتا المرور غير متطابقتين');
      return;
    }

    try {
      await authService.resetPassword({
        email,
        otp,
        newPassword: data.newPassword,
      });

      // تم تحديث كلمة المرور بنجاح -> إعادة التوجيه لتسجيل الدخول مع تنبيه أخضر
      router.push(`${APP_ROUTES.LOGIN}?reset=success`);
    } catch (err: any) {
      setServerError(err.message || 'تعذر تغيير كلمة المرور، يرجى إعادة المحاولة');
    }
  };

  return (
    <div className="w-full">
      {/* تنبيه خطأ الخادم الجذري */}
      {serverError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-900 text-xs font-semibold leading-relaxed animate-in fade-in duration-200"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 text-red-600 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* الخطوة 1: التحقق من البريد الإلكتروني                                     */}
      {/* ========================================================================= */}
      {step === 1 && (
        <form
          onSubmit={emailForm.handleSubmit(onEmailSubmit)}
          className="flex flex-col gap-4 w-full animate-in fade-in duration-200"
          noValidate
        >
          <div>
            <Input
              id="forgot-email"
              label="البريد الإلكتروني المعتمد"
              type="email"
              placeholder="name@bayan.com"
              autoComplete="email"
              startIcon={<Mail className="w-4 h-4 text-slate-400" />}
              error={emailForm.formState.errors.email?.message}
              {...emailForm.register('email')}
            />
          </div>

          <div className="mt-2 space-y-3">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={emailForm.formState.isSubmitting}
              className="w-full h-12 text-base font-bold shadow-md hover:shadow-lg transition-all group"
              icon={
                !emailForm.formState.isSubmitting ? (
                  <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1.5 transition-transform duration-200" />
                ) : undefined
              }
              iconPosition="end"
            >
              {emailForm.formState.isSubmitting
                ? 'جاري التحقق من وجود الحساب...'
                : 'التحقق وإرسال الرمز'}
            </Button>

            <Link href={APP_ROUTES.LOGIN} className="block text-center">
              <span className="text-xs font-bold text-slate-600 hover:text-bayan-olive-800 transition-colors inline-flex items-center gap-1.5 py-1">
                <ArrowRight className="w-3.5 h-3.5" />
                <span>العودة إلى تسجيل الدخول</span>
              </span>
            </Link>
          </div>
        </form>
      )}

      {/* ========================================================================= */}
      {/* الخطوة 2: إدخال رمز التحقق OTP (6 مربعات منفصلة) ومؤقت إعادة الإرسال        */}
      {/* ========================================================================= */}
      {step === 2 && (
        <form
          onSubmit={handleVerifyOtp}
          className="flex flex-col gap-4 w-full animate-in fade-in duration-200"
          noValidate
        >
          {/* لافتة البريد الإلكتروني المستهدف */}
          <div className="p-3 rounded-xl bg-bayan-olive-50 border border-bayan-olive-200/80 text-xs text-bayan-olive-950 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-bayan-olive-700 shrink-0" />
              <span>
                أرسلنا رمز التحقق إلى:{' '}
                <strong className="font-bold text-slate-900">{email}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setOtp('');
                setServerError(null);
              }}
              className="text-[11px] font-bold text-bayan-olive-800 hover:underline cursor-pointer"
            >
              تغيير
            </button>
          </div>


          {/* 6 Square Boxes for OTP (مربعات الأرقام الستة) */}
          <div className="space-y-2 text-center py-1">
            <label className="block text-xs font-bold text-slate-700 tracking-wide mb-2">
              أدخل رمز التحقق (٦ أرقام)
            </label>
            <OtpPinInput
              length={6}
              value={otp}
              onChange={setOtp}
              hasError={!!serverError}
            />
          </div>

          {/* مؤقت فترة الانتظار / زر إعادة الإرسال */}
          <div className="flex items-center justify-between text-xs px-1 select-none">
            <span className="text-slate-500">لم يصلك الرمز؟</span>
            {cooldown > 0 ? (
              <span className="text-slate-400 font-medium">
                إعادة الإرسال بعد ({cooldown} ثانية)
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResendOtp}
                className="inline-flex items-center gap-1 font-bold text-bayan-olive-800 hover:text-bayan-gold-600 transition-colors cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>إعادة إرسال الرمز</span>
              </button>
            )}
          </div>

          {/* زر التحقق من رمز OTP */}
          <div className="mt-2 space-y-3">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isVerifyingOtp}
              disabled={otp.length !== 6 || isVerifyingOtp}
              className="w-full h-12 text-base font-bold shadow-md hover:shadow-lg transition-all group"
              icon={
                !isVerifyingOtp ? (
                  <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1.5 transition-transform duration-200" />
                ) : undefined
              }
              iconPosition="end"
            >
              {isVerifyingOtp ? 'جاري التحقق من الرمز...' : 'التحقق من الرمز والمتابعة'}
            </Button>

            <button
              type="button"
              onClick={() => {
                setStep(1);
                setOtp('');
                setServerError(null);
              }}
              className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-700 transition-colors py-1 cursor-pointer"
            >
              الرجوع لتعديل البريد الإلكتروني
            </button>
          </div>
        </form>
      )}

      {/* ========================================================================= */}
      {/* الخطوة 3: تعيين كلمة المرور الجديدة وتأكيدها                              */}
      {/* ========================================================================= */}
      {step === 3 && (
        <form
          onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
          className="flex flex-col gap-4 w-full animate-in fade-in duration-200"
          noValidate
        >
          {/* شارة النجاح من الخطوة 2 */}
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">
              تم التحقق من هويتك بنجاح، يمكنك الآن تعيين كلمة مرور جديدة
            </span>
          </div>

          {/* كلمة المرور الجديدة */}
          <div>
            <Input
              id="reset-new-password"
              label="كلمة المرور الجديدة"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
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
              error={passwordForm.formState.errors.newPassword?.message}
              {...passwordForm.register('newPassword')}
            />
          </div>

          {/* تأكيد كلمة المرور */}
          <div>
            <Input
              id="reset-confirm-password"
              label="تأكيد كلمة المرور الجديدة"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="••••••••"
              autoComplete="new-password"
              startIcon={<LockKeyhole className="w-4 h-4 text-slate-400" />}
              endIcon={
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-md focus:outline-none cursor-pointer"
                  aria-label={showConfirmPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              }
              error={passwordForm.formState.errors.confirmPassword?.message}
              {...passwordForm.register('confirmPassword')}
            />
          </div>

          {/* زر إرسال إعادة التعيين */}
          <div className="mt-2 space-y-3">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={passwordForm.formState.isSubmitting}
              className="w-full h-12 text-base font-bold shadow-md hover:shadow-lg transition-all group"
              icon={
                !passwordForm.formState.isSubmitting ? (
                  <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1.5 transition-transform duration-200" />
                ) : undefined
              }
              iconPosition="end"
            >
              {passwordForm.formState.isSubmitting
                ? 'جاري حفظ كلمة المرور...'
                : 'حفظ كلمة المرور الجديدة'}
            </Button>

            <Link href={APP_ROUTES.LOGIN} className="block text-center">
              <span className="text-xs font-bold text-slate-600 hover:text-bayan-olive-800 transition-colors inline-flex items-center gap-1.5 py-1">
                <ArrowRight className="w-3.5 h-3.5" />
                <span>إلغاء والعودة لتسجيل الدخول</span>
              </span>
            </Link>
          </div>
        </form>
      )}
    </div>
  );
};
