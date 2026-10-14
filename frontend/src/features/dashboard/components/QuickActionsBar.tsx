'use client';

import React from 'react';
import { UserPlus, BookOpen, Download, AlertTriangle, Sparkles } from 'lucide-react';
import { Button } from '@/shared';
import { AuthUser } from '@/features/auth';
import { UserRole } from '@/shared';

interface QuickActionsBarProps {
  user: AuthUser;
  onOpenCreateUser?: () => void;
}

export const QuickActionsBar: React.FC<QuickActionsBarProps> = ({
  user,
  onOpenCreateUser,
}) => {
  const isManagement =
    user.role === UserRole.ADMIN || user.role === UserRole.REGISTRAR;

  return (
    <div className="bg-gradient-to-r from-bayan-olive-900 via-bayan-olive-850 to-bayan-olive-950 text-white rounded-2xl p-5 sm:p-6 shadow-md border border-bayan-gold-500/20 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      {/* Decorative Quranic Motif Watermark */}
      <div className="absolute -left-6 -bottom-8 opacity-10 text-bayan-gold-400 pointer-events-none">
        <Sparkles className="w-48 h-48" />
      </div>

      <div className="relative z-10 space-y-1">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-bold text-bayan-gold-300 uppercase tracking-wider">
            المنصة التشغيلية جاهزة
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
          أهلاً بك، {user.name} 👋
        </h2>
        <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
          مركز تحفيظ القرآن يعمل بكامل طاقته اليوم. يمكنك البدء بإدارة المستخدمين أو الحلقات أو مراجعة جلسات التسميع.
        </p>
      </div>

      <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0 w-full md:w-auto">
        {isManagement && onOpenCreateUser && (
          <Button
            variant="primary"
            size="md"
            onClick={onOpenCreateUser}
            icon={<UserPlus className="w-4 h-4" />}
            className="w-full sm:w-auto shadow-md"
          >
            إضافة مستخدم جديد
          </Button>
        )}

        <button
          onClick={() => {
            const usersSection = document.getElementById('users-management-section');
            usersSection?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs border border-white/15 transition-all text-center"
        >
          إدارة الكادر والمستخدمين
        </button>
      </div>
    </div>
  );
};
