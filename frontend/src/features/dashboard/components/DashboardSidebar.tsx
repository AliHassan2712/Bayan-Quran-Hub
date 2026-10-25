'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  Users,
  GraduationCap,
  CalendarCheck2,
  FileCheck2,
  BarChart3,
  Settings,
  LogOut,
  X,
  ShieldCheck,
  CalendarRange,
  ShieldAlert,
  HeartHandshake,
  Sparkles,
  Wallet,
  Trophy,
} from 'lucide-react';
import { AuthUser } from '@/features/auth';
import { UserRole, ROLE_LABELS, APP_ROUTES } from '@/shared';

interface DashboardSidebarProps {
  user: AuthUser;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

interface NavGroup {
  label: string;
  items: {
    title: string;
    href: string;
    icon: React.ElementType;
    roles?: UserRole[];
  }[];
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  user,
  isOpen,
  onClose,
  onLogout,
}) => {
  const pathname = usePathname();

  const isTeacher = user?.role === UserRole.TEACHER;
  const teacherHalaqahHref = isTeacher && user.halaqahId ? `/dashboard/halaqat/${user.halaqahId}` : '/dashboard/halaqat';
  const teacherAttendanceHref = isTeacher && user.halaqahId ? `/dashboard/attendance?halaqahId=${user.halaqahId}` : '/dashboard/attendance';
  const teacherPlansHref = isTeacher && user.halaqahId ? `/dashboard/plans?halaqahId=${user.halaqahId}` : '/dashboard/plans';

  const navGroups: NavGroup[] = [
    {
      label: isTeacher ? 'مؤشرات حلقتي' : 'الرئيسية والمؤشرات',
      items: [
        {
          title: isTeacher ? 'لوحة مؤشرات حلقتي' : 'لوحة الإحصائيات العامة',
          href: APP_ROUTES.DASHBOARD,
          icon: LayoutDashboard,
          roles: [
            UserRole.ADMIN,
            UserRole.SUPERVISOR,
            UserRole.TEACHER,
            UserRole.REGISTRAR,
            UserRole.ACCOUNTANT,
          ],
        },
      ],
    },
    {
      label: 'بوابات المتابعة والطلاب',
      items: [
        {
          title: 'لوحة الشرف والمتفوقين',
          href: APP_ROUTES.LEADERBOARD,
          icon: Trophy,
          roles: [
            UserRole.ADMIN,
            UserRole.SUPERVISOR,
            UserRole.TEACHER,
            UserRole.STUDENT,
            UserRole.PARENT,
            UserRole.REGISTRAR,
            UserRole.ACCOUNTANT,
          ],
        },
        {
          title: 'بوابة العائلة والأبناء',
          href: APP_ROUTES.FAMILY,
          icon: HeartHandshake,
          roles: [UserRole.PARENT, UserRole.ADMIN, UserRole.SUPERVISOR],
        },
        {
          title: 'روضة القرآن (بوابة الطالب)',
          href: APP_ROUTES.STUDENT_PORTAL,
          icon: Sparkles,
          roles: [UserRole.STUDENT, UserRole.ADMIN],
        },
      ],
    },
    {
      label: isTeacher ? 'شؤون حلقتي والتعليم' : 'العملية القرآنية',
      items: [
        {
          title: isTeacher ? 'حلقتي القرآنية' : 'الحلقات القرآنية',
          href: teacherHalaqahHref,
          icon: BookOpen,
          roles: [
            UserRole.ADMIN,
            UserRole.SUPERVISOR,
            UserRole.TEACHER,
            UserRole.REGISTRAR,
          ],
        },
        {
          title: isTeacher ? 'حضور حلقتي' : 'حضور الحلقات',
          href: teacherAttendanceHref,
          icon: CalendarCheck2,
          roles: [UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER],
        },
        {
          title: isTeacher ? 'جلسات تسميع حلقتي' : 'جلسات التسميع',
          href: '/dashboard/recitations',
          icon: FileCheck2,
          roles: [UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER],
        },
        {
          title: isTeacher ? 'خطط حفظ حلقتي' : 'خطط الحفظ الأسبوعية',
          href: teacherPlansHref,
          icon: CalendarRange,
          roles: [UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER],
        },
        {
          title: isTeacher ? 'إنذارات طلابي' : 'إنذارات التعثر والتدخل',
          href: '/dashboard/alerts',
          icon: ShieldAlert,
          roles: [
            UserRole.ADMIN,
            UserRole.SUPERVISOR,
            UserRole.TEACHER,
            UserRole.REGISTRAR,
          ],
        },
      ],
    },
    {
      label: isTeacher ? 'طلابي والتقارير' : 'إدارة المركز والشؤون',
      items: [
        {
          title: isTeacher ? 'طلاب حلقتي' : 'شؤون الطلاب',
          href: '/dashboard/students',
          icon: GraduationCap,
          roles: [
            UserRole.ADMIN,
            UserRole.SUPERVISOR,
            UserRole.TEACHER,
            UserRole.REGISTRAR,
          ],
        },
        {
          title: 'الكادر والمستخدمون',
          href: '/dashboard/users',
          icon: Users,
          roles: [UserRole.ADMIN, UserRole.REGISTRAR],
        },
        {
          title: isTeacher ? 'تقارير أداء حلقتي' : 'التقارير والتحليلات الذكية',
          href: '/dashboard/reports',
          icon: BarChart3,
          roles: [UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER],
        },
        {
          title: 'مالية المسجد والحلقات',
          href: APP_ROUTES.FINANCE,
          icon: Wallet,
          roles: [UserRole.ADMIN, UserRole.ACCOUNTANT],
        },
        {
          title: 'إعدادات المركز',
          href: '/dashboard/settings',
          icon: Settings,
          roles: [UserRole.ADMIN],
        },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-xs lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Shell */}
      <aside
        className={`fixed top-0 bottom-0 right-0 z-50 w-72 bg-white text-slate-800 flex flex-col justify-between transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:z-auto border-l border-slate-200/80 shadow-xl lg:shadow-none ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Brand Header */}
          <div className="h-20 px-6 flex items-center justify-between border-b border-slate-100">
            <Link href={APP_ROUTES.DASHBOARD} className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-bayan-olive-900 text-bayan-gold-400 flex items-center justify-center font-bold shadow-xs border border-bayan-gold-500/20 group-hover:scale-105 transition-transform">
                <BookOpen className="w-5 h-5 text-bayan-gold-400" />
              </div>
              <div>
                <span className="font-extrabold text-lg text-bayan-olive-950 block leading-tight tracking-tight">
                  بَيَانٌ
                </span>
                <span className="text-[11px] text-slate-400 font-semibold block">
                  وُضُوحُ المُتَابَعَةِ وَإِتْقَانُ التِّلَاوَةِ
                </span>
              </div>
            </Link>

            {/* Mobile Close Button */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 lg:hidden transition-colors"
              aria-label="إغلاق القائمة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Grouped Navigation Links */}
          <nav className="flex-1 px-4 py-5 space-y-6 overflow-y-auto">
            {navGroups.map((group) => {
              const visibleItems = group.items.filter(
                (item) => !item.roles || item.roles.includes(user.role)
              );

              if (visibleItems.length === 0) return null;

              return (
                <div key={group.label} className="space-y-1.5">
                  <span className="px-3 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider block">
                    {group.label}
                  </span>

                  <div className="space-y-1">
                    {visibleItems.map((item) => {
                      const isActive =
                        item.href === APP_ROUTES.DASHBOARD
                          ? pathname === item.href
                          : pathname.startsWith(item.href);
                      const Icon = item.icon;

                      return (
                        <Link
                          key={item.title}
                          href={item.href}
                          onClick={() => {
                            if (window.innerWidth < 1024) onClose();
                          }}
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                            isActive
                              ? 'bg-bayan-olive-900 text-white shadow-xs font-bold'
                              : 'text-slate-600 hover:text-bayan-olive-950 hover:bg-slate-100/70'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon
                              className={`w-4 h-4 transition-colors ${
                                isActive ? 'text-bayan-gold-400' : 'text-slate-400'
                              }`}
                            />
                            <span>{item.title}</span>
                          </div>

                          {isActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-bayan-gold-400" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>

          {/* User Card & Logout Footer */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <div className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-bayan-olive-900 text-bayan-gold-400 flex items-center justify-center font-extrabold text-sm shadow-xs shrink-0">
                  {user.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                  <p className="text-xs text-bayan-olive-700 font-medium truncate flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-bayan-olive-600 shrink-0" />
                    <span>{ROLE_LABELS[user.role]}</span>
                  </p>
                </div>
              </div>

              <button
                onClick={onLogout}
                title="تسجيل الخروج"
                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                aria-label="تسجيل الخروج"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
