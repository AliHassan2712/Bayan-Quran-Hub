'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { StudentDetail, UpdateStudentPayload } from '../types/student.types';
import { studentService } from '../services/student.service';
import { halaqahService, Halaqah } from '@/features/halaqat';
import { userService, ManagedUser } from '@/features/users';
import { StudentProfileCard } from '../components/StudentProfileCard';
import { EditStudentModal } from '../components/EditStudentModal';
import {
  recitationService,
  LiveRecitationModal,
  RecitationHistoryTable,
  StudentRecitationSummaryCard,
  StudentRecitationSummary,
  RecitationSessionItem,
  CreateRecitationPayload,
} from '@/features/recitations';
import { StudentAttendanceHistoryCard } from '@/features/attendance';
import { StudentActivePlanSection } from '@/features/plans';
import { StudentAlertsBanner } from '@/features/alerts';
import { useAuthSession } from '@/features/auth';
import { UserRole, Button } from '@/shared';
import {
  ChevronRight,
  ArrowRight,
  GraduationCap,
  Calendar,
  Clock,
  MapPin,
  AlertCircle,
  Loader2,
  CheckCircle2,
  BookOpen,
  Plus,
  Sparkles,
} from 'lucide-react';

interface StudentDetailViewProps {
  id: string;
}

