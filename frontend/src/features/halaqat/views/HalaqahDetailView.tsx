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
import { AssignStudentsModal } from '../components/AssignStudentsModal';
import { useAuthSession } from '@/features/auth';
import { userService, ManagedUser } from '@/features/users';
import {
  studentService,
  StudentItem,
  STUDENT_QURAN_LEVEL_LABELS,
  STUDENT_QURAN_LEVEL_BADGES,
  EnrollStudentModal,
  EditStudentModal,
  AvailableStudentUser,
  EnrollStudentPayload,
  UpdateStudentPayload,
} from '@/features/students';
import {
  recitationService,
  LiveRecitationModal,
  CreateRecitationPayload,
} from '@/features/recitations';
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
  CalendarCheck2,
  CalendarRange,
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

  // Student Roster & Enroll Modal state
  const [enrolledStudents, setEnrolledStudents] = useState<StudentItem[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [availableStudents, setAvailableStudents] = useState<AvailableStudentUser[]>([]);
  const [parents, setParents] = useState<ManagedUser[]>([]);
  const [allHalaqat, setAllHalaqat] = useState<Halaqah[]>([]);
  const [selectedStudentForEdit, setSelectedStudentForEdit] = useState<StudentItem | null>(null);
  const [selectedStudentForRecitation, setSelectedStudentForRecitation] = useState<StudentItem | null>(null);

  const canManage =
    currentSessionUser?.role === UserRole.ADMIN ||
    currentSessionUser?.role === UserRole.REGISTRAR;

  const isTeacher = currentSessionUser?.role === UserRole.TEACHER;

  const canRecite =
    currentSessionUser?.role === UserRole.ADMIN ||
    currentSessionUser?.role === UserRole.REGISTRAR ||
    currentSessionUser?.role === UserRole.TEACHER;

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

  const fetchEnrolledStudents = useCallback(async () => {
    if (!halaqahId) return;
    setIsLoadingStudents(true);
    try {
      const list = await studentService.getStudentsByHalaqah(halaqahId);
      setEnrolledStudents(list);
    } catch (err) {
      console.error('Failed to load halaqah students roster:', err);
    } finally {
      setIsLoadingStudents(false);
    }
  }, [halaqahId]);

  const loadEnrollAuxData = useCallback(async () => {
    if (!canManage) return;
    try {
      const [availRes, parentsRes, halaqatRes] = await Promise.all([
        studentService.getAvailableStudents().catch(() => []),
        userService
          .getUsers({ role: UserRole.PARENT, limit: 100 })
          .then((r) => r.users || [])
          .catch(() => []),
        halaqahService
          .getHalaqat({ limit: 100 })
          .then((r) => r.halaqat || r.items || [])
          .catch(() => []),
      ]);
      setAvailableStudents(availRes);
      setParents(parentsRes);
      setAllHalaqat(halaqatRes);
    } catch (err) {
      console.error('Failed to load aux data for enroll modal:', err);
    }
  }, [canManage]);

  const [teacherAssignments, setTeacherAssignments] = useState<
    Record<string, { halaqahId: string; halaqahName: string }>
  >({});

  // Load teachers list for editing modal
  const fetchTeachers = useCallback(async () => {
    if (!canManage) return;
    try {
      const [teacherList, assignments] = await Promise.all([
        userService.getTeachers().catch(() => []),
        halaqahService.getTeacherAssignments().catch(() => ({})),
      ]);
      setTeachers(teacherList || []);
      setTeacherAssignments(assignments || {});
    } catch (err) {
      console.error('Failed to load teachers for edit modal:', err);
    }
  }, [canManage]);

  useEffect(() => {
    fetchHalaqahDetails();
    fetchEnrolledStudents();
    fetchTeachers();
    loadEnrollAuxData();
  }, [fetchHalaqahDetails, fetchEnrolledStudents, fetchTeachers, loadEnrollAuxData]);

  const handleEnrollStudent = async (payload: EnrollStudentPayload) => {
    try {
      await studentService.enrollStudent(payload);
      setIsEnrollModalOpen(false);
      setSuccessMessage('تم إلحاق الطالب بنجاح بالحلقة وتحديث سعة المقاعد');
      fetchHalaqahDetails();
      fetchEnrolledStudents();
      loadEnrollAuxData();
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err: any) {
      throw err;
    }
  };

  const handleUpdateStudent = async (id: string, payload: UpdateStudentPayload) => {
    try {
      await studentService.updateStudent(id, payload);
      setSelectedStudentForEdit(null);
      setSuccessMessage('تم تحديث بيانات الطالب وحلقته بنجاح');
      fetchHalaqahDetails();
      fetchEnrolledStudents();
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err: any) {
      throw err;
    }
  };

  const handleCreateHalaqahRecitation = async (payload: CreateRecitationPayload) => {
    try {
      await recitationService.createRecitation(payload);
      setSelectedStudentForRecitation(null);
      setSuccessMessage('تم رصد وتوثيق جلسة التسميع بنجاح وتحديث تقدم الطالب');
      fetchHalaqahDetails();
      fetchEnrolledStudents();
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err: any) {
      throw err;
    }
  };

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
          {!isTeacher ? (
            <>
              <Link
                href="/dashboard/halaqat"
                className="hover:text-bayan-olive-800 transition-colors"
              >
                إدارة الحلقات القرآنية
              </Link>
              <span>/</span>
            </>
          ) : (
            <>
              <span className="text-slate-600 font-bold">حلقتي القرآنية</span>
              <span>/</span>
            </>
          )}
          <span className="text-slate-900 font-bold truncate max-w-[200px]">
            {halaqah.name}
          </span>
        </div>

        {!isTeacher && (
          <Link
            href="/dashboard/halaqat"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-all font-bold text-xs shadow-2xs"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة لقائمة الحلقات</span>
          </Link>
        )}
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
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <Link
              href={`/dashboard/attendance?halaqahId=${halaqah.id}`}
              className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs sm:text-sm font-extrabold transition-all shadow-sm active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <CalendarCheck2 className="w-4 h-4 text-[#C28E5C]" />
              <span>كشف الحضور والغياب</span>
            </Link>

            <Link
              href={`/dashboard/plans?halaqahId=${halaqah.id}`}
              className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-bold transition-all shadow-2xs active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <CalendarRange className="w-4 h-4 text-[#1C4B33]" />
              <span>خطط الحفظ الأسبوعية</span>
            </Link>

            {canManage && (
              <>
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
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. Four Information Cards (Serene Row) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: الشيخ المحفّظ */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-xs space-y-2.5 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">الشيخ المحفّظ</span>
            <div className="w-8 h-8 rounded-xl bg-bayan-olive/8 text-bayan-olive flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>

          {halaqah.teacher ? (
            <div className="space-y-1.5">
              {canManage ? (
                <Link
                  href={`/dashboard/users/${halaqah.teacher.id}`}
                  className="text-sm font-bold text-slate-900 hover:text-bayan-olive transition-colors block truncate"
                >
                  {halaqah.teacher.name}
                </Link>
              ) : (
                <span className="text-sm font-bold text-slate-900 block truncate">
                  {halaqah.teacher.name}
                </span>
              )}
              <div className="space-y-0.5 text-xs text-slate-500">
                <div className="flex items-center gap-1.5 truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{halaqah.teacher.email}</span>
                </div>
                {halaqah.teacher.phone && (
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span dir="ltr">{halaqah.teacher.phone}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-1">لم يتم تعيين محفّظ بعد</p>
          )}
        </div>

        {/* Card 2: المواعيد والتوقيت */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-xs space-y-2.5 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">الجدول والمكان</span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 text-slate-800 font-semibold">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{halaqah.schedule.room || 'غير محدد'}</span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-600 font-mono text-[11px]" dir="ltr">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{halaqah.schedule.startTime} - {halaqah.schedule.endTime}</span>
            </div>

            <div className="flex flex-wrap gap-1 pt-0.5">
              {halaqah.schedule.days.map((day) => (
                <span
                  key={day}
                  className="bg-slate-100/80 text-slate-700 px-1.5 py-0.5 rounded-md font-medium text-xs"
                >
                  {SCHEDULE_DAY_LABELS[day] || day}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: المشرف الأكاديمي */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-xs space-y-2.5 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">المشرف الأكاديمي</span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
          </div>

          {halaqah.supervisor ? (
            <div className="space-y-1.5">
              <p className="text-sm font-bold text-slate-900 truncate">
                {halaqah.supervisor.name}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{halaqah.supervisor.email}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-slate-700">إدارة المركز</p>
              <p className="text-xs text-slate-400">إشراف أكاديمي مباشر</p>
            </div>
          )}
        </div>

        {/* Card 4: الطاقة الاستيعابية والطلاب */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-xs space-y-2.5 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">نسبة الإشغال</span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-slate-900 font-sans tracking-tight">
                {halaqah.currentEnrolledCount} / {halaqah.capacity}
              </span>
              <span className="text-xs text-slate-500">
                {remainingSeats} مقعد متاح
              </span>
            </div>

            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  occupancyRatio >= 95
                    ? 'bg-rose-500'
                    : occupancyRatio >= 80
                    ? 'bg-amber-500'
                    : 'bg-bayan-olive'
                }`}
                style={{ width: `${Math.min(occupancyRatio, 100)}%` }}
              />
            </div>

            <span className="text-xs text-slate-400 font-sans block">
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

        {/* Right Column: Enrolled Students List Live Roster (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-bayan-olive-800" />
              <h2 className="font-extrabold text-slate-900 text-sm">
                الطلاب المقيدون بالحلقة ({enrolledStudents.length} / {halaqah.capacity})
              </h2>
            </div>

            {canManage && remainingSeats > 0 && (
              <button
                type="button"
                onClick={() => setIsAssignModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-bayan-olive text-white rounded-xl text-xs font-bold hover:bg-bayan-olive-900 transition-colors shadow-2xs cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>إلحاق طالب بالحلقة</span>
              </button>
            )}
          </div>

          {isLoadingStudents ? (
            <div className="py-12 text-center text-xs text-slate-400 font-bold flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-bayan-olive" />
              <span>جاري تحميل قائمة الطلاب...</span>
            </div>
          ) : enrolledStudents.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto border border-slate-100">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-slate-600">
                لا يوجد طلاب مسجلون في هذه الحلقة حالياً
              </p>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                الحلقة متاحة وتستوعب حتى {halaqah.capacity} طالباً. يمكنك إلحاق طلاب
                جدد بالضغط على الزر أعلاه.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {enrolledStudents.map((s, idx) => {
                const studentId = s.id || (s as any)._id || `student-${idx}`;
                const sLevelBadge = STUDENT_QURAN_LEVEL_BADGES[s.currentLevel] || {
                  bg: 'bg-slate-100',
                  text: 'text-slate-800',
                  border: 'border-slate-300',
                };
                const memPct = Math.min(
                  100,
                  Math.round(((s.memorizedJuzCount || 0) / 30) * 100)
                );

                return (
                  <div
                    key={studentId}
                    className="p-4 rounded-2xl bg-white border border-slate-200/70 hover:border-slate-300 shadow-xs transition-all flex flex-col justify-between space-y-3 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-bayan-olive/8 border border-bayan-olive/15 flex items-center justify-center shrink-0 text-bayan-olive font-bold text-xs select-none">
                          {s.user?.name
                            ? s.user.name
                                .split(' ')
                                .map((n) => n[0])
                                .slice(0, 2)
                                .join('')
                            : 'ط'}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/dashboard/students/${studentId}`}
                            className="text-xs font-bold text-slate-900 group-hover:text-bayan-olive transition-colors block truncate"
                          >
                            {s.user?.name}
                          </Link>
                          <span className="text-xs text-slate-400 block dir-ltr text-right truncate">
                            {s.user?.email}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {s.isPreparedToday && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                            title="الطالب أتم التحضير المنزلي لورد اليوم ومستعد للتسميع في الحلقة"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>جاهز</span>
                          </span>
                        )}
                        <span
                          className="inline-flex items-center px-1.5 py-0.5 rounded-md text-xs font-medium bg-slate-100/80 text-slate-700 border border-slate-200/60 shrink-0"
                        >
                          {STUDENT_QURAN_LEVEL_LABELS[s.currentLevel] || s.currentLevel}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="font-medium text-slate-600">
                          المحفوظ: {s.memorizedJuzCount || 0} / 30
                        </span>
                        <span className="font-bold text-slate-800 font-sans">
                          {memPct}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            memPct >= 100 ? 'bg-bayan-gold' : 'bg-bayan-olive'
                          }`}
                          style={{ width: `${memPct}%` }}
                        />
                      </div>
                      {s.currentProgress && (
                        <p className="text-xs text-slate-500 truncate pt-0.5">
                          الموضع: <span className="text-slate-700 font-medium">{s.currentProgress.surah}</span>
                          {s.currentProgress.ayah
                            ? ` (آية ${s.currentProgress.ayah})`
                            : ''}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="text-slate-400 truncate">
                        {s.parent ? `ولي الأمر: ${s.parent.name}` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        {canRecite && (
                          <button
                            type="button"
                            onClick={() => setSelectedStudentForRecitation(s)}
                            className="px-3 py-1.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                            title="بدء جلسة تسميع لهذا الطالب في الحلقة"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>تسميع</span>
                          </button>
                        )}
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => setSelectedStudentForEdit(s)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs inline-flex items-center gap-1.5 border border-slate-300 transition-colors cursor-pointer"
                            title="تعديل بيانات الطالب أو نقله لحلقة أخرى"
                          >
                            <Pencil className="w-3.5 h-3.5 text-slate-500" />
                            <span>تعديل</span>
                          </button>
                        )}
                        <Link
                          href={`/dashboard/students/${studentId}`}
                          className="text-bayan-olive hover:text-bayan-olive-900 font-bold shrink-0"
                        >
                          الملف الأكاديمي ←
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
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

      {/* Assign Existing Students to this Halaqah Modal (Choosing students by criteria) */}
      {isAssignModalOpen && halaqah && (
        <AssignStudentsModal
          isOpen={isAssignModalOpen}
          onClose={() => setIsAssignModalOpen(false)}
          halaqah={halaqah}
          onSuccess={() => {
            fetchHalaqahDetails();
            fetchEnrolledStudents();
            setSuccessMessage('تم إلحاق وتسكين الطلاب بنجاح في الحلقة');
          }}
          onOpenCreateStudent={() => setIsEnrollModalOpen(true)}
        />
      )}

      {/* Enroll Student to this Halaqah Modal */}
      {isEnrollModalOpen && (
        <EnrollStudentModal
          isOpen={isEnrollModalOpen}
          onClose={() => setIsEnrollModalOpen(false)}
          onSuccess={handleEnrollStudent}
          availableUsers={availableStudents}
          activeHalaqat={[halaqah]}
          parents={parents}
          preselectedHalaqahId={halaqah.id}
        />
      )}

      {/* Edit / Transfer Student Modal */}
      {selectedStudentForEdit && (
        <EditStudentModal
          isOpen={!!selectedStudentForEdit}
          onClose={() => setSelectedStudentForEdit(null)}
          student={selectedStudentForEdit}
          activeHalaqat={allHalaqat.length > 0 ? allHalaqat : [halaqah]}
          parents={parents}
          onSuccess={handleUpdateStudent}
        />
      )}

      {/* Live Recitation Modal */}
      {selectedStudentForRecitation && (
        <LiveRecitationModal
          isOpen={!!selectedStudentForRecitation}
          onClose={() => setSelectedStudentForRecitation(null)}
          onSuccess={handleCreateHalaqahRecitation}
          preselectedStudent={{
            id: selectedStudentForRecitation.id,
            name: selectedStudentForRecitation.user?.name || 'الطالب',
            halaqahId: halaqah.id,
            halaqahName: halaqah.name,
            currentProgress: selectedStudentForRecitation.currentProgress,
            currentLevel: selectedStudentForRecitation.currentLevel,
          }}
          preselectedHalaqahId={halaqah.id}
          halaqatList={[halaqah]}
          studentsList={enrolledStudents.map((s) => ({
            id: s.id,
            name: s.user?.name || 'طالب',
            halaqahId: halaqah.id,
            halaqahName: halaqah.name,
            currentProgress: s.currentProgress,
            currentLevel: s.currentLevel,
          }))}
        />
      )}
    </div>
  );
};
