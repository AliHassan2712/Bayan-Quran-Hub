'use client';

import React from 'react';
import Link from 'next/link';
import {
  StudentItem,
  STUDENT_QURAN_LEVEL_LABELS,
  STUDENT_QURAN_LEVEL_BADGES,
  ENROLLMENT_STATUS_LABELS,
  ENROLLMENT_STATUS_BADGES,
  EnrollmentStatus,
} from '../types/student.types';
import { formatStudentQuranLevel, formatMemorizedCount, getJuzDisplayName } from '@/shared';
import {
  BookOpen,
  User,
  GraduationCap,
  Phone,
  MapPin,
  Pencil,
  Trash2,
  ChevronLeft,
  CheckCircle2,
  AlertCircle,
  Award,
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
  const levelBadge = STUDENT_QURAN_LEVEL_BADGES[student.currentLevel] || {
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-300',
  };

  const statusBadge = ENROLLMENT_STATUS_BADGES[student.enrollmentStatus] || {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
  };

  const memorizationPercent = Math.min(
    100,
    Math.round(((student.memorizedJuzCount || 0) / 30) * 100)
  );

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group space-y-4">
      {/* 1. Top Badges & Status */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold border ${levelBadge.bg} ${levelBadge.text} ${levelBadge.border}`}
          >
            {formatStudentQuranLevel(student.currentLevel)}
          </span>

          <span
            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
          >
            {student.enrollmentStatus === EnrollmentStatus.ACTIVE ? (
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            ) : (
              <AlertCircle className="w-3 h-3 text-amber-600" />
            )}
            <span>{ENROLLMENT_STATUS_LABELS[student.enrollmentStatus]}</span>
          </span>
        </div>

        {/* 2. Student Identity Header */}
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-bayan-olive-50 border border-bayan-olive-200/60 flex items-center justify-center shrink-0 text-bayan-olive font-black text-sm shadow-2xs">
            {student.user?.name
              ? student.user.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
              : 'ط'}
          </div>

          <div className="min-w-0 flex-1">
            <Link
              href={`/dashboard/students/${student.id}`}
              className="text-base font-black text-slate-900 group-hover:text-bayan-olive-900 transition-colors line-clamp-1 block tracking-tight"
            >
              {student.user?.name || 'طالب غير محدد'}
            </Link>
            <div className="flex items-center gap-1.5 mt-0.5">
              {(student.user?.studentPin || student.studentPin) && (
                <span className="inline-flex items-center gap-1 font-mono font-black text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-1.5 py-0.5 rounded-md">
                  <span>PIN:</span>
                  <span>{student.user?.studentPin || student.studentPin}</span>
                </span>
              )}
              {student.emergencyPhone && (
                <span className="text-[11px] text-slate-400 dir-ltr">
                  {student.emergencyPhone}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Academic & Halaqah Information */}
      <div className="space-y-3 pt-2 border-t border-slate-100 text-xs">
        {/* Halaqah & Teacher */}
        <div className="flex items-center gap-2 text-slate-700 bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
          <GraduationCap className="w-4 h-4 text-bayan-olive shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-slate-800 line-clamp-1">
              {student.halaqah?.name || 'لم يتم تعيين حلقة'}
            </p>
            {student.halaqah?.teacher && (
              <p className="text-[11px] text-slate-500 line-clamp-1">
                المحفّظ: {student.halaqah.teacher.name}
              </p>
            )}
          </div>
        </div>

        {/* Memorization Progress Bar */}
        <div className="space-y-1.5 bg-bayan-gold/5 p-2.5 rounded-xl border border-bayan-gold/20">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-bayan-gold-darker flex items-center gap-1">
              <Award className="w-3.5 h-3.5" />
              إنجاز الحفظ: {formatMemorizedCount(student.memorizedJuzCount || 0, student.currentLevel)}
            </span>
            <span className="font-extrabold text-slate-700">{memorizationPercent}%</span>
          </div>

          <div className="w-full bg-slate-200/80 rounded-full h-2 overflow-hidden">
            <div
              className="bg-linear-to-l from-bayan-gold to-bayan-olive h-2 rounded-full transition-all duration-500"
              style={{ width: `${memorizationPercent}%` }}
            />
          </div>

          {student.currentProgress && (
            <p className="text-[11px] text-slate-600 line-clamp-1 pt-0.5">
              الموضع الحالي: {student.currentProgress.surah}
              {student.currentProgress.ayah ? ` (آية ${student.currentProgress.ayah})` : ''}
              {student.currentProgress.juz ? ` • ${getJuzDisplayName(student.currentProgress.juz)}` : ''}
            </p>
          )}
        </div>

        {/* Parent & Emergency Details */}
        <div className="space-y-1 text-slate-500 text-[11px]">
          {student.parent && (
            <div className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-700 font-medium">ولي الأمر:</span>
              <span className="truncate">{student.parent.name}</span>
            </div>
          )}

          {(student.emergencyPhone || student.user?.phone) && (
            <div className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-700 font-medium">هاتف التواصل:</span>
              <span className="dir-ltr text-right truncate">
                {student.emergencyPhone || student.user?.phone}
              </span>
            </div>
          )}

          {student.address && (
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{student.address}</span>
            </div>
          )}
        </div>
      </div>

      {/* 4. Footer Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <Link
          href={`/dashboard/students/${student.id}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-bayan-olive hover:text-bayan-olive-900 transition-colors"
        >
          <span>الملف الأكاديمي</span>
          <ChevronLeft className="w-3.5 h-3.5" />
        </Link>

        {canManage && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(student)}
                aria-label="تعديل بيانات الطالب الأكاديمية"
                className="p-1.5 text-slate-400 hover:text-bayan-olive hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                title="تعديل البيانات ونقل الحلقة"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(student)}
                aria-label="حذف سجل الطالب"
                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                title="حذف الطالب"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
