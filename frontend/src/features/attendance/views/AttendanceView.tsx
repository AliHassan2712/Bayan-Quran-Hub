'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { halaqahService, Halaqah } from '@/features/halaqat';
import { useAuthSession } from '@/features/auth';
import { UserRole } from '@/shared';
import {
  AttendanceStatus,
  AttendanceRosterStudent,
  HalaqahAttendanceSummary,
  CenterAttendanceOverviewStats,
} from '../types/attendance.types';
import { attendanceService } from '../services/attendance.service';
import {
  AttendanceKPIHeader,
  HalaqahOption,
} from '../components/AttendanceKPIHeader';
import { AttendanceRosterTable } from '../components/AttendanceRosterTable';
import { PrintableAttendanceSheetModal } from '../components/PrintableAttendanceSheetModal';
import {
  CalendarCheck2,
  Building2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Info,
  ChevronDown,
  ChevronUp,
  Printer,
} from 'lucide-react';

export const AttendanceView: React.FC = () => {
  const searchParams = useSearchParams();
  const initialHalaqahIdFromUrl = searchParams.get('halaqahId') || '';

  const { user } = useAuthSession();
  const isTeacher = user?.role === UserRole.TEACHER;

  // الحلقة والتاريخ المحددان
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<string>(() => {
    if (initialHalaqahIdFromUrl) return initialHalaqahIdFromUrl;
    if (user?.role === UserRole.TEACHER && user?.halaqahId) return user.halaqahId;
    return '';
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });

  // إبقاء selectedHalaqahId متزامنًا إذا تم تحديد halaqahId الخاص بالمعلم لاحقًا
  useEffect(() => {
    if (isTeacher && user?.halaqahId && !selectedHalaqahId) {
      setSelectedHalaqahId(user.halaqahId);
    }
  }, [isTeacher, user?.halaqahId, selectedHalaqahId]);

  // قوائم الحلقات
  const [halaqat, setHalaqat] = useState<HalaqahOption[]>([]);
  const [isLoadingHalaqat, setIsLoadingHalaqat] = useState<boolean>(true);

  // حالة الحضور
  const [roster, setRoster] = useState<AttendanceRosterStudent[]>([]);
  const [summary, setSummary] = useState<HalaqahAttendanceSummary | null>(null);
  const [isLoadingRoster, setIsLoadingRoster] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // إحصائيات النظرة العامة للمركز
  const [centerStats, setCenterStats] = useState<CenterAttendanceOverviewStats | null>(null);
  const [showCenterOverview, setShowCenterOverview] = useState<boolean>(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);

  // الرسائل
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canManage =
    user?.role === UserRole.ADMIN ||
    user?.role === UserRole.SUPERVISOR ||
    user?.role === UserRole.REGISTRAR ||
    user?.role === UserRole.TEACHER;

  // 1. تحميل الحلقات النشطة
  useEffect(() => {
    setIsLoadingHalaqat(true);
    halaqahService
      .getHalaqat({ status: 'ACTIVE', limit: 100 })
      .then((res) => {
        const list = res.halaqat || res.items || [];
        const mapped: HalaqahOption[] = list.map((h: any) => ({
          id: h.id,
          name: h.name,
          level: h.level,
        }));
        setHalaqat(mapped);

        // إذا لم يتم تحديد حلقة مسبقًا عبر الرابط، يتم اختيار الحلقة الأولى افتراضيًا
        if (!selectedHalaqahId && mapped.length > 0) {
          setSelectedHalaqahId(mapped[0].id);
        }
      })
      .catch((err) => {
        console.error('Failed to load halaqat for attendance view:', err);
        setErrorMessage('تعذر تحميل قائمة الحلقات القرآنية');
      })
      .finally(() => {
        setIsLoadingHalaqat(false);
      });
  }, []);

  // 2. جلب إحصائيات المركز للتاريخ المحدد (للمسؤولين فقط)
  const loadCenterStats = useCallback(async (date: string) => {
    if (isTeacher) return;
    try {
      const stats = await attendanceService.getCenterAttendanceOverview(date);
      setCenterStats(stats);
    } catch (err) {
      console.error('Failed to load center attendance overview:', err);
    }
  }, [isTeacher]);

  useEffect(() => {
    if (!isTeacher) {
      loadCenterStats(selectedDate);
    }
  }, [selectedDate, loadCenterStats, isTeacher]);

  // 3. تحميل حضور الحلقة للحلقة والتاريخ المحددين
  const loadHalaqahAttendance = useCallback(
    async (halaqahId: string, date: string) => {
      if (!halaqahId) {
        setRoster([]);
        setSummary(null);
        return;
      }
      setIsLoadingRoster(true);
      setErrorMessage(null);
      try {
        const data = await attendanceService.getHalaqahAttendance(halaqahId, date);
        setRoster(data.roster || []);
        setSummary(data.summary || null);
        setHasUnsavedChanges(false);
      } catch (err: any) {
        console.error('Failed to load halaqah attendance:', err);
        setErrorMessage(
          err.response?.data?.message || err.message || 'فشل في استرجاع كشف حضور الحلقة'
        );
      } finally {
        setIsLoadingRoster(false);
      }
    },
    []
  );

  useEffect(() => {
    if (selectedHalaqahId) {
      loadHalaqahAttendance(selectedHalaqahId, selectedDate);
    }
  }, [selectedHalaqahId, selectedDate, loadHalaqahAttendance]);

  // حساب الملخص المباشر عند تغير الحالات محليًا
  const recomputeSummary = (updatedRoster: AttendanceRosterStudent[]) => {
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;

    updatedRoster.forEach((item) => {
      if (item.status === AttendanceStatus.PRESENT) presentCount++;
      else if (item.status === AttendanceStatus.ABSENT) absentCount++;
      else if (item.status === AttendanceStatus.LATE) lateCount++;
      else if (item.status === AttendanceStatus.EXCUSED) excusedCount++;
    });

    const totalStudents = updatedRoster.length;
    const attendanceRate =
      totalStudents > 0
        ? Math.round(((presentCount + lateCount) / totalStudents) * 100)
        : 100;

    setSummary((prev) =>
      prev
        ? {
            ...prev,
            totalStudents,
            recordedCount: totalStudents,
            unrecordedCount: 0,
            presentCount,
            absentCount,
            lateCount,
            excusedCount,
            attendanceRate,
          }
        : {
            totalStudents,
            recordedCount: totalStudents,
            unrecordedCount: 0,
            presentCount,
            absentCount,
            lateCount,
            excusedCount,
            attendanceRate,
            isFullyRecorded: true,
          }
    );
  };

  // معالج تغيير الحالة
  const handleStatusChange = (studentId: string, newStatus: AttendanceStatus) => {
    setRoster((prev) => {
      const updated = prev.map((item) =>
        item.student.id === studentId ? { ...item, status: newStatus } : item
      );
      recomputeSummary(updated);
      return updated;
    });
    setHasUnsavedChanges(true);
  };

  // معالج تغيير الملاحظات
  const handleNotesChange = (studentId: string, notes: string) => {
    setRoster((prev) =>
      prev.map((item) =>
        item.student.id === studentId ? { ...item, notes } : item
      )
    );
    setHasUnsavedChanges(true);
  };

  // إجراء جماعي: تحضير الجميع كحاضرين
  const handleMarkAllPresent = () => {
    setRoster((prev) => {
      const updated = prev.map((item) => ({
        ...item,
        status: AttendanceStatus.PRESENT,
      }));
      recomputeSummary(updated);
      return updated;
    });
    setHasUnsavedChanges(true);
  };

  // حفظ الحضور الجماعي
  const handleSave = async () => {
    if (!selectedHalaqahId || roster.length === 0) return;
    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const payload = {
        halaqahId: selectedHalaqahId,
        date: selectedDate,
        records: roster.map((r) => ({
          studentId: r.student.id,
          status: r.status,
          notes: r.notes || '',
        })),
      };

      const res = await attendanceService.recordBulkAttendance(payload);
      setSuccessMessage(res.message || 'تم اعتماد وتوثيق كشف الحضور بنجاح');
      setHasUnsavedChanges(false);

      // تحديث بيانات حضور الحلقة وإحصائيات المركز
      await Promise.all([
        loadHalaqahAttendance(selectedHalaqahId, selectedDate),
        loadCenterStats(selectedDate),
      ]);

      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: any) {
      console.error('Failed to save bulk attendance:', err);
      setErrorMessage(
        err.response?.data?.message || err.message || 'فشل في حفظ وتوثيق كشف الحضور'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. لافتة الترويسة */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#1C4B33] text-white flex items-center justify-center shadow-sm">
              <CalendarCheck2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {isTeacher ? 'كشف حضور وغياب حلقتي' : 'نظام الحضور والغياب الذكي'}
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                {isTeacher
                  ? `رصد وتوثيق انضباط طلاب ${user?.halaqahName || 'حلقتك القرآنية'}، التحضير الفوري، واحتساب نسب الحضور`
                  : 'رصد وتوثيق انضباط الحلقات، التحضير الفوري، واحتساب نسب الحضور التراكمية'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* زر طباعة الكشف الشهري */}
          <button
            type="button"
            onClick={() => setIsPrintModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition-all shadow-2xs cursor-pointer"
          >
            <Printer className="w-4 h-4 text-bayan-olive-900" />
            <span>طباعة كشف الحضور الشهري</span>
          </button>

          {/* زر تبديل النظرة العامة للمركز (مخفي عن المعلمين) */}
          {!isTeacher && centerStats && (
            <button
              type="button"
              onClick={() => setShowCenterOverview((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-[#C28E5C]" />
              <span>مؤشرات المركز العامة</span>
              {showCenterOverview ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* 2. الرسائل (نجاح / خطأ) */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-black flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold px-2 py-1"
          >
            ✕
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-xs sm:text-sm font-black flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-700 hover:text-rose-950 font-bold px-2 py-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. بطاقة النظرة العامة على مستوى المركز (قابلة للطي) */}
      {showCenterOverview && centerStats && (
        <div className="bg-white rounded-3xl p-6 border border-bayan-gold/40 shadow-sm space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#1C4B33]" />
              <h3 className="text-sm font-black text-slate-900">
                مؤشرات الحضور لعموم المركز (تاريخ {selectedDate})
              </h3>
            </div>
            <span className="text-xs font-bold text-slate-500">
              تم رصد {centerStats.recordedHalaqatCount} من {centerStats.totalHalaqat} حلقات
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[11px] font-bold text-slate-500 block mb-1">الطلاب المسجلون</span>
              <span className="text-lg font-black text-slate-900">{centerStats.totalActiveStudents}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[11px] font-bold text-slate-500 block mb-1">الطلاب المرصودون</span>
              <span className="text-lg font-black text-slate-900">{centerStats.totalRecordedStudents}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
              <span className="text-[11px] font-bold text-emerald-800 block mb-1">حاضرون</span>
              <span className="text-lg font-black text-emerald-800">{centerStats.present}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-center">
              <span className="text-[11px] font-bold text-rose-800 block mb-1">غائبون</span>
              <span className="text-lg font-black text-rose-800">{centerStats.absent}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-center">
              <span className="text-[11px] font-bold text-amber-800 block mb-1">متأخرون</span>
              <span className="text-lg font-black text-amber-800">{centerStats.late}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
              <span className="text-[11px] font-bold text-emerald-800 block mb-1">نسبة الحضور</span>
              <span className="text-lg font-black text-emerald-800">{centerStats.centerAttendanceRate}%</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. ترويسة مؤشرات الأداء وعناصر التحكم */}
      <AttendanceKPIHeader
        selectedHalaqahId={selectedHalaqahId}
        onSelectHalaqah={(id) => setSelectedHalaqahId(id)}
        halaqat={halaqat}
        selectedDate={selectedDate}
        onSelectDate={(date) => setSelectedDate(date)}
        summary={summary}
        onMarkAllPresent={handleMarkAllPresent}
        onSave={handleSave}
        isSaving={isSaving}
        hasUnsavedChanges={hasUnsavedChanges}
        canManage={canManage}
        isTeacher={isTeacher}
        teacherHalaqahName={user?.halaqahName}
      />

      {/* 5. جدول الكشف */}
      <AttendanceRosterTable
        roster={roster}
        isLoading={isLoadingRoster}
        onStatusChange={handleStatusChange}
        onNotesChange={handleNotesChange}
        canManage={canManage}
      />

      {/* نافذة كشف الحضور الشهري القابل للطباعة */}
      <PrintableAttendanceSheetModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        halaqahName={
          halaqat.find((h) => h.id === selectedHalaqahId)?.name ||
          user?.halaqahName ||
          'حلقة القرآن الكريم'
        }
        teacherName={user?.name || 'الشيخ المشرف'}
        students={roster.map((s) => ({
          id: s.student.id,
          name: s.student.name,
        }))}
      />
    </div>
  );
};
