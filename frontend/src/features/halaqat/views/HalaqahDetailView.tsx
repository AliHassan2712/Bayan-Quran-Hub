'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { halaqahService } from '../services/halaqah.service';
import {
  Halaqah,
  HalaqahLevel,
  HalaqahStatus,
  HALAQAH_LEVEL_LABELS,
  HALAQAH_LEVEL_BADGES,
  HALAQAH_STATUS_LABELS,
  HALAQAH_GENDER_LABELS,
  SCHEDULE_DAY_LABELS,
} from '../types/halaqah.types';
import { UpdateHalaqahFormData } from '../schemas/halaqah.schema';
import { EditHalaqahModal } from '../components/EditHalaqahModal';
import { DeleteHalaqahModal } from '../components/DeleteHalaqahModal';
import { useAuthSession } from '@/features/auth';
import { userService, ManagedUser } from '@/features/users';
import { UserRole } from '@/shared';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  MapPin,
  GraduationCap,
  Users,
  Shield,
  Phone,
  Mail,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Sparkles,
  Info,
  UserPlus,
} from 'lucide-react';

interface HalaqahDetailViewProps {
  halaqahId: string;
}

export const HalaqahDetailView: React.FC<HalaqahDetailViewProps> = ({ halaqahId }) => {
  const router = useRouter();
  const { user: currentSessionUser } = useAuthSession();

  const [halaqah, setHalaqah] = useState<Halaqah | null>(null);
  const [teachers, setTeachers] = useState<ManagedUser[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const canManage =
    currentSessionUser?.role === UserRole.ADMIN ||
    currentSessionUser?.role === UserRole.REGISTRAR;

  const fetchHalaqahDetails = useCallback(async () => {
    if (!halaqahId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await halaqahService.getHalaqahById(halaqahId);
      setHalaqah(data);
    } catch (err: any) {
      setError(err.message || 'فشل تحميل بيانات الحلقة القرآنية');
    } finally {
      setIsLoading(false);
    }
  }, [halaqahId]);

  const [teacherAssignments, setTeacherAssignments] = useState<
    Record<string, { halaqahId: string; halaqahName: string }>
  >({});

  // Load teachers list for editing modal
  const fetchTeachers = useCallback(async () => {
    try {
      const [teacherList, assignments] = await Promise.all([
        userService.getTeachers(),
        halaqahService.getTeacherAssignments().catch(() => ({})),
      ]);
      setTeachers(teacherList);
      setTeacherAssignments(assignments);
    } catch (err) {
      console.error('Failed to load teachers for edit modal:', err);
    }
  }, []);

  useEffect(() => {
    fetchHalaqahDetails();
    fetchTeachers();
  }, [fetchHalaqahDetails, fetchTeachers]);

  const handleUpdate = async (id: string, data: UpdateHalaqahFormData) => {
    try {
      await halaqahService.updateHalaqah(id, data);
      await fetchHalaqahDetails();
      setIsEditModalOpen(false);
      setSuccessMessage('تم تحديث بيانات الحلقة القرآنية بنجاح');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setError(err.message || 'فشل تحديث بيانات الحلقة القرآنية');
      setTimeout(() => setError(null), 4000);
      throw err;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await halaqahService.deleteHalaqah(id);
      setIsDeleteModalOpen(false);
      router.push('/dashboard/halaqat');
    } catch (err: any) {
      setError(err.message || 'فشل حذف الحلقة القرآنية');
      setTimeout(() => setError(null), 4000);
      throw err;
    }
  };

  if (isLoading) {
    return (
      <div className="py-28 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-9 h-9 animate-spin text-bayan-olive-800" />
        <span className="text-sm font-bold text-slate-700">جاري تحميل ملف الحلقة القرآنية...</span>
      </div>
    );
  }

  if (error || !halaqah) {
    return (
      <div className="py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          {error || 'الحلقة القرآنية المطلوبة غير موجودة'}
        </h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          قد تكون الحلقة قد حُذفت أو أن المعرف الممرر غير صحيح
        </p>
        <Link
          href="/dashboard/halaqat"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bayan-olive-900 text-white text-xs font-bold hover:bg-bayan-olive-950 transition-all cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة لقائمة الحلقات</span>
        </Link>
      </div>
    );
  }

  const levelBadge = HALAQAH_LEVEL_BADGES[halaqah.level] || {
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-300',
  };

  const occupancyRatio =
    halaqah.capacity > 0
      ? Math.round((halaqah.currentEnrolledCount / halaqah.capacity) * 100)
      : 0;

  const remainingSeats = Math.max(0, halaqah.capacity - halaqah.currentEnrolledCount);

  const formattedDate = halaqah.createdAt
    ? new Date(halaqah.createdAt).toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'غير متوفر';

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Breadcrumbs Navigation */}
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
            href="/dashboard/halaqat"
            className="hover:text-bayan-olive-800 transition-colors"
          >
            إدارة الحلقات القرآنية
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-bold truncate max-w-[200px]">
            {halaqah.name}
          </span>
        </div>

        <Link
          href="/dashboard/halaqat"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-all font-bold text-xs shadow-2xs"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>العودة لقائمة الحلقات</span>
        </Link>
      </div>

      {/* Notifications */}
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

      {/* 2. Top Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* Main Info */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-bayan-olive-50 text-bayan-olive-900 font-black text-2xl sm:text-3xl flex items-center justify-center border border-bayan-olive-200/80 shadow-sm shrink-0">
              <BookOpen className="w-8 h-8 sm:w-10 sm:h-10 text-bayan-olive-800" />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {halaqah.name}
                </h1>

                {/* Level Badge */}
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold border ${levelBadge.bg} ${levelBadge.text} ${levelBadge.border}`}
                >
                  {HALAQAH_LEVEL_LABELS[halaqah.level] || halaqah.level}
                </span>

                {/* Gender Badge */}
                <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold border bg-slate-50 text-slate-700 border-slate-200">
                  {HALAQAH_GENDER_LABELS[halaqah.gender] || halaqah.gender}
                </span>

                {/* Status Badge */}
                {halaqah.status === HalaqahStatus.ACTIVE ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{HALAQAH_STATUS_LABELS[HalaqahStatus.ACTIVE]}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{HALAQAH_STATUS_LABELS[halaqah.status] || halaqah.status}</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-mono">
                <span>معرّف الحلقة: {halaqah.id}</span>
                <span className="text-slate-300">•</span>
                <span className="font-sans">تاريخ التأسيس: {formattedDate}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          {canManage && (
            <div className="flex items-center gap-2 w-full md:w-auto">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-all shadow-2xs cursor-pointer"
              >
                <Pencil className="w-4 h-4 text-slate-500" />
                <span>تعديل الحلقة</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(true)}
                className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50/60 hover:bg-rose-100 text-rose-700 text-xs sm:text-sm font-bold transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Four Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: الشيخ المحفّظ */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">الشيخ المحفّظ</span>
            <div className="w-8 h-8 rounded-xl bg-bayan-olive-100 text-bayan-olive-900 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>

          {halaqah.teacher ? (
            <div className="space-y-2">
              <Link
                href={`/dashboard/users/${halaqah.teacher.id}`}
                className="text-sm font-black text-slate-900 hover:text-bayan-olive-800 transition-colors block truncate"
              >
                {halaqah.teacher.name}
              </Link>
              <div className="space-y-1 text-xs text-slate-500">
                <div className="flex items-center gap-1.5 truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{halaqah.teacher.email}</span>
                </div>
                {halaqah.teacher.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span dir="ltr">{halaqah.teacher.phone}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 font-bold py-2">لم يتم تعيين محفّظ لهذه الحلقة بعد</p>
          )}
        </div>

        {/* Card 2: المواعيد والتوقيت */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">الجدول والمكان</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-1.5 text-slate-700 font-bold">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{halaqah.schedule.room || 'غير محدد'}</span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-600" dir="ltr">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{halaqah.schedule.startTime} - {halaqah.schedule.endTime}</span>
            </div>

            <div className="flex flex-wrap gap-1 pt-1">
              {halaqah.schedule.days.map((day) => (
                <span
                  key={day}
                  className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-bold text-[11px]"
                >
                  {SCHEDULE_DAY_LABELS[day] || day}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: المشرف الأكاديمي */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">المشرف الأكاديمي</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
          </div>

          {halaqah.supervisor ? (
            <div className="space-y-2">
              <p className="text-sm font-black text-slate-900 truncate">
                {halaqah.supervisor.name}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{halaqah.supervisor.email}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-700">الإدارة العامة للمركز</p>
              <p className="text-[11px] text-slate-400">إشراف أكاديمي مباشر من الإدارة</p>
            </div>
          )}
        </div>

        {/* Card 4: الطاقة الاستيعابية والطلاب */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">نسبة الإشغال</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-black text-slate-900 font-mono">
                {halaqah.currentEnrolledCount} / {halaqah.capacity}
              </span>
              <span className="text-xs font-bold text-slate-500">
                {remainingSeats} مقعد متاح
              </span>
            </div>

            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  occupancyRatio >= 90
                    ? 'bg-rose-500'
                    : occupancyRatio >= 70
                    ? 'bg-amber-500'
                    : 'bg-bayan-olive-700'
                }`}
                style={{ width: `${Math.min(occupancyRatio, 100)}%` }}
              />
            </div>

            <span className="text-[11px] text-slate-400 font-bold block">
              نسبة امتلاء الحلقة: {occupancyRatio}%
            </span>
          </div>
        </div>
      </div>

      {/* 4. Detailed Sections: Description & Enrolled Students */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Description & Curriculum Notes (1 col) */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm border-b border-slate-100 pb-3">
            <Info className="w-4 h-4 text-bayan-olive-800" />
            <span>وصف ومنهج الحلقة</span>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-slate-600">
            <div>
              <span className="font-bold text-slate-800 block mb-1">المنهج والوصف:</span>
              <p className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                {halaqah.description || 'حلقة قرآنية للعناية بالتسميع والحفظ المتدرج وتصحيح التلاوة.'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Enrolled Students List Preview (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-bayan-olive-800" />
              <h2 className="font-extrabold text-slate-900 text-sm">
                الطلاب المقيدون بالحلقة ({halaqah.currentEnrolledCount})
              </h2>
            </div>
          </div>

          {halaqah.currentEnrolledCount === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto border border-slate-100">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-slate-600">لا يوجد طلاب مسجلون في هذه الحلقة حالياً</p>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                يتم قيد وتوزيع الطلاب من خلال قسم شؤون الطلاب (طالب واحد لكل حلقة)
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600 text-center font-bold">
              مسجل في هذه الحلقة {halaqah.currentEnrolledCount} طالب.
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && (
        <EditHalaqahModal
          halaqah={halaqah}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onUpdate={handleUpdate}
          teachers={teachers}
          teacherAssignments={teacherAssignments}
        />
      )}

      {/* Delete Modal */}
      {isDeleteModalOpen && (
        <DeleteHalaqahModal
          halaqah={halaqah}
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};
