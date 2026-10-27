'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Home, LogOut } from 'lucide-react';
import { AuthUser } from '@/features/auth';
import { APP_ROUTES } from '@/shared';
import { NotificationBell } from './NotificationBell';

interface DashboardNavbarProps {
  user: AuthUser;
  onOpenSidebar: () => void;
  onLogout: () => void;
}

export const DashboardNavbar: React.FC<DashboardNavbarProps> = ({
  user,
  onOpenSidebar,
  onLogout,
}) => {
  const pathname = usePathname();
  const isTeacher = user?.role === 'TEACHER';

  const getPageTitle = () => {
    if (isTeacher) {
      if (pathname === '/dashboard') return 'لوحة مؤشرات حلقتي';
      if (pathname.includes('/halaqat')) return 'حلقتي القرآنية';
      if (pathname.includes('/attendance')) return 'حضور حلقتي';
      if (pathname.includes('/recitations')) return 'جلسات تسميع حلقتي';
      if (pathname.includes('/plans')) return 'خطط حفظ حلقتي';
      if (pathname.includes('/students')) return 'طلاب حلقتي';
      if (pathname.includes('/alerts')) return 'إنذارات طلابي';
      if (pathname.includes('/reports')) return 'تقارير أداء حلقتي';
    }
    if (pathname.includes('/users')) return 'إدارة الكادر والمستخدمين';
    if (pathname.includes('/halaqat')) return 'إدارة الحلقات القرآنية';
    if (pathname.includes('/attendance')) return 'نظام الحضور والغياب';
    if (pathname.includes('/recitations')) return 'جلسات التسميع وتصنيف الأخطاء';
    if (pathname.includes('/plans')) return 'خطط الحفظ الأسبوعية';
    if (pathname.includes('/students')) return 'إدارة شؤون الطلاب';
    if (pathname.includes('/alerts')) return 'محرك الإنذار المبكر';
    if (pathname.includes('/reports')) return 'مركز التقارير والتحليلات';
    if (pathname.includes('/finance')) return 'مالية المسجد ورعاية الحلقات';
    if (pathname.includes('/leaderboard')) return 'لوحة الشرف وفرسان القرآن';
    if (pathname.includes('/settings')) return 'إعدادات المركز والسياسات';
    return 'لوحة الإحصائيات والمؤشرات';
  };

  return (
    <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
      {/* Right: Breadcrumb & Mobile Menu Button */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 lg:hidden transition-colors cursor-pointer"
          aria-label="القائمة الجانبية"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="مسار الصفحة" className="flex items-center gap-2 text-sm">
          <Link
            href={APP_ROUTES.DASHBOARD}
            className="text-slate-400 hover:text-slate-700 flex items-center gap-1.5 transition-colors font-medium"
          >
            <Home className="w-4 h-4" />
            <span className="hidden sm:inline">الرئيسية</span>
          </Link>
          <span className="text-slate-300">/</span>
          <span className="text-bayan-olive-950 font-bold">
            {getPageTitle()}
          </span>
        </nav>
      </div>

      {/* Left: Notifications, Avatar & Logout Button */}
      <div className="flex items-center gap-3">
        {/* Real-time In-App Notification Bell */}
        <NotificationBell />

        {/* User Initial Avatar */}
        <div
          title={user.name}
          className="w-9 h-9 rounded-full bg-bayan-olive-900 text-bayan-gold-400 font-extrabold text-sm flex items-center justify-center shadow-2xs select-none"
        >
          {user.name.charAt(0)}
        </div>

        {/* Minimal Logout Button */}
        <button
          onClick={onLogout}
          title="تسجيل الخروج"
          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          aria-label="تسجيل الخروج"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

