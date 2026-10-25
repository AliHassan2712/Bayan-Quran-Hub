'use client';

import React from 'react';
import Link from 'next/link';
import {
  StudentDetail,
  STUDENT_QURAN_LEVEL_LABELS,
  STUDENT_QURAN_LEVEL_BADGES,
  ENROLLMENT_STATUS_LABELS,
  ENROLLMENT_STATUS_BADGES,
  STUDENT_GENDER_LABELS,
  EnrollmentStatus,
} from '../types/student.types';
import { formatStudentQuranLevel, formatMemorizedCount, getJuzDisplayName } from '@/shared';
import {
  BookOpen,
  GraduationCap,
  Award,
  Users,
  Phone,
  MapPin,
  Calendar,
  Clock,
  History,
  CheckCircle2,
  AlertCircle,
  FileText,
  ChevronLeft,
} from 'lucide-react';

interface StudentProfileCardProps {
  student: StudentDetail;
  onEdit?: () => void;
  canManage?: boolean;
}

export const StudentProfileCard: React.FC<StudentProfileCardProps> = ({
  student,
  onEdit,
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
    <div className="space-y-6">
      {/* 1. Profile Header Banner */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-bayan-olive-50 border border-bayan-olive-200 flex items-center justify-center shrink-0 text-bayan-olive font-black text-xl shadow-xs">
              {student.user?.name
                ? student.user.name
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                : 'ط'}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {student.user?.name || 'سجل الطالب الأكاديمي'}
                </h1>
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

              <p className="text-xs text-slate-500 mt-1 dir-ltr text-right">
                {student.user?.email}
              </p>
            </div>
          </div>

          {canManage && onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-2 px-4 py-2 bg-bayan-olive text-white rounded-xl text-xs font-bold hover:bg-bayan-olive-900 transition-colors shadow-2xs cursor-pointer"
            >
              <span>تعديل الملف / نقل الحلقة</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Key Academic Indicators (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Memorization Progress */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-bayan-gold" />
              المحفوظ من القرآن
            </span>
            <span className="text-bayan-gold-darker font-black">{memorizationPercent}%</span>
          </div>
          <div className="text-lg font-black text-slate-900">
            {formatMemorizedCount(student.memorizedJuzCount || 0, student.currentLevel)}
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-linear-to-l from-bayan-gold to-bayan-olive h-2 rounded-full transition-all duration-500"
              style={{ width: `${memorizationPercent}%` }}
            />
          </div>
        </div>

        {/* Current Recitation Position */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-bold">
            <BookOpen className="w-4 h-4 text-bayan-olive" />
            <span>موضع التسميع الحالي</span>
          </div>
          <div className="text-base font-black text-slate-900 pt-1 line-clamp-1">
            {student.currentProgress?.surah || 'سورة الفاتحة'}
          </div>
          <p className="text-xs text-slate-500">
            الآية: {student.currentProgress?.ayah || 1} —{' '}
            {getJuzDisplayName(student.currentProgress?.juz || 1)}
          </p>
        </div>

        {/* Current Halaqah */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-bold">
            <GraduationCap className="w-4 h-4 text-bayan-olive" />
            <span>الحلقة القرآنية الحالية</span>
          </div>
          {student.halaqah ? (
            <div>
              <Link
                href={`/dashboard/halaqat/${student.halaqah.id}`}
                className="text-base font-black text-bayan-olive hover:underline block line-clamp-1 pt-1"
              >
                {student.halaqah.name}
              </Link>
              <p className="text-xs text-slate-500">
                المحفّظ: {student.halaqah.teacher?.name || 'غير محدد'}
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-400 pt-2">غير ملحق بحلقة حالياً</p>
          )}
        </div>

        {/* Enrollment Date */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-bold">
            <Calendar className="w-4 h-4 text-bayan-olive" />
            <span>تاريخ الانتساب</span>
          </div>
          <div className="text-base font-black text-slate-900 pt-1">
            {new Date(student.enrollmentDate).toLocaleDateString('ar-EG', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </div>
          <p className="text-xs text-slate-500">
            الجنس: {STUDENT_GENDER_LABELS[student.gender] || student.gender}
          </p>
        </div>
      </div>

      {/* 3. Detailed Academic and Guardian Dossier */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contact & Guardian Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Users className="w-4 h-4 text-bayan-olive" />
            <span>بيانات ولي الأمر والتواصل</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
              <span className="text-slate-500 font-bold">ولي الأمر المسجل:</span>
              <span className="font-extrabold text-slate-800">
                {student.parent?.name || 'لم يتم ربط ولي أمر'}
              </span>
            </div>

            {student.parent?.email && (
              <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                <span className="text-slate-500 font-bold">بريد ولي الأمر:</span>
                <span className="dir-ltr text-right text-slate-700">
                  {student.parent.email}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
              <span className="text-slate-500 font-bold">هاتف الطالب:</span>
              <span className="dir-ltr text-right text-slate-700">
                {student.user?.phone || '—'}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
              <span className="text-slate-500 font-bold">هاتف الطوارئ / التواصل:</span>
              <span className="dir-ltr text-right text-slate-700">
                {student.emergencyPhone || student.parent?.phone || '—'}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-500 font-bold">العنوان السكني:</span>
              <span className="text-slate-700 font-medium">
                {student.address || 'غير محدد'}
              </span>
            </div>
          </div>
        </div>

        {/* Guidance Notes & Pedagogical Record */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileText className="w-4 h-4 text-bayan-olive" />
            <span>الملاحظات التربوية والتوجيهية</span>
          </h3>

          <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/70 min-h-[120px]">
            {student.notes ? (
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                {student.notes}
              </p>
            ) : (
              <p className="text-xs text-slate-400 italic">
                لا توجد ملاحظات تربوية أو تعليمية مسجلة حتى الآن.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 4. Previous Halaqat History (Transfer Log) */}
      {student.previousHalaqat && student.previousHalaqat.length > 0 && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <History className="w-4 h-4 text-bayan-olive" />
            <span>سجل الحلقات السابقة وتاريخ الانتقال</span>
          </h3>

          <div className="space-y-3">
            {student.previousHalaqat.map((prev, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100 text-xs"
              >
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-800">
                    {typeof prev.halaqah === 'object' && prev.halaqah
                      ? prev.halaqah.name
                      : 'حلقة سابقة'}
                  </span>
                  <p className="text-[11px] text-slate-500">
                    سبب النقل: {prev.reason || 'نقل إداري'}
                  </p>
                </div>

                <div className="text-[11px] text-slate-500 text-left">
                  <span>
                    من{' '}
                    {new Date(prev.joinedAt).toLocaleDateString('ar-EG', {
                      year: 'numeric',
                      month: 'short',
                    })}
                  </span>
                  <span className="mx-1">إلى</span>
                  <span>
                    {new Date(prev.leftAt).toLocaleDateString('ar-EG', {
                      year: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
