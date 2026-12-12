'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Home, LogOut, WifiOff } from 'lucide-react';
import { AuthUser } from '@/features/auth';
import { APP_ROUTES } from '@/shared';
import { NotificationBell } from './NotificationBell';

interface DashboardNavbarProps {
  user: AuthUser;
  onOpenSidebar: () => void;
  onLogout: () => void;
  isOnline?: boolean;
}

export const DashboardNavbar: React.FC<DashboardNavbarProps> = ({
  user,
  onOpenSidebar,
  onLogout,
  isOnline = true,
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
    <header className="h-16 bg-white/80 backdrop-blur-md border-b border-stone-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
      {/* اليمين: مسار التنقل وزر قائمة الجوال */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="p-2 rounded-xl text-stone-500 hover:text-stone-800 hover:bg-stone-100 lg:hidden transition-colors cursor-pointer active:scale-95"
          aria-label="القائمة الجانبية"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="مسار الصفحة" className="flex items-center gap-2 text-xs">
          <Link
            href={APP_ROUTES.DASHBOARD}
            className="text-stone-400 hover:text-stone-700 flex items-center gap-1.5 transition-colors font-medium"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">الرئيسية</span>
          </Link>
          <span className="text-stone-300">/</span>
          <span className="text-stone-900 font-bold text-sm">
            {getPageTitle()}
          </span>
        </nav>
      </div>

      {/* اليسار: الإشعارات والصورة الرمزية وزر تسجيل الخروج */}
      <div className="flex items-center gap-2.5">
        {/* مؤشر حالة الاتصال بالإنترنت */}
        {!isOnline && (
          <div
            title="أنت في وضع عدم الاتصال حالياً"
            className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-bold flex items-center gap-1.5 animate-pulse"
          >
            <WifiOff className="w-3.5 h-3.5 text-amber-700" />
            <span className="hidden sm:inline">دون اتصال</span>
          </div>
        )}

        {/* جرس الإشعارات الفورية داخل التطبيق */}

        <NotificationBell />

        {/* الصورة الرمزية بالأحرف الأولى للمستخدم */}
        <div
          title={user.name}
          className="w-8 h-8 rounded-lg bg-[#1C4B33] text-[#C28E5C] font-bold text-xs flex items-center justify-center shadow-xs select-none"
        >
          {user.name.charAt(0)}
        </div>

        {/* زر تسجيل الخروج المختصر */}
        <button
          onClick={onLogout}
          title="تسجيل الخروج"
          className="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer active:scale-95"
          aria-label="تسجيل الخروج"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

