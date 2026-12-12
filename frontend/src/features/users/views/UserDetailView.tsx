'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { userService } from '../services/user.service';
import { ManagedUser, UpdateUserData } from '../types/user.types';
import { EditUserModal } from '../components/EditUserModal';
import { DeleteUserModal } from '../components/DeleteUserModal';
import { useAuthSession } from '@/features/auth';
import {
  UserRole,
  ROLE_LABELS,
  ROLE_BADGE_VARIANTS,
} from '@/shared';
import {
  ArrowRight,
  Mail,
  Phone,
  Shield,
  Calendar,
  KeyRound,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Pencil,
  Trash2,
  UserCheck,
  UserX,
  Loader2,
  BookOpen,
  GraduationCap,
  Users as UsersIcon,
  Sparkles,
  Clock,
  MapPin,
  ChevronLeft,
} from 'lucide-react';
import {
  halaqahService,
  Halaqah,
  SCHEDULE_DAY_LABELS,
  HALAQAH_LEVEL_LABELS,
} from '@/features/halaqat';
import {
  studentService,
  StudentDetail,
  StudentItem,
  STUDENT_QURAN_LEVEL_LABELS,
  STUDENT_QURAN_LEVEL_BADGES,
  ENROLLMENT_STATUS_LABELS,
  ENROLLMENT_STATUS_BADGES,
  StudentProfileCard,
} from '@/features/students';

interface UserDetailViewProps {
  userId: string;
}

