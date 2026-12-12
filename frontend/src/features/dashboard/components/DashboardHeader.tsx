'use client';

import React from 'react';
import { BookOpen, LogOut } from 'lucide-react';
import { Button, ROLE_LABELS } from '@/shared';
import { AuthUser } from '@/features/auth';

interface DashboardHeaderProps {
  user: AuthUser;
  onLogout: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({ user, onLogout }) => {
  return (
    <header className="bg-bayan-card border-b border-slate-200/80 sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* العلامة التجارية */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-bayan-olive-800 text-bayan-gold-400 flex items-center justify-center shadow-sm border border-bayan-gold-500/30">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-extrabold text-lg text-bayan-olive-950 block leading-tight">
              بَيَانٌ
            </span>
            <span className="text-[11px] text-bayan-gold-700 font-semibold">
              وُضُوحُ المُتَابَعَةِ وَإِتْقَانُ التِّلَاوَةِ
            </span>
          </div>
        </div>

        {/* معلومات المستخدم والإجراءات */}
        <div className="flex items-center gap-4">
          <div className="text-left hidden sm:block">
            <div className="text-sm font-bold text-slate-900">{user.name}</div>
            <div className="text-xs text-bayan-olive-700 font-medium">
              {ROLE_LABELS[user.role]}
            </div>
          </div>

          <div className="h-8 w-px bg-slate-200" aria-hidden="true" />

          <Button
            variant="outline"
            size="sm"
            onClick={onLogout}
            icon={<LogOut className="w-3.5 h-3.5" />}
          >
            خروج
          </Button>
        </div>
      </div>
    </header>
  );
};
