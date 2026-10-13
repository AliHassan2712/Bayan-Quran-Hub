'use client';

import React, { useState, useCallback } from 'react';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { LoginForm } from '../components/LoginForm';
import { DemoAccountsBar } from '../components/DemoAccountsBar';

export const LoginView: React.FC = () => {
  const [prefillFn, setPrefillFn] = useState<((email: string, pass: string) => void) | null>(null);

  const handleRegisterPrefill = useCallback((fn: (email: string, pass: string) => void) => {
    setPrefillFn(() => fn);
  }, []);

  const handleSelectDemo = (email: string, pass: string) => {
    if (prefillFn) {
      prefillFn(email, pass);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-bayan-ivory selection:bg-bayan-gold-400 selection:text-white">
      <main className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <header className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-bayan-olive-800 text-bayan-gold-400 shadow-md mb-4 border border-bayan-gold-500/30">
            <BookOpen className="w-8 h-8" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-bayan-olive-950 mb-1">
            مَنَصَّةُ بَيَان
          </h1>
          <p className="text-sm font-semibold text-bayan-gold-600">
            وُضُوحُ المُتَابَعَةِ وَإِتْقَانُ التِّلَاوَةِ
          </p>
          <p className="text-xs text-slate-500 mt-2">
            نظام إدارة وتوجيه حلقات تحفيظ القرآن الكريم
          </p>
        </header>

        {/* Login Form Card */}
        <section
          aria-labelledby="login-heading"
          className="bg-bayan-card rounded-2xl shadow-card border border-slate-200/80 p-8"
        >
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 id="login-heading" className="text-xl font-bold text-slate-900">
                تسجيل الدخول
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                أدخل بيانات حسابك المعتمدة من إدارة المركز
              </p>
            </div>
            <div className="p-2 rounded-xl bg-bayan-olive-50 text-bayan-olive-800 border border-bayan-olive-100">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>

          <LoginForm onRegisterDemoPrefill={handleRegisterPrefill} />

          {/* Closed Registration Notice */}
          <footer className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400 leading-normal">
              حسابات الدخول مقتصرة على منسوبي المركز والطلاب المسجلين. إذا لم يكن لديك حساب، يرجى مراجعة إدارة المركز أو وحدة التسجيل.
            </p>
          </footer>
        </section>

        {/* Demo Accounts Quick Selection */}
        <aside aria-label="الحسابات التجريبية للمعاينة">
          <DemoAccountsBar onSelect={handleSelectDemo} />
        </aside>
      </main>
    </div>
  );
};
