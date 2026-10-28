'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  BookOpen,
  ShieldCheck,
  Sparkles,
  LockKeyhole,
} from 'lucide-react';
import { LoginForm } from '../components/LoginForm';
import { useLoginForm } from '../hooks/useLoginForm';

const LoginContent: React.FC = () => {
  const loginForm = useLoginForm();
  const searchParams = useSearchParams();
  const sessionEndNotice = searchParams.get('notice');

  return (
    <main className="min-h-[100dvh] bg-[#FAF7F2] text-slate-900 [direction:rtl] selection:bg-bayan-gold-500 selection:text-white">
      <div className="relative flex min-h-[100dvh] overflow-hidden">
        {/* ========================================================================= */}
        {/* 1. RIGHT SIDE: FORM (Balanced Vertical Distribution on All Screens)        */}
        {/* ========================================================================= */}
        <section className="relative flex flex-col justify-between w-full lg:w-[48%] xl:w-[44%] p-6 sm:p-8 lg:p-12 min-h-[100dvh] bg-[#FAF7F2] z-10">
          {/* Top Bar: Brand Logo & Certified Gateway */}
          <header className="flex items-center justify-between w-full max-w-[420px] mx-auto">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 sm:gap-3 no-underline select-none transition-opacity hover:opacity-90"
              aria-label="منصة بيان القرآنية"
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-bayan-olive-900 text-bayan-gold-400 flex items-center justify-center shadow-xs border border-bayan-gold-500/20 shrink-0">
                <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
              </div>
              <div className="text-right">
                <span className="text-xl sm:text-2xl font-black text-bayan-olive-950 block leading-tight tracking-tight">
                  بَيَانٌ
                </span>
                <span className="text-[10px] sm:text-[11px] font-bold text-bayan-gold-700 tracking-wide block">
                  مَنَصَّةُ حِلَقِ القُرْآنِ الكَرِيمِ
                </span>
              </div>
            </Link>

            <div className="inline-flex items-center gap-1.5 text-bayan-olive-900 text-xs font-bold bg-white px-3 py-1.5 rounded-full border border-bayan-olive-200/80 shadow-xs select-none shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 text-bayan-olive-700" />
              <span>بوابة معتمدة</span>
            </div>
          </header>

          {/* Center Form: Perfectly Proportioned in Optical Center */}
          <div className="w-full max-w-[420px] mx-auto my-auto py-6 sm:py-8">
            <div className="w-full text-right mb-5 sm:mb-6">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight m-0 mb-1.5">
                تسجيل الدخول
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium m-0">
                أدخل بيانات حسابك المعتمدة للمتابعة في المنصة
              </p>
            </div>

            {/* Session-end notice forwarded by the dashboard (expired/disabled/invalidated) */}
            {sessionEndNotice && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 shadow-xs"
              >
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
                <span className="text-xs font-bold text-amber-800 leading-relaxed">
                  {sessionEndNotice}
                </span>
              </div>
            )}

            {/* Login Form */}
            <LoginForm form={loginForm} />

            {/* Student PIN Login Portal Callout */}
            <div className="mt-4 p-3 bg-linear-to-r from-[#FAF5EB] to-[#F5EEDB] border border-[#C28E5C]/40 rounded-2xl flex items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <div className="text-right">
                  <span className="block text-xs font-black text-[#1C4B33]">طالب في الحلقات؟</span>
                  <span className="block text-[11px] text-stone-600 font-medium">سجّل دخولك برمز PIN السريع</span>
                </div>
              </div>
              <Link
                href="/student-login"
                className="px-3.5 py-1.5 bg-[#1C4B33] hover:bg-[#153826] active:scale-95 text-[#F5DEB3] hover:text-white text-xs font-black rounded-xl shadow-xs transition-all whitespace-nowrap cursor-pointer"
              >
                دخول الأبطال
              </Link>
            </div>

            {/* Subtle Helper Note */}
            <p className="text-[11px] text-slate-500 text-center mt-3 select-none">
              حسابات الدخول مخصصة لمنسوبي المركز والطلاب المسجلين
            </p>
          </div>

          {/* Bottom Footer: Anchored Cleanly */}
          <footer className="w-full max-w-[420px] mx-auto pt-4 sm:pt-6 border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-400 select-none pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <span className="inline-flex items-center gap-1.5 text-slate-500 text-[11px]">
              <LockKeyhole className="w-3.5 h-3.5 text-bayan-gold-600" aria-hidden="true" />
              <span>اتصال مشفر وآمن عبر سيرفر معتمد</span>
            </span>
            <span className="text-[11px]">© ٢٠٢٦ بَيَانٌ</span>
          </footer>
        </section>

        {/* ========================================================================= */}
        {/* 2. LEFT SIDE: SPIRITUAL QURANIC SHOWCASE (Harmonious Desktop Balance)      */}
        {/* ========================================================================= */}
        <aside
          aria-label="التعريف بمنظومة بيان القرآنية"
          className="relative hidden lg:flex lg:flex-1 flex-col justify-between p-10 xl:p-14 border-r border-[#143725]/60 bg-gradient-to-br from-[#07180F] via-[#0C2417] to-[#05130B] text-white overflow-hidden select-none"
        >
          {/* Subtle Ambient Lighting Atmosphere */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(194,142,92,0.18),transparent_65%),radial-gradient(circle_at_20%_80%,rgba(28,75,51,0.25),transparent_55%)]" />
          <div className="pointer-events-none absolute -bottom-32 -left-32 w-[28rem] h-[28rem] bg-bayan-gold-500/10 rounded-full blur-3xl" />
          <div className="pointer-events-none absolute -top-32 -right-32 w-[28rem] h-[28rem] bg-bayan-olive-700/20 rounded-full blur-3xl" />

          {/* Top Showcase Bar */}
          <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 font-medium pb-4 border-b border-white/10">
            <div className="inline-flex items-center gap-2.5">
              <span className="block h-0.5 w-7 bg-bayan-gold-500 rounded-full" />
              <span className="text-slate-300 font-semibold tracking-wide">
                مَنَصَّةُ بَيَانٍ لِحِلَقِ القُرْآنِ الكَرِيمِ
              </span>
            </div>

            <span className="text-[11px] text-bayan-gold-400/80 font-mono tracking-wider">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </span>
          </div>

          {/* Center Quranic Focus: Majestic Ayah Display */}
          <div className="relative z-10 max-w-xl mx-auto my-auto py-8 text-center space-y-6">
            {/* Quran Emblem */}
            <div className="inline-flex items-center justify-center">
              <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-b from-bayan-gold-500/20 to-bayan-gold-500/5 border border-bayan-gold-500/30 text-bayan-gold-400 shadow-lg shadow-black/20">
                <BookOpen className="w-8 h-8 text-bayan-gold-300" aria-hidden="true" />
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-bayan-gold-400/80 animate-pulse" />
              </div>
            </div>

            {/* The Quranic Ayah */}
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-bayan-gold-500/10 border border-bayan-gold-500/25 text-bayan-gold-300 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-bayan-gold-400" />
                <span>سورة الرحمن • الآيات (١ - ٤)</span>
              </div>

              <blockquote className="text-2xl sm:text-3xl xl:text-4xl font-serif text-white font-extrabold leading-[1.8] sm:leading-[1.9] tracking-wide text-balance pt-2">
                «الرَّحْمَٰنُ ۝ عَلَّمَ الْقُرْآنَ ۝ خَلَقَ الْإِنسَانَ ۝ عَلَّمَهُ الْبَيَانَ»
              </blockquote>

              <p className="text-bayan-gold-200/90 text-sm sm:text-base font-serif leading-relaxed max-w-lg mx-auto pt-1">
                وُضُوحُ المُتَابَعَةِ • وَإِتْقَانُ التِّلَاوَةِ
              </p>
            </div>
          </div>

          {/* Bottom Footer */}
          <footer className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-4">
            <span className="flex items-center gap-2 font-medium text-slate-400 text-[11px]">
              <LockKeyhole className="w-3.5 h-3.5 text-bayan-gold-400" aria-hidden="true" />
              <span>بيانات الحلقات وسجلات التسميع مشفرة ومحمية</span>
            </span>

            <span className="text-bayan-gold-300/90 font-medium text-[11px]">
              معتمد لمراكز التحفيظ
            </span>
          </footer>
        </aside>
      </div>
    </main>
  );
};

export const LoginView: React.FC = () => {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-bayan-olive-800 border-t-transparent animate-spin" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
};
