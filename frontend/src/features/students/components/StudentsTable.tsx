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
import {
  CheckCircle2,
  AlertCircle,
  Eye,
  Pencil,
  Trash2,
  GraduationCap,
  Award,
  ShieldCheck,
} from 'lucide-react';

interface StudentsTableProps {
  students: StudentItem[];
  isLoading: boolean;
  onEdit?: (student: StudentItem) => void;
  onDelete?: (student: StudentItem) => void;
  onPrintCertificate?: (student: StudentItem) => void;
  onPrintIdCard?: (student: StudentItem) => void;
  canManage?: boolean;
}

export const StudentsTable: React.FC<StudentsTableProps> = ({
  students,
  isLoading,
  onEdit,
  onDelete,
  onPrintCertificate,
  onPrintIdCard,
  canManage = false,
}) => {
  if (students.length === 0) {
    return (
      <div className="py-16 text-center text-slate-400 text-xs">
        لا يوجد طلاب مسجلون للعرض في الجدول
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200/90 shadow-2xs bg-white">
      <table className="w-full text-right text-xs sm:text-sm">
        <thead>
          <tr className="bg-slate-50/80 text-slate-600 border-b border-slate-200 text-xs font-bold">
            <th className="py-4 px-4 font-bold">الطالب</th>
            <th className="py-4 px-4 font-bold">الحلقة القرآنية</th>
            <th className="py-4 px-4 font-bold">المستوى القرآني</th>
            <th className="py-4 px-4 font-bold">إنجاز الحفظ والموضع</th>
            <th className="py-4 px-4 font-bold">ولي الأمر والتواصل</th>
            <th className="py-4 px-4 font-bold">الحالة</th>
            <th className="py-4 px-4 font-bold text-center">الإجراءات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {students.map((student) => {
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
              <tr
                key={student.id}
                className="hover:bg-slate-50/60 transition-colors group"
              >
                {/* 1. Student Identity */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 border border-bayan-olive-200/50 flex items-center justify-center shrink-0 text-bayan-olive font-black text-xs">
                      {student.user?.name
                        ? student.user.name
                            .split(' ')
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join('')
                        : 'ط'}
                    </div>
                    <div>
                      <Link
                        href={`/dashboard/students/${student.id}`}
                        className="font-bold text-slate-900 group-hover:text-bayan-olive-900 transition-colors block line-clamp-1"
                      >
                        {student.user?.name || 'غير معروف'}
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
                </td>

                {/* 2. Halaqah & Teacher */}
                <td className="py-3.5 px-4">
                  <div className="space-y-0.5">
                    {student.halaqah ? (
                      <>
                        <Link
                          href={`/dashboard/halaqat/${student.halaqah.id}`}
                          className="font-medium text-slate-800 hover:text-bayan-olive line-clamp-1"
                        >
                          {student.halaqah.name}
                        </Link>
                        {student.halaqah.teacher && (
                          <span className="text-[11px] text-slate-500 block">
                            المحفّظ: {student.halaqah.teacher.name}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-slate-400 text-xs">غير ملحق بحلقة</span>
                    )}
                  </div>
                </td>

                {/* 3. Level Badge */}
                <td className="py-3.5 px-4">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border ${levelBadge.bg} ${levelBadge.text} ${levelBadge.border}`}
                  >
                    {STUDENT_QURAN_LEVEL_LABELS[student.currentLevel] ||
                      student.currentLevel}
                  </span>
                </td>

                {/* 4. Memorization Progress */}
                <td className="py-3.5 px-4">
                  <div className="w-36 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-700">
                        {student.memorizedJuzCount || 0} / 30 جزءاً
                      </span>
                      <span className="text-bayan-gold-darker font-bold">
                        {memorizationPercent}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-linear-to-l from-bayan-gold to-bayan-olive h-1.5 rounded-full"
                        style={{ width: `${memorizationPercent}%` }}
                      />
                    </div>
                    {student.currentProgress && (
                      <span className="text-[10px] text-slate-500 block truncate">
                        {student.currentProgress.surah}
                        {student.currentProgress.ayah
                          ? ` (${student.currentProgress.ayah})`
                          : ''}
                      </span>
                    )}
                  </div>
                </td>

                {/* 5. Parent & Contact */}
                <td className="py-3.5 px-4">
                  <div className="space-y-0.5 text-xs">
                    {student.parent ? (
                      <span className="font-medium text-slate-800 block">
                        {student.parent.name}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[11px] block">
                        غير محدد
                      </span>
                    )}
                    <span className="text-[11px] text-slate-500 block dir-ltr text-right">
                      {student.emergencyPhone || student.user?.phone || '—'}
                    </span>
                  </div>
                </td>

                {/* 6. Status Badge */}
                <td className="py-3.5 px-4">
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
                </td>

                {/* 7. Actions */}
                <td className="py-3.5 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Link
                      href={`/dashboard/students/${student.id}`}
                      className="p-1.5 text-slate-500 hover:text-bayan-olive hover:bg-slate-100 rounded-lg transition-colors"
                      title="عرض الملف الأكاديمي"
                      aria-label="عرض الملف الأكاديمي"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>

                    {onPrintCertificate && (
                      <button
                        type="button"
                        onClick={() => onPrintCertificate(student)}
                        className="p-1.5 text-bayan-gold-600 hover:text-bayan-gold-700 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                        title="طباعة شهادة إتمام جزء قرآني"
                      >
                        <Award className="w-4 h-4" />
                      </button>
                    )}

                    {onPrintIdCard && (
                      <button
                        type="button"
                        onClick={() => onPrintIdCard(student)}
                        className="p-1.5 text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                        title="طباعة بطاقة الهوية القرآنية للطالب"
                      >
                        <ShieldCheck className="w-4 h-4" />
                      </button>
                    )}

                    {canManage && (
                      <>
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(student)}
                            className="p-1.5 text-slate-500 hover:text-bayan-olive hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="تعديل البيانات ونقل الحلقة"
                            aria-label="تعديل بيانات الطالب الأكاديمية"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}

                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(student)}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="حذف الطالب"
                            aria-label="حذف سجل الطالب"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
