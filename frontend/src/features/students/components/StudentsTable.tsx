'use client';

import React from 'react';
import Link from 'next/link';
import {
  StudentItem,
  STUDENT_QURAN_LEVEL_LABELS,
  EnrollmentStatus,
  StudentQuranLevel,
} from '../types/student.types';
import {
  AlertCircle,
  Eye,
  Pencil,
  Trash2,
  Award,
  ShieldCheck,
  KeyRound,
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
    <div className="overflow-x-auto rounded-2xl border border-slate-200/70 shadow-xs bg-white">
      <table className="w-full text-right text-xs sm:text-sm">
        <thead>
          <tr className="bg-slate-50/70 text-slate-500 border-b border-slate-200/80 text-xs font-semibold">
            <th className="py-3.5 px-4 font-semibold">الطالب</th>
            <th className="py-3.5 px-4 font-semibold">الحلقة القرآنية</th>
            <th className="py-3.5 px-4 font-semibold">المستوى القرآني</th>
            <th className="py-3.5 px-4 font-semibold">إنجاز الحفظ والموضع</th>
            <th className="py-3.5 px-4 font-semibold">ولي الأمر والتواصل</th>
            <th className="py-3.5 px-4 font-semibold">الحالة</th>
            <th className="py-3.5 px-4 font-semibold text-center">الإجراءات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {students.map((student) => {
            const isKhatim =
              student.currentLevel === StudentQuranLevel.KHATMAH ||
              student.currentLevel === StudentQuranLevel.IJAZAH_SEEKER ||
              (student.memorizedJuzCount || 0) >= 30;

            const memorizationPercent = Math.min(
              100,
              Math.round(((student.memorizedJuzCount || 0) / 30) * 100)
            );

            return (
              <tr
                key={student.id}
                className="hover:bg-slate-50/70 transition-colors group"
              >
                {/* 1. Student Identity */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-bayan-olive/8 border border-bayan-olive/15 flex items-center justify-center shrink-0 text-bayan-olive font-bold text-xs select-none">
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
                        className="font-bold text-slate-900 group-hover:text-bayan-olive transition-colors block line-clamp-1"
                      >
                        {student.user?.name || 'غير معروف'}
                      </Link>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {(student.user?.studentPin || student.studentPin) && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] bg-slate-50 text-slate-600 border border-slate-200/80 px-1.5 py-0.5 rounded-md">
                            <KeyRound className="w-2.5 h-2.5 text-slate-400" />
                            <span>PIN:</span>
                            <span className="font-bold text-slate-800">{student.user?.studentPin || student.studentPin}</span>
                          </span>
                        )}
                        {student.emergencyPhone && (
                          <span className="text-xs text-slate-400 dir-ltr font-mono">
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
                          <span className="text-xs text-slate-400 block">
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
                  <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-medium bg-slate-100/80 text-slate-700 border border-slate-200/60">
                    {STUDENT_QURAN_LEVEL_LABELS[student.currentLevel as StudentQuranLevel] ||
                      student.currentLevel}
                  </span>
                </td>

                {/* 4. Memorization Progress */}
                <td className="py-3.5 px-4">
                  <div className="w-36 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">
                        {student.memorizedJuzCount || 0} / 30 جزءاً
                      </span>
                      <span className="font-bold text-slate-800 font-sans">
                        {memorizationPercent}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          isKhatim ? 'bg-bayan-gold' : 'bg-bayan-olive'
                        }`}
                        style={{ width: `${memorizationPercent}%` }}
                      />
                    </div>
                    {student.currentProgress && (
                      <span className="text-xs text-slate-400 block truncate">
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
                      <span className="text-slate-400 text-xs block">
                        غير محدد
                      </span>
                    )}
                    <span className="text-xs text-slate-500 block dir-ltr text-right font-mono">
                      {student.emergencyPhone || student.user?.phone || '—'}
                    </span>
                  </div>
                </td>

                {/* 6. Status Badge */}
                <td className="py-3.5 px-4">
                  {student.enrollmentStatus === EnrollmentStatus.ACTIVE ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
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
                </td>

                {/* 7. Actions */}
                <td className="py-3.5 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Link
                      href={`/dashboard/students/${student.id}`}
                      className="p-1.5 text-slate-400 hover:text-bayan-olive hover:bg-slate-100 rounded-lg transition-colors active:scale-95"
                      title="عرض الملف الأكاديمي"
                      aria-label="عرض الملف الأكاديمي"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>

                    {onPrintCertificate && (
                      <button
                        type="button"
                        onClick={() => onPrintCertificate(student)}
                        className="p-1.5 text-bayan-gold-600 hover:text-bayan-gold-700 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer active:scale-95"
                        title="طباعة شهادة إتمام جزء قرآني"
                      >
                        <Award className="w-4 h-4" />
                      </button>
                    )}

                    {onPrintIdCard && (
                      <button
                        type="button"
                        onClick={() => onPrintIdCard(student)}
                        className="p-1.5 text-slate-400 hover:text-bayan-olive hover:bg-slate-100 rounded-lg transition-colors cursor-pointer active:scale-95"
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
                            className="p-1.5 text-slate-400 hover:text-bayan-olive hover:bg-slate-100 rounded-lg transition-colors cursor-pointer active:scale-95"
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
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer active:scale-95"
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
