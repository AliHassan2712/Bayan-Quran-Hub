'use client';

import React from 'react';
import Link from 'next/link';
import {
  RecitationSessionItem,
  RECITATION_TYPE_LABELS,
  RECITATION_TYPE_BADGES,
  RECITATION_RATING_LABELS,
  RECITATION_RATING_BADGES,
} from '../types/recitation.types';
import { formatStudentQuranLevel } from '@/shared';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Award,
  Trash2,
  User,
  Clock,
  Sparkles,
} from 'lucide-react';

interface RecitationHistoryTableProps {
  sessions: RecitationSessionItem[];
  isLoading?: boolean;
  onDelete?: (session: RecitationSessionItem) => void;
  compact?: boolean;
}

export const RecitationHistoryTable: React.FC<RecitationHistoryTableProps> = ({
  sessions,
  isLoading = false,
  onDelete,
  compact = false,
}) => {
  if (isLoading) {
    return (
      <div className="py-16 text-center text-xs text-slate-400 font-bold flex items-center justify-center gap-2">
        <span className="w-5 h-5 border-2 border-bayan-olive border-t-transparent rounded-full animate-spin" />
        <span>جاري تحميل سجل التسميع...</span>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="py-14 text-center rounded-3xl bg-slate-50 border border-slate-200/70 space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-bayan-olive-50 text-bayan-olive-900 flex items-center justify-center mx-auto border border-bayan-olive-100">
          <BookOpen className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-slate-800">
            لا توجد جلسات تسميع مسجلة حتى الآن
          </h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            يمكن للمحفّظ رصد جلسة جديدة بالنقر على زر التسميع المباشر أعلاه.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-right text-xs">
        <thead>
          <tr className="text-slate-400 border-b border-slate-100 font-bold">
            <th className="pb-3 pr-2">تاريخ الجلسة</th>
            {!compact && <th className="pb-3 px-3">الطالب</th>}
            {!compact && <th className="pb-3 px-3">الحلقة</th>}
            <th className="pb-3 px-3">نوع الجلسة</th>
            <th className="pb-3 px-3">المقطع المتلو</th>
            <th className="pb-3 px-3 text-center">أخطاء الحفظ والتجويد</th>
            <th className="pb-3 px-3 text-center">الدرجة والتقييم</th>
            <th className="pb-3 px-3">توجيهات الشيخ</th>
            {onDelete && <th className="pb-3 pl-2 text-left">إجراءات</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {sessions.map((s) => {
            const typeBadge = RECITATION_TYPE_BADGES[s.sessionType] || {
              bg: 'bg-slate-100',
              text: 'text-slate-700',
              border: 'border-slate-200',
            };
            const ratingBadge = RECITATION_RATING_BADGES[s.rating] || {
              bg: 'bg-slate-100',
              text: 'text-slate-700',
              border: 'border-slate-200',
              dot: 'bg-slate-400',
            };

            const dateStr = new Date(s.sessionDate).toLocaleDateString('ar-EG', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                {/* التاريخ */}
                <td className="py-3.5 pr-2 whitespace-nowrap">
                  <div className="font-bold text-slate-800">{dateStr}</div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    {new Date(s.sessionDate).toLocaleTimeString('ar-EG', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </td>

                {/* الطالب */}
                {!compact && (
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    {s.student ? (
                      <>
                        <Link
                          href={`/dashboard/students/${s.student.id}`}
                          className="font-bold text-slate-900 hover:text-bayan-olive transition-colors flex items-center gap-1.5"
                        >
                          <User className="w-3.5 h-3.5 text-bayan-olive" />
                          <span>{s.student.name}</span>
                        </Link>
                        {s.student.level && (
                          <span className="text-[10px] text-slate-500 font-bold block mt-0.5">
                            {formatStudentQuranLevel(s.student.level)}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-slate-400">غير محدد</span>
                    )}
                  </td>
                )}
                

                {/* الحلقة */}
                {!compact && (
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <span className="font-medium text-slate-600">
                      {s.halaqah ? s.halaqah.name : 'غير محدد'}
                    </span>
                  </td>
                )}

                {/* نوع الجلسة */}
                <td className="py-3.5 px-3 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-bold border ${typeBadge.bg} ${typeBadge.text} ${typeBadge.border}`}
                  >
                    {RECITATION_TYPE_LABELS[s.sessionType] || s.sessionType}
                  </span>
                </td>

                {/* النطاق في القرآن الكريم وربط الخطة */}
                <td className="py-3.5 px-3">
                  <div className="font-extrabold text-slate-900 text-xs">
                    {s.fromSurah === s.toSurah ? (
                      <span>
                        سورة {s.fromSurah}: آية {s.fromAyah} إلى {s.toAyah}
                      </span>
                    ) : (
                      <span>
                        {s.fromSurah} ({s.fromAyah}) ← {s.toSurah} ({s.toAyah})
                      </span>
                    )}
                  </div>
                  {s.weeklyPlan && (
                    <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mt-1">
                      <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                      <span>مرتبط بالخطة الأسبوعية</span>
                    </div>
                  )}
                </td>

                {/* عدد الأخطاء */}
                <td className="py-3.5 px-3 text-center whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5 font-mono text-xs">
                    <span
                      title="أخطاء الحفظ"
                      className={`px-1.5 py-0.5 rounded font-bold ${
                        s.memorizationMistakes > 0
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {s.memorizationMistakes} حفظ
                    </span>
                    <span
                      title="أخطاء التجويد"
                      className={`px-1.5 py-0.5 rounded font-bold ${
                        s.tajweedMistakes > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {s.tajweedMistakes} تجويد
                    </span>
                  </div>
                </td>

                {/* الدرجة والتقييم */}
                <td className="py-3.5 px-3 text-center whitespace-nowrap">
                  <div className="inline-flex flex-col items-center gap-1">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${ratingBadge.bg} ${ratingBadge.text} ${ratingBadge.border}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${ratingBadge.dot}`} />
                      <span>{s.score}%</span>
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {RECITATION_RATING_LABELS[s.rating]}
                    </span>
                  </div>
                </td>

                {/* ملاحظات المعلم */}
                <td className="py-3.5 px-3 max-w-[200px]">
                  {s.notes ? (
                    <p className="text-[11px] text-slate-600 truncate" title={s.notes}>
                      {s.notes}
                    </p>
                  ) : (
                    <span className="text-slate-300 text-[11px]">—</span>
                  )}
                </td>

                {/* الإجراءات */}
                {onDelete && (
                  <td className="py-3.5 pl-2 text-left whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onDelete(s)}
                      className="p-1.5 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-rose-100 transition-colors cursor-pointer border border-rose-200"
                      title="حذف الجلسة"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
