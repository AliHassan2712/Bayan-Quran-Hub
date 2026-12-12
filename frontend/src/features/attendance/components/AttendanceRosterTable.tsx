'use client';

import React from 'react';
import Link from 'next/link';
import {
  AttendanceStatus,
  AttendanceRosterStudent,
  ATTENDANCE_STATUS_CONFIG,
} from '../types/attendance.types';
import { formatStudentQuranLevel, formatMemorizedCount } from '@/shared';
import {
  Users,
  ExternalLink,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Clock,
  HelpCircle,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

interface AttendanceRosterTableProps {
  roster: AttendanceRosterStudent[];
  isLoading: boolean;
  onStatusChange: (studentId: string, status: AttendanceStatus) => void;
  onNotesChange: (studentId: string, notes: string) => void;
  canManage: boolean;
}

export const AttendanceRosterTable: React.FC<AttendanceRosterTableProps> = ({
  roster,
  isLoading,
  onStatusChange,
  onNotesChange,
  canManage,
}) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-2xs text-center space-y-4">
        <div className="w-10 h-10 border-4 border-[#1C4B33] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-bold text-slate-700">جاري تحميل كشف طلاب الحلقة...</p>
      </div>
    );
  }

  if (roster.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-2xs text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <Users className="w-7 h-7" />
        </div>
        <h3 className="text-base font-black text-slate-800">لا يوجد طلاب مسجلون في هذه الحلقة</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          يمكنك تسجيل الطلاب وتسكينهم في هذه الحلقة من خلال صفحة «شؤون الطلاب» أو تفاصيل الحلقة.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
      {/* ترويسة الجدول / العنوان */}
      <div className="p-5 sm:p-6 border-b border-stone-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-stone-50/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-stone-100 text-[#1C4B33] flex items-center justify-center border border-stone-200">
            <UserCheck className="w-5 h-5 text-[#1C4B33]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-stone-900">
              كشف حضور وغياب الطلاب ({roster.length} طالباً)
            </h2>
            <p className="text-xs text-stone-500">
              حدد حالة حضور كل طالب مع إمكانية تدوين ملاحظة العذر أو التأخر
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-stone-500 bg-white px-3 py-1.5 rounded-xl border border-stone-200">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
          <span>الاعتماد الفوري يحفظ السجلات في النظام</span>
        </div>
      </div>

      {/* جدول كشف الحضور */}
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-stone-200/80 bg-stone-50/80 text-stone-500 text-xs font-semibold">
              <th className="py-3 px-4 w-12 text-center">#</th>
              <th className="py-3 px-4">الطالب</th>
              <th className="py-3 px-4 text-center w-[360px]">حالة الحضور</th>
              <th className="py-3 px-4">ملاحظات / سبب العذر</th>
              <th className="py-3 px-4 text-center w-28">حالة التوثيق</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 text-sm">
            {roster.map((item, index) => {
              const currentStatus = item.status;

              return (
                <tr
                  key={item.student.id}
                  className="hover:bg-stone-50/60 transition-colors"
                >
                  {/* التسلسل */}
                  <td className="py-3.5 px-4 text-center text-xs font-medium text-stone-400">
                    {index + 1}
                  </td>

                  {/* هوية الطالب */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <Link
                          href={`/dashboard/students/${item.student.id}`}
                          className="font-bold text-stone-900 hover:text-[#1C4B33] transition-colors inline-flex items-center gap-1.5 group"
                          title="عرض الملف الأكاديمي الشامل"
                        >
                          <span>{item.student.name}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#1C4B33] transition-colors" />
                        </Link>

                        <div className="flex items-center gap-2 mt-0.5">
                          {item.student.currentLevel && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200/70">
                              {formatStudentQuranLevel(item.student.currentLevel)}
                            </span>
                          )}
                          {typeof item.student.memorizedJuzCount === 'number' && (
                            <span className="text-[10px] text-stone-400">
                              {formatMemorizedCount(item.student.memorizedJuzCount, item.student.currentLevel)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* 4 أزرار حالة مقسمة عالية التباين */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-center p-1 bg-stone-100/80 rounded-xl border border-stone-200/60 gap-1">
                      {/* حاضر (PRESENT) */}
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() =>
                          onStatusChange(item.student.id, AttendanceStatus.PRESENT)
                        }
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed active:scale-95 ${
                          currentStatus === AttendanceStatus.PRESENT
                            ? ATTENDANCE_STATUS_CONFIG[AttendanceStatus.PRESENT].button.active
                            : ATTENDANCE_STATUS_CONFIG[AttendanceStatus.PRESENT].button.inactive
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>حاضر</span>
                      </button>

                      {/* غائب (ABSENT) */}
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() =>
                          onStatusChange(item.student.id, AttendanceStatus.ABSENT)
                        }
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed active:scale-95 ${
                          currentStatus === AttendanceStatus.ABSENT
                            ? ATTENDANCE_STATUS_CONFIG[AttendanceStatus.ABSENT].button.active
                            : ATTENDANCE_STATUS_CONFIG[AttendanceStatus.ABSENT].button.inactive
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>غائب</span>
                      </button>

                      {/* متأخر (LATE) */}
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() =>
                          onStatusChange(item.student.id, AttendanceStatus.LATE)
                        }
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed active:scale-95 ${
                          currentStatus === AttendanceStatus.LATE
                            ? ATTENDANCE_STATUS_CONFIG[AttendanceStatus.LATE].button.active
                            : ATTENDANCE_STATUS_CONFIG[AttendanceStatus.LATE].button.inactive
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>متأخر</span>
                      </button>

                      {/* بعذر (EXCUSED) */}
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() =>
                          onStatusChange(item.student.id, AttendanceStatus.EXCUSED)
                        }
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed active:scale-95 ${
                          currentStatus === AttendanceStatus.EXCUSED
                            ? ATTENDANCE_STATUS_CONFIG[AttendanceStatus.EXCUSED].button.active
                            : ATTENDANCE_STATUS_CONFIG[AttendanceStatus.EXCUSED].button.inactive
                        }`}
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>معذور</span>
                      </button>
                    </div>
                  </td>

                  {/* حقل الملاحظات / العذر */}
                  <td className="py-3.5 px-4">
                    <div className="relative">
                      <input
                        type="text"
                        value={item.notes || ''}
                        disabled={!canManage}
                        onChange={(e) =>
                          onNotesChange(item.student.id, e.target.value)
                        }
                        placeholder={
                          currentStatus === AttendanceStatus.EXCUSED
                            ? 'اكتب سبب العذر...'
                            : currentStatus === AttendanceStatus.LATE
                            ? 'دقائق التأخر...'
                            : 'ملاحظة إضافية...'
                        }
                        className="w-full text-xs font-normal py-2 px-3 pl-8 rounded-xl bg-stone-50/60 border border-stone-200 text-stone-800 placeholder-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4B33]/20 focus:border-[#1C4B33] transition-all disabled:bg-stone-100 disabled:cursor-not-allowed"
                      />
                      <MessageSquare className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </td>

                  {/* حالة التوثيق / التسجيل */}
                  <td className="py-3.5 px-4 text-center">
                    {item.isRecorded ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60 whitespace-nowrap">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span>موثّق</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 bg-stone-100 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                        <span>مسودة</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
