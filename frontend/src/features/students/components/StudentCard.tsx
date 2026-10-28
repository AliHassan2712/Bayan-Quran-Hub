'use client';

import React from 'react';
import Link from 'next/link';
import {
  StudentItem,
  STUDENT_QURAN_LEVEL_LABELS,
  EnrollmentStatus,
  StudentQuranLevel,
} from '../types/student.types';
import { formatMemorizedCount, getJuzDisplayName } from '@/shared';
import {
  User,
  GraduationCap,
  Phone,
  Pencil,
  Trash2,
  ChevronLeft,
  CheckCircle2,
  AlertCircle,
  Award,
  KeyRound,
} from 'lucide-react';

interface StudentCardProps {
  student: StudentItem;
  onEdit?: (student: StudentItem) => void;
  onDelete?: (student: StudentItem) => void;
  canManage?: boolean;
}

export const StudentCard: React.FC<StudentCardProps> = ({
  student,
  onEdit,
  onDelete,
  canManage = false,
}) => {
  const isKhatim =
    student.currentLevel === StudentQuranLevel.KHATMAH ||
    student.currentLevel === StudentQuranLevel.IJAZAH_SEEKER ||
    (student.memorizedJuzCount || 0) >= 30;

  const memorizationPercent = Math.min(
    100,
    Math.round(((student.memorizedJuzCount || 0) / 30) * 100)
  );

  const studentInitials = student.user?.name
    ? student.user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
    : 'ط';

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-xs hover:shadow-md hover:border-slate-300/80 transition-all duration-200 flex flex-col justify-between group space-y-3.5">
      {/* 1. Header: Avatar + Student Name + Level & Status */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Calm Tactile Avatar */}
            <div className="w-11 h-11 rounded-xl bg-bayan-olive/8 text-bayan-olive border border-bayan-olive/15 flex items-center justify-center shrink-0 font-bold text-sm select-none">
              {studentInitials}
            </div>

            <div className="min-w-0">
              <Link
                href={`/dashboard/students/${student.id}`}
                className="text-base font-bold text-slate-900 group-hover:text-bayan-olive transition-colors line-clamp-1 block tracking-tight"
              >
                {student.user?.name || 'طالب غير محدد'}
              </Link>

              <p className="text-xs text-slate-500 font-medium line-clamp-1 mt-0.5">
                {STUDENT_QURAN_LEVEL_LABELS[student.currentLevel as StudentQuranLevel] || student.currentLevel}
              </p>
            </div>
          </div>

          {/* Restrained Status Pill */}
          <div className="shrink-0">
            {student.enrollmentStatus === EnrollmentStatus.ACTIVE ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>منتظم</span>
              </span>
            ) : student.enrollmentStatus === EnrollmentStatus.GRADUATED ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/60">
                <Award className="w-3 h-3 text-bayan-gold-600" />
                <span>خريج</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                <AlertCircle className="w-3 h-3 text-slate-400" />
                <span>معلق</span>
              </span>
            )}
          </div>
        </div>

        {/* PIN Token (if present) */}
        {(student.user?.studentPin || student.studentPin) && (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-slate-600 bg-slate-50 border border-slate-200/70 px-2 py-0.5 rounded-md">
              <KeyRound className="w-3 h-3 text-slate-400" />
              <span>PIN:</span>
              <span className="font-bold text-slate-800">{student.user?.studentPin || student.studentPin}</span>
            </span>
          </div>
        )}
      </div>

      {/* 2. Halaqah & Teacher Row */}
      <div className="flex items-center gap-2.5 text-xs text-slate-700 pt-3 border-t border-slate-100">
        <div className="w-7 h-7 rounded-lg bg-bayan-olive/8 text-bayan-olive flex items-center justify-center shrink-0">
          <GraduationCap className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-slate-800 truncate">
              {student.halaqah?.name || 'لم يتم تعيين حلقة'}
            </span>
            {student.halaqah?.teacher && (
              <span className="text-slate-400 text-xs truncate before:content-['•'] before:mx-1 before:text-slate-300">
                المحفّظ: {student.halaqah.teacher.name}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Memorization Progress (Serene Hairline) */}
      <div className="space-y-2 pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-bayan-gold-600" />
            <span>{formatMemorizedCount(student.memorizedJuzCount || 0, student.currentLevel)}</span>
          </span>
          <span className="font-bold text-slate-800 font-sans">{memorizationPercent}%</span>
        </div>

        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isKhatim ? 'bg-bayan-gold' : 'bg-bayan-olive'
            }`}
            style={{ width: `${memorizationPercent}%` }}
          />
        </div>

        {student.currentProgress && (
          <p className="text-xs text-slate-500 truncate pt-0.5">
            الموضع الحالي: <span className="text-slate-700 font-medium">{student.currentProgress.surah}</span>
            {student.currentProgress.ayah ? ` (آية ${student.currentProgress.ayah})` : ''}
            {student.currentProgress.juz ? ` • ${getJuzDisplayName(student.currentProgress.juz)}` : ''}
          </p>
        )}
      </div>

      {/* 4. Guardian & Contact (Unobtrusive) */}
      {(student.parent || student.emergencyPhone || student.user?.phone) && (
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 pt-2.5 border-t border-slate-100">
          {student.parent ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{student.parent.name}</span>
            </div>
          ) : <div />}
          {(student.emergencyPhone || student.user?.phone) && (
            <div className="flex items-center gap-1.5 shrink-0 text-slate-500 font-mono text-[11px] dir-ltr">
              <Phone className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{student.emergencyPhone || student.user?.phone}</span>
            </div>
          )}
        </div>
      )}

      {/* 5. Footer: Academic Profile Link + Management Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-auto">
        <Link
          href={`/dashboard/students/${student.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-bayan-olive hover:text-bayan-olive-900 transition-colors py-1 px-1.5 -mx-1.5 rounded-lg hover:bg-bayan-olive/5"
        >
          <span>الملف الأكاديمي</span>
          <ChevronLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
        </Link>

        {canManage && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(student)}
                aria-label="تعديل بيانات الطالب"
                className="p-1.5 text-slate-400 hover:text-bayan-olive hover:bg-slate-100 rounded-lg transition-colors cursor-pointer active:scale-95"
                title="تعديل البيانات ونقل الحلقة"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(student)}
                aria-label="حذف سجل الطالب"
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer active:scale-95"
                title="حذف الطالب"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