export const StudentDetailView: React.FC<StudentDetailViewProps> = ({ id }) => {
  const router = useRouter();
  const { user } = useAuthSession();
  const canManage =
    user?.role === UserRole.ADMIN ||
    user?.role === UserRole.REGISTRAR ||
    user?.role === UserRole.TEACHER;

  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeHalaqat, setActiveHalaqat] = useState<Halaqah[]>([]);
  const [parents, setParents] = useState<ManagedUser[]>([]);

  // Recitations State
  const [recitationSummary, setRecitationSummary] =
    useState<StudentRecitationSummary | null>(null);
  const [recitationSessions, setRecitationSessions] = useState<
    RecitationSessionItem[]
  >([]);
  const [isLoadingRecitations, setIsLoadingRecitations] = useState(false);
  const [isLiveRecitationOpen, setIsLiveRecitationOpen] = useState(false);

  const fetchStudent = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await studentService.getStudentById(id);
      setStudent(data);
    } catch (err: any) {
      setError(
        err.response?.data?.message || err.message || 'فشل في جلب بيانات الطالب'
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  const loadAuxData = useCallback(async () => {
    try {
      const [halaqatRes, parentsRes] = await Promise.all([
        halaqahService
          .getHalaqat({ status: 'ACTIVE', limit: 100 })
          .then((r) => r.items || [])
          .catch(() => []),
        userService
          .getUsers({ role: UserRole.PARENT, limit: 100 })
          .then((r) => r.users || [])
          .catch(() => []),
      ]);
      setActiveHalaqat(halaqatRes);
      setParents(parentsRes);
    } catch (err) {
      console.error('Failed to load auxiliary data for edit modal:', err);
    }
  }, []);

  const loadRecitations = useCallback(async () => {
    if (!id) return;
    setIsLoadingRecitations(true);
    try {
      const [summaryRes, listRes] = await Promise.all([
        recitationService.getStudentRecitationSummary(id).catch(() => null),
        recitationService
          .getRecitations({ studentId: id, limit: 25 })
          .catch(() => ({ sessions: [] })),
      ]);
      setRecitationSummary(summaryRes);
      setRecitationSessions(listRes.sessions || []);
    } catch (err) {
      console.error('Failed to load recitations for student:', err);
    } finally {
      setIsLoadingRecitations(false);
    }
  }, [id]);

  useEffect(() => {
    fetchStudent();
    loadAuxData();
    loadRecitations();
  }, [fetchStudent, loadAuxData, loadRecitations]);

  const handleUpdate = async (studentId: string, payload: UpdateStudentPayload) => {
    try {
      const updated = await studentService.updateStudent(studentId, payload);
      setStudent(updated);
      setIsEditModalOpen(false);
      setSuccessMessage('تم تحديث الملف الأكاديمي للطالب بنجاح');
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err: any) {
      throw err;
    }
  };

  const handleCreateRecitation = async (payload: CreateRecitationPayload) => {
    await recitationService.createRecitation(payload);
    setSuccessMessage('تم رصد وتوثيق جلسة التسميع بنجاح وتحديث تقدم الطالب');
    await Promise.all([fetchStudent(), loadRecitations()]);
    setTimeout(() => setSuccessMessage(null), 3500);
  };

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-bayan-olive animate-spin" />
        <span className="text-xs text-slate-500 font-bold">
          جاري تحميل الملف الأكاديمي للطالب...
        </span>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-4">
        <div className="p-6 bg-red-50 border border-red-200 rounded-3xl text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <h2 className="text-base font-black text-red-900">تعذر العثور على الطالب</h2>
          <p className="text-xs text-red-700">{error || 'السجل المطلوب غير موجود'}</p>
          <div className="pt-2">
            <Link
              href="/dashboard/students"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 transition-colors"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>العودة لقائمة شؤون الطلاب</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Breadcrumbs Navigation & Header Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link
            href="/dashboard/students"
            className="hover:text-bayan-olive transition-colors font-bold flex items-center gap-1"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>شؤون الطلاب</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 rotate-180" />
          <span className="text-slate-900 font-extrabold truncate max-w-xs">
            {student.user?.name || 'الملف الأكاديمي'}
          </span>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setIsLiveRecitationOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-bayan-olive text-white hover:bg-bayan-olive-900 font-bold text-xs transition-colors shadow-2xs cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>بدء جلسة تسميع لهذا الطالب</span>
          </button>
        )}
      </div>

      {/* 2. Success Alert */}
      {successMessage && (
        <div className="bg-emerald-50 text-emerald-800 p-4 rounded-2xl text-xs font-bold flex items-center justify-between border border-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* 2.5 Early Warning Academic Risk Banner */}
      <StudentAlertsBanner studentId={student.id || (student as any)._id || id} />

      {/* 3. Main Profile Dossier Card */}
      <StudentProfileCard
        student={student}
        onEdit={() => setIsEditModalOpen(true)}
        canManage={canManage}
      />

      {/* 4. Recitation Performance Summary Card */}
      <StudentRecitationSummaryCard
        summary={recitationSummary}
        isLoading={isLoadingRecitations}
      />

      {/* 5. Recitations History Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-900 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                سجل التسميع والأداء القرآني
              </h3>
              <p className="text-xs text-slate-500">
                المقاطع المتلوة ومؤشرات الإتقان وأخطاء الحفظ والتجويد المرصودة
              </p>
            </div>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() => setIsLiveRecitationOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white font-extrabold text-xs transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4 ml-0.5" />
              <span>رصد تسميع جديد</span>
            </button>
          )}
        </div>

        <RecitationHistoryTable
          sessions={recitationSessions}
          isLoading={isLoadingRecitations}
          compact
        />
      </div>

      {/* 6. Adaptive Weekly Plan Section */}
      <StudentActivePlanSection
        studentId={student.id || (student as any)._id || id}
        studentInfo={{
          id: student.id || (student as any)._id || id,
          name: student.user?.name || 'الطالب',
          halaqahId: student.halaqah?.id,
          halaqahName: student.halaqah?.name,
          currentLevel: student.currentLevel,
        }}
        canManage={canManage}
      />

      {/* 7. Student Attendance History Section */}
      <StudentAttendanceHistoryCard studentId={student.id || (student as any)._id || id} />

      {/* 8. Edit Student Modal */}
      {isEditModalOpen && (
        <EditStudentModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          student={student}
          activeHalaqat={activeHalaqat}
          parents={parents}
          onSuccess={handleUpdate}
        />
      )}

      {/* 7. Live Recitation Modal */}
      {isLiveRecitationOpen && student && (() => {
        const studentHalaqah = student.halaqah || (student as any).currentHalaqah;
        const halaqahId = studentHalaqah?.id || studentHalaqah?._id?.toString() || studentHalaqah?._id;
        const halaqahName = studentHalaqah?.name;
        const studentOption = {
          id: student.id || (student as any)._id,
          name: student.user?.name || (student as any).name || 'الطالب',
          halaqahId: halaqahId,
          halaqahName: halaqahName,
          currentLevel: student.currentLevel,
          currentProgress: student.currentProgress,
        };

        return (
          <LiveRecitationModal
            isOpen={isLiveRecitationOpen}
            onClose={() => setIsLiveRecitationOpen(false)}
            onSuccess={handleCreateRecitation}
            preselectedStudent={studentOption}
            preselectedHalaqahId={halaqahId}
            halaqatList={activeHalaqat.map((h) => ({ id: h.id || (h as any)._id, name: h.name }))}
            studentsList={[studentOption]}
          />
        );
      })()}
    </div>
  );
};