export const UserDetailView: React.FC<UserDetailViewProps> = ({ userId }) => {
  const router = useRouter();
  const { user: currentSessionUser } = useAuthSession();

  const [user, setUser] = useState<ManagedUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // حالة النوافذ المنبثقة
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const isAdmin = currentSessionUser?.role === UserRole.ADMIN;
  const isManagement =
    currentSessionUser?.role === UserRole.ADMIN ||
    currentSessionUser?.role === UserRole.REGISTRAR;

  const fetchUserDetails = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await userService.getUserById(userId);
      setUser(data);
    } catch (err: any) {
      setError(err.message || 'فشل تحميل بيانات المستخدم');
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchUserDetails();
  }, [fetchUserDetails]);

  const [assignedHalaqah, setAssignedHalaqah] = useState<Halaqah | null>(null);
  const [isLoadingHalaqah, setIsLoadingHalaqah] = useState(false);
  const [studentProfile, setStudentProfile] = useState<StudentDetail | null>(null);
  const [isLoadingStudentProfile, setIsLoadingStudentProfile] = useState(false);
  const [parentChildren, setParentChildren] = useState<StudentItem[]>([]);
  const [isLoadingChildren, setIsLoadingChildren] = useState(false);

  useEffect(() => {
    if (user && user.role === UserRole.TEACHER) {
      setIsLoadingHalaqah(true);
      halaqahService
        .getHalaqat({ teacherId: user.id })
        .then((res) => {
          const list = res.halaqat || res.items || [];
          setAssignedHalaqah(list[0] || null);
        })
        .catch((err) => {
          console.error('Failed to load teacher halaqah:', err);
        })
        .finally(() => {
          setIsLoadingHalaqah(false);
        });
    }

    if (user && user.role === UserRole.STUDENT) {
      setIsLoadingStudentProfile(true);
      studentService
        .getStudentByUserId(user.id)
        .then((res) => {
          setStudentProfile(res);
        })
        .catch((err) => {
          console.error('Failed to load student profile:', err);
        })
        .finally(() => {
          setIsLoadingStudentProfile(false);
        });
    }

    if (user && user.role === UserRole.PARENT) {
      setIsLoadingChildren(true);
      studentService
        .getStudentsByParent(user.id)
        .then((res) => {
          setParentChildren(res);
        })
        .catch((err) => {
          console.error('Failed to load parent children:', err);
        })
        .finally(() => {
          setIsLoadingChildren(false);
        });
    }
  }, [user]);

  const handleToggleStatus = async () => {
    if (!user) return;
    try {
      await userService.toggleUserStatus(user.id);
      await fetchUserDetails();
      setSuccessMessage('تم تعديل حالة الحساب بنجاح');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setError(err.message || 'فشل تعديل حالة الحساب');
      setTimeout(() => setError(null), 4000);
    }
  };

  const handleUpdate = async (id: string, data: UpdateUserData) => {
    try {
      await userService.updateUser(id, data);
      await fetchUserDetails();
      setIsEditModalOpen(false);
      setSuccessMessage('تم تحديث بيانات المستخدم بنجاح');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setError(err.message || 'فشل تحديث بيانات المستخدم');
      setTimeout(() => setError(null), 4000);
      throw err;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await userService.deleteUser(id);
      setIsDeleteModalOpen(false);
      router.push('/dashboard/users');
    } catch (err: any) {
      setError(err.message || 'فشل حذف المستخدم');
      setTimeout(() => setError(null), 4000);
      throw err;
    }
  };

  if (isLoading) {
    return (
      <div className="py-28 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-9 h-9 animate-spin text-bayan-olive-800" />
        <span className="text-sm font-bold text-slate-700">جاري تحميل ملف المستخدم...</span>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          {error || 'المستخدم المطلوب غير موجود'}
        </h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          قد يكون الحساب قد تم حذفه أو أن المعرف الممرر غير صحيح
        </p>
        <Link
          href="/dashboard/users"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bayan-olive-900 text-white text-xs font-bold hover:bg-bayan-olive-950 transition-all cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة لقائمة المستخدمين</span>
        </Link>
      </div>
    );
  }

  const userRole = user.role as UserRole;
  const roleStyle = ROLE_BADGE_VARIANTS[userRole] || {
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-300',
  };

  const formattedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'غير متوفر';

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. شريط مسار التنقل */}
      <div className="flex items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 text-slate-500 font-medium">
          <Link
            href="/dashboard"
            className="hover:text-bayan-olive-800 transition-colors"
          >
            الرئيسية
          </Link>
          <span>/</span>
          <Link
            href="/dashboard/users"
            className="hover:text-bayan-olive-800 transition-colors"
          >
            إدارة الكادر والمستخدمين
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-bold truncate max-w-[200px]">
            {user.name}
          </span>
        </div>

        <Link
          href="/dashboard/users"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-all font-bold text-xs shadow-2xs"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>العودة للقائمة</span>
        </Link>
      </div>

      {/* الإشعارات */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 2. بطاقة ترويسة الملف الشخصي العلوية */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* الصورة الرمزية + المعلومات الرئيسية */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-bayan-olive-50 text-bayan-olive-900 font-black text-2xl sm:text-3xl flex items-center justify-center border border-bayan-olive-200/80 shadow-sm shrink-0">
              {user.name.charAt(0)}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {user.name}
                </h1>

                {/* شارة الدور */}
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border ${roleStyle.bg} ${roleStyle.text} ${roleStyle.border}`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>{ROLE_LABELS[userRole] || user.role}</span>
                </span>

                {/* شارة نشط / غير نشط */}
                {user.isActive ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>حساب نشط</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
                    <XCircle className="w-3.5 h-3.5" />
                    <span>حساب معطل</span>
                  </span>
                )}
              </div>

              {/* المعرف وتحذير كلمة المرور المؤقتة */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-mono">
                <span>المعرّف: {user.id}</span>
                {user.mustChangePassword && (
                  <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 font-sans font-bold text-[11px]">
                    <KeyRound className="w-3 h-3" />
                    <span>كلمة مرور مؤقتة (يلزم تحديثها عند الدخول)</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* شريط أزرار الإجراءات */}
          {isManagement && (
            <div className="flex items-center gap-2 w-full md:w-auto justify-end border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all cursor-pointer shadow-2xs"
              >
                <Pencil className="w-3.5 h-3.5 text-slate-600" />
                <span>تعديل</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={handleToggleStatus}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                    user.isActive
                      ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/80'
                      : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200/80'
                  }`}
                >
                  {user.isActive ? (
                    <>
                      <UserX className="w-3.5 h-3.5" />
                      <span>تعطيل الحساب</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>تفعيل الحساب</span>
                    </>
                  )}
                </button>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/80 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف الحساب</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. شبكة محتوى التفاصيل */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* العمود الأيسر (1/3): المعلومات الشخصية وبيانات التواصل */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-5">
            <h2 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <UsersIcon className="w-4 h-4 text-bayan-olive-800" />
              <span>بيانات الاتصال والحساب</span>
            </h2>

            <div className="space-y-4 text-xs sm:text-sm">
              {/* البريد الإلكتروني */}
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <span className="text-xs text-slate-400 block font-bold">البريد الإلكتروني</span>
                  <a
                    href={`mailto:${user.email}`}
                    className="text-slate-900 font-mono text-xs hover:text-bayan-olive-700 transition-colors block"
                    dir="ltr"
                  >
                    {user.email}
                  </a>
                </div>
              </div>

              {/* رقم الهاتف */}
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <span className="text-xs text-slate-400 block font-bold">رقم الهاتف</span>
                  <span className="text-slate-900 font-mono text-xs block" dir="ltr">
                    {user.phone || 'غير مسجل'}
                  </span>
                </div>
              </div>

              {/* تاريخ الانضمام */}
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <span className="text-xs text-slate-400 block font-bold">تاريخ إصدار الحساب</span>
                  <span className="text-slate-900 font-medium block">
                    {formattedDate}
                  </span>
                </div>
              </div>

              {/* حالة كلمة المرور */}
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <span className="text-xs text-slate-400 block font-bold">حالة كلمة المرور</span>
                  <span className="text-slate-900 font-medium block">
                    {user.mustChangePassword
                      ? 'مبدئية (بانتظار تغيير المستخدم لها)'
                      : 'محدثة ومفعلة بشكل شخصي'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* العمود الأيمن (2/3): وحدة المركز المتكيفة حسب الدور */}
        <div className="lg:col-span-2 space-y-6">
          {/* العرض المتكيف للمعلم */}
          {user.role === UserRole.TEACHER && (
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-2xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-bayan-gold-50 text-bayan-gold-700 flex items-center justify-center">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      الحلقة القرآنية المكلف بها
                    </h2>
                    <p className="text-xs text-slate-500">
                      متابعة الحلقة والجدول ومقاعد الطلاب التابعة للشيخ {user.name}
                    </p>
                  </div>
                </div>

                {assignedHalaqah ? (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
                    مكلّف بحلقة نشطة
                  </span>
                ) : (
                  <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-xl">
                    متاح للتعيين
                  </span>
                )}
              </div>

              {isLoadingHalaqah ? (
                <div className="py-8 text-center text-xs text-slate-400 font-bold flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-bayan-olive-700" />
                  <span>جاري تحميل بيانات الحلقة...</span>
                </div>
              ) : assignedHalaqah ? (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <Link
                        href={`/dashboard/halaqat/${assignedHalaqah.id}`}
                        className="text-base font-black text-slate-900 hover:text-bayan-olive-900 transition-colors"
                      >
                        {assignedHalaqah.name}
                      </Link>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="bg-white px-2 py-0.5 rounded-md border border-slate-200 font-bold text-slate-700">
                          {HALAQAH_LEVEL_LABELS[assignedHalaqah.level] || assignedHalaqah.level}
                        </span>
                        <span className="flex items-center gap-1 font-bold">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{assignedHalaqah.schedule.room}</span>
                        </span>
                      </div>
                    </div>

                    <Link
                      href={`/dashboard/halaqat/${assignedHalaqah.id}`}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-bayan-olive-900 hover:bg-bayan-olive-950 text-white font-bold text-xs transition-colors shrink-0"
                    >
                      <span>ملف الحلقة</span>
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200/60 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px] font-bold">أيام الانعقاد:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {assignedHalaqah.schedule.days.map((d) => (
                          <span
                            key={d}
                            className="bg-white text-slate-700 px-1.5 py-0.5 rounded-md border border-slate-200 text-[10px] font-bold"
                          >
                            {SCHEDULE_DAY_LABELS[d] || d}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px] font-bold">التوقيت:</span>
                      <span className="font-mono text-slate-800 font-bold block mt-1" dir="ltr">
                        {assignedHalaqah.schedule.startTime} - {assignedHalaqah.schedule.endTime}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px] font-bold">المقاعد المشغولة:</span>
                      <span className="font-mono text-slate-900 font-bold block mt-1">
                        {assignedHalaqah.currentEnrolledCount} / {assignedHalaqah.capacity} طالب
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center space-y-3">
                  <p className="text-xs font-bold text-slate-600">
                    هذا المحفّظ متاح حالياً ولم يُسند إليه إدارة أي حلقة بعد.
                  </p>
                  <Link
                    href="/dashboard/halaqat"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-bayan-olive-900 hover:bg-bayan-olive-950 text-white text-xs font-bold transition-all"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-bayan-gold-400" />
                    <span>الانتقال لقسم الحلقات لتعيينه</span>
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* العرض المتكيف للطالب */}
          {user.role === UserRole.STUDENT && (
            <div className="space-y-6">
              {isLoadingStudentProfile ? (
                <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-2xs text-center text-xs text-slate-400 font-bold flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-bayan-olive" />
                  <span>جاري تحميل الملف الأكاديمي للطالب...</span>
                </div>
              ) : studentProfile ? (
                <StudentProfileCard
                  student={studentProfile}
                  canManage={isManagement}
                />
              ) : (
                <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-2xs space-y-5">
                  <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                    <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive flex items-center justify-center">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900">
                        الملف الأكاديمي للطالب
                      </h2>
                      <p className="text-xs text-slate-500">
                        هذا الحساب مسجل كطالب في النظام ولكنه لم يُلحق بحلقة بعد
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-amber-900 text-xs flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <span className="font-bold block">
                        بانتظار إلحاق الطالب بالحلقة
                      </span>
                      <p className="text-amber-800">
                        وفق نموذج المركز، يتم قيد وإلحاق الطالب بحلقته القرآنية وتحديد
                        مستواه الأولي وموضع تسميعه من خلال شؤون الطلاب.
                      </p>
                    </div>
                  </div>

                  {isManagement && (
                    <div className="pt-2">
                      <Link
                        href="/dashboard/students"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-bayan-olive text-white rounded-xl text-xs font-bold hover:bg-bayan-olive-900 transition-colors shadow-2xs"
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>الانتقال لشؤون الطلاب لإلحاقه الآن</span>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* العرض المتكيف لولي الأمر */}
          {user.role === UserRole.PARENT && (
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-2xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                    <UsersIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-extrabold text-slate-900">
                        الأبناء المسجلون في المركز
                      </h2>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
                        {parentChildren.length}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      الطلاب التابعون لولي الأمر {user.name} وتقارير تقدمهم وحلقاتهم
                    </p>
                  </div>
                </div>

                {isManagement && (
                  <Link
                    href="/dashboard/students"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-bayan-olive/10 text-bayan-olive hover:bg-bayan-olive/20 rounded-xl text-xs font-bold transition-colors"
                  >
                    <span>إلحاق / ربط طالب</span>
                    <ChevronLeft className="w-4 h-4" />
                  </Link>
                )}
              </div>

              {isLoadingChildren ? (
                <div className="p-8 flex items-center justify-center gap-3 text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
                  <span className="text-xs font-medium">جاري جلب بيانات الأبناء...</span>
                </div>
              ) : parentChildren.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {parentChildren.map((child) => {
                    const levelBadge = STUDENT_QURAN_LEVEL_BADGES[child.currentLevel] || {
                      bg: 'bg-slate-100',
                      text: 'text-slate-700',
                      border: 'border-slate-200',
                    };
                    const statusBadge = ENROLLMENT_STATUS_BADGES[child.enrollmentStatus] || {
                      bg: 'bg-slate-100',
                      text: 'text-slate-700',
                      border: 'border-slate-200',
                    };
                    const memorizedPercent = Math.min(
                      100,
                      Math.round(((child.memorizedJuzCount || 0) / 30) * 100)
                    );

                    return (
                      <div
                        key={child.id}
                        className="p-5 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-white to-slate-50/60 hover:border-purple-300 transition-all flex flex-col justify-between gap-4 shadow-2xs"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-800 flex items-center justify-center font-bold text-sm">
                                {child.user?.name ? child.user.name.charAt(0) : 'ط'}
                              </div>
                              <div>
                                <h3 className="font-bold text-slate-900 text-sm">
                                  {child.user?.name || 'طالب مسجل'}
                                </h3>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
                                  >
                                    {ENROLLMENT_STATUS_LABELS[child.enrollmentStatus] ||
                                      child.enrollmentStatus}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span
                              className={`px-2 py-1 rounded-lg text-xs font-semibold border ${levelBadge.bg} ${levelBadge.text} ${levelBadge.border}`}
                            >
                              {STUDENT_QURAN_LEVEL_LABELS[child.currentLevel] ||
                                child.currentLevel}
                            </span>
                          </div>

                          <div className="p-3 rounded-xl bg-white border border-slate-100 space-y-2 text-xs">
                            <div className="flex items-center justify-between text-slate-600">
                              <span className="flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5 text-bayan-olive" />
                                <span>الحلقة القرآنية:</span>
                              </span>
                              <span className="font-bold text-slate-800">
                                {child.halaqah ? child.halaqah.name : 'غير مسجل في حلقة'}
                              </span>
                            </div>

                            {child.halaqah?.teacher && (
                              <div className="flex items-center justify-between text-slate-600">
                                <span className="flex items-center gap-1.5">
                                  <GraduationCap className="w-3.5 h-3.5 text-bayan-gold" />
                                  <span>الشيخ المحفّظ:</span>
                                </span>
                                <span className="font-medium text-slate-800">
                                  {child.halaqah.teacher.name}
                                </span>
                              </div>
                            )}

                            <div className="pt-2 border-t border-slate-100">
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="text-slate-500">مقدار الحفظ:</span>
                                <span className="font-bold text-bayan-olive">
                                  {child.memorizedJuzCount || 0} من 30 جزءاً ({memorizedPercent}%)
                                </span>
                              </div>
                              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-l from-bayan-olive to-bayan-olive-900 rounded-full transition-all"
                                  style={{ width: `${memorizedPercent}%` }}
                                />
                              </div>
                            </div>

                            {child.currentProgress?.surah && (
                              <div className="text-[11px] text-slate-500 pt-1 flex items-center justify-between">
                                <span>الموضع الحالي:</span>
                                <span className="font-semibold text-slate-700">
                                  سورة {child.currentProgress.surah}
                                  {child.currentProgress.ayah ? ` (آية ${child.currentProgress.ayah})` : ''}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                          <Link
                            href={`/dashboard/students/${child.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-xl text-xs font-bold transition-colors"
                          >
                            <span>الملف الأكاديمي الشامل</span>
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
                    <UsersIcon className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-800">
                      لا يوجد أبناء مرتبطون بهذا الحساب حالياً
                    </h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      يمكن لمدير المركز أو مسؤول التسجيل ربط الطلاب بهذا الحساب عبر تعديل بيانات الطالب في شؤون الطلاب وتحديد ولي الأمر.
                    </p>
                  </div>
                  {isManagement && (
                    <div className="pt-2">
                      <Link
                        href="/dashboard/students"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-bayan-olive text-white rounded-xl text-xs font-bold hover:bg-bayan-olive-900 transition-colors shadow-2xs"
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>الانتقال لشؤون الطلاب للربط</span>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* العرض المتكيف للإدارة */}
          {(user.role === UserRole.ADMIN ||
            user.role === UserRole.SUPERVISOR ||
            user.role === UserRole.REGISTRAR) && (
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-2xs space-y-5">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-900 flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    الصلاحيات والمهام الإدارية
                  </h2>
                  <p className="text-xs text-slate-500">
                    نطاق الصلاحيات الممنوحة لهذا الحساب الإداري في نظام بيان
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs sm:text-sm">
                <div className="flex items-center gap-2.5 text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>إدارة حسابات الكادر والمستخدمين وإصدار كلمات المرور المبدئية</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>الاطلاع على لوحة المؤشرات والإحصائيات العامة للمركز</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>الإشراف على حلقات التحفيظ ومتابعة معدلات الإنجاز القرآني</span>
                </div>
                {user.role === UserRole.ADMIN && (
                  <div className="flex items-center gap-2.5 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-bayan-gold-600 shrink-0" />
                    <span className="font-bold">
                      صلاحية كاملة (Super Admin): التحكم بالإعدادات، الحذف، وتعيين الصلاحيات
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* نافذة التعديل */}
      <EditUserModal
        user={user}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onUpdate={handleUpdate}
      />

      {/* نافذة الحذف */}
      <DeleteUserModal
        user={user}
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
};
