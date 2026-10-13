'use client';

import React from 'react';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { ROLE_LABELS } from '@/shared';
import { AuthUser } from '@/features/auth';

interface RoleWelcomeBannerProps {
  user: AuthUser;
}

export const RoleWelcomeBanner: React.FC<RoleWelcomeBannerProps> = ({ user }) => {
  return (
    <section
      aria-label="رسالة الترحيب والصلاحيات"
      className="bg-bayan-olive-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm relative overflow-hidden border border-bayan-gold-600/30"
    >
      <div className="relative z-10 max-w-2xl">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-bayan-gold-300 text-xs font-semibold mb-3 border border-white/5">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>دورك في النظام: {ROLE_LABELS[user.role]}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
          مرحباً بك، {user.name}
        </h1>
        <p className="text-slate-200 text-sm leading-relaxed">
          تم تسجيل دخولك بنجاح عبر نظام الصلاحيات الموحد لمنصة «بَيَان». هذه لوحة تحكم مخصصة لاختصاصك، وجاهزة لربط الحلقات وإدارة جلسات التسميع.
        </p>
      </div>

      <div className="absolute left-6 -bottom-6 opacity-10 text-white pointer-events-none hidden md:block">
        <BookOpen className="w-48 h-48" aria-hidden="true" />
      </div>
    </section>
  );
};
