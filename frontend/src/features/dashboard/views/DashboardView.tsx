'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuthSession } from '@/features/auth';
import { UserRole, APP_ROUTES } from '@/shared';
import { DashboardStatsOverview } from '../components/DashboardStatsOverview';

export const DashboardView: React.FC = () => {
  const router = useRouter();
  const { user, isLoading } = useAuthSession();

  useEffect(() => {
    if (!isLoading && user) {
      if (user.role === UserRole.PARENT) {
        router.replace(APP_ROUTES.FAMILY);
      } else if (user.role === UserRole.STUDENT) {
        router.replace(APP_ROUTES.STUDENT_PORTAL);
      }
    }
  }, [user, isLoading, router]);

  if (
    isLoading ||
    (user && (user.role === UserRole.PARENT || user.role === UserRole.STUDENT))
  ) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#1C4B33] mb-3" />
        <p className="text-xs font-bold text-slate-700">
          جاري التوجيه إلى بوابتك المخصصة...
        </p>
      </div>
    );
  }

  return <DashboardStatsOverview />;
};
