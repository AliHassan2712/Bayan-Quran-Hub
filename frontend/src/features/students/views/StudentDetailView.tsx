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

  useEffect(() => {
    fetchStudent();
    loadAuxData();
  }, [fetchStudent, loadAuxData]);

  const handleUpdate = async (studentId: string, payload: UpdateStudentPayload) => {
    try {
      const updated = await studentService.updateStudent(studentId, payload);
      setStudent(updated);
      setIsEditModalOpen(false);
      setSuccessMessage('تم تحديث الملف الأكاديمي للطالب بنجاح');
    } catch (err: any) {
      throw err;
    }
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
      {/* 1. Breadcrumbs Navigation */}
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

      {/* 2. Success Alert */}
      {successMessage && (
        <div className="bg-emerald-50 text-emerald-800 p-4 rounded-2xl text-xs font-bold flex items-center justify-between border border-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. Main Profile Dossier Card */}
      <StudentProfileCard
        student={student}
        onEdit={() => setIsEditModalOpen(true)}
        canManage={canManage}
      />

      {/* 4. Edit Modal */}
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
    </div>
  );
};
