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
  Compass,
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
      label: 'روضة القرآن الكريم',
      items: [
        {
          title: 'وردي اليومي والمصحف',
          href: APP_ROUTES.STUDENT_PORTAL,
          icon: BookOpen,
          roles: [UserRole.STUDENT, UserRole.ADMIN],
        },
        {
          title: 'خريطة الأجزاء والختمة',
          href: APP_ROUTES.STUDENT_JOURNEY,
          icon: Compass,
          roles: [UserRole.STUDENT, UserRole.ADMIN],
        },
        {
          title: 'سجل تسميعي والشيخ',
          href: APP_ROUTES.STUDENT_RECORDS,
          icon: FileCheck2,
          roles: [UserRole.STUDENT, UserRole.ADMIN],
        },
        {
          title: 'أوسمتي ولوحة الشرف',
          href: APP_ROUTES.STUDENT_BADGES,
          icon: Trophy,
          roles: [UserRole.STUDENT, UserRole.ADMIN],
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
      {/* الخلفية المعتمة للجوال */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-stone-900/30 backdrop-blur-xs lg:hidden transition-opacity duration-200"
          aria-hidden="true"
        />
      )}

      {/* هيكل الشريط الجانبي */}
      <aside
        className={`fixed top-0 bottom-0 right-0 z-50 w-68 bg-white text-stone-800 flex flex-col justify-between transition-transform duration-200 ease-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:self-start lg:z-30 border-l border-stone-200/80 shadow-2xl lg:shadow-none ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* ترويسة العلامة التجارية */}
          <div className="h-16 shrink-0 px-4.5 flex items-center justify-between border-b border-stone-100">
            <Link href={APP_ROUTES.DASHBOARD} className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-xl bg-[#1C4B33] text-[#C28E5C] flex items-center justify-center font-bold shadow-xs border border-[#143725] group-hover:scale-105 transition-transform duration-150 shrink-0">
                <BookOpen className="w-4 h-4 text-[#C28E5C]" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-sm text-stone-900 block leading-tight tracking-tight">
                  بَيَانٌ
                </span>
                <span className="text-[10px] text-stone-400 font-medium block truncate">
                  وُضُوحُ المُتَابَعَةِ وَإِتْقَانُ التِّلَاوَةِ
                </span>
              </div>
            </Link>

            {/* زر الإغلاق على الجوال */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 lg:hidden transition-colors active:scale-95"
              aria-label="إغلاق القائمة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* روابط التنقل المصنفة في مجموعات */}
          <nav className="flex-1 px-3 py-3.5 space-y-4 overflow-y-auto overscroll-contain focus:outline-hidden">
            {navGroups.map((group) => {
              const visibleItems = group.items.filter(
                (item) => !item.roles || item.roles.includes(user.role)
              );

              if (visibleItems.length === 0) return null;

              return (
                <div key={group.label} className="space-y-1">
                  <div className="px-2.5 pt-1 pb-0.5">
                    <span className="text-[10px] font-bold text-stone-400 tracking-wider uppercase block">
                      {group.label}
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    {visibleItems.map((item) => {
                      const isActive =
                        item.href === APP_ROUTES.DASHBOARD || item.href === APP_ROUTES.STUDENT_PORTAL
                          ? pathname === item.href
                          : pathname.startsWith(item.href);
                      const Icon = item.icon;

                      return (
                        <Link
                          key={item.title}
                          href={item.href}
                          onClick={() => {
                            if (typeof window !== 'undefined' && window.innerWidth < 1024) onClose();
                          }}
                          className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                            isActive
                              ? 'bg-[#1C4B33] text-white shadow-xs font-semibold'
                              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 transition-colors ${
                                isActive ? 'text-[#C28E5C]' : 'text-stone-400 group-hover:text-stone-600'
                              }`}
                            />
                            <span className="truncate">{item.title}</span>
                          </div>

                          {isActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#C28E5C] shrink-0 shadow-xs" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>

          {/* بطاقة المستخدم وتذييل تسجيل الخروج */}
          <div className="shrink-0 p-3 border-t border-stone-100 bg-stone-50/70">
            <div className="p-2.5 rounded-xl bg-white border border-stone-200/80 shadow-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#1C4B33] text-[#C28E5C] flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-[#143725]/20">
                  {user.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-stone-900 truncate">{user.name}</p>
                  <p className="text-[10px] text-stone-500 font-normal truncate flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-[#1C4B33] shrink-0" />
                    <span className="truncate">{ROLE_LABELS[user.role]}</span>
                  </p>
                </div>
              </div>

              <button
                onClick={onLogout}
                title="تسجيل الخروج"
                className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0 active:scale-95"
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
