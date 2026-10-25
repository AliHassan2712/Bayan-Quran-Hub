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
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
      {/* Table Header / Title */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-900 flex items-center justify-center border border-bayan-olive-200">
            <UserCheck className="w-5 h-5 text-bayan-olive-800" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900">
              كشف حضور وغياب الطلاب ({roster.length} طالباً)
            </h2>
            <p className="text-xs text-slate-500">
              حدد حالة حضور كل طالب مع إمكانية تدوين ملاحظة العذر أو التأخر
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
          <span>الاعتماد الفوري يحفظ السجلات في النظام</span>
        </div>
      </div>

      {/* Roster Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-100/60 text-slate-700 text-xs font-black">
              <th className="py-3.5 px-4 w-12 text-center">#</th>
              <th className="py-3.5 px-4">الطالب</th>
              <th className="py-3.5 px-4 text-center w-[360px]">حالة الحضور</th>
              <th className="py-3.5 px-4">ملاحظات / سبب العذر</th>
              <th className="py-3.5 px-4 text-center w-28">حالة التوثيق</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {roster.map((item, index) => {
              const currentStatus = item.status;

              return (
                <tr
                  key={item.student.id}
                  className="hover:bg-slate-50/70 transition-colors"
                >
                  {/* Index */}
                  <td className="py-4 px-4 text-center text-xs font-bold text-slate-400">
                    {index + 1}
                  </td>

                  {/* Student Identity */}
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <Link
                          href={`/dashboard/students/${item.student.id}`}
                          className="font-black text-slate-900 hover:text-bayan-olive-800 transition-colors inline-flex items-center gap-1.5 group"
                          title="عرض الملف الأكاديمي الشامل"
                        >
                          <span>{item.student.name}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-bayan-olive-800 transition-colors" />
                        </Link>

                        <div className="flex items-center gap-2 mt-1">
                          {item.student.currentLevel && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                              {formatStudentQuranLevel(item.student.currentLevel)}
                            </span>
                          )}
                          {typeof item.student.memorizedJuzCount === 'number' && (
                            <span className="text-[11px] font-bold text-slate-500">
                              {formatMemorizedCount(item.student.memorizedJuzCount, item.student.currentLevel)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* 4 Segmented High-Contrast Status Buttons */}
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-center p-1 bg-slate-100 rounded-2xl border border-slate-200/90 gap-1">
                      {/* PRESENT */}
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() =>
                          onStatusChange(item.student.id, AttendanceStatus.PRESENT)
                        }
                        className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed ${
                          currentStatus === AttendanceStatus.PRESENT
                            ? ATTENDANCE_STATUS_CONFIG[AttendanceStatus.PRESENT].button.active
                            : ATTENDANCE_STATUS_CONFIG[AttendanceStatus.PRESENT].button.inactive
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>حاضر</span>
                      </button>

                      {/* ABSENT */}
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() =>
                          onStatusChange(item.student.id, AttendanceStatus.ABSENT)
                        }
                        className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed ${
                          currentStatus === AttendanceStatus.ABSENT
                            ? ATTENDANCE_STATUS_CONFIG[AttendanceStatus.ABSENT].button.active
                            : ATTENDANCE_STATUS_CONFIG[AttendanceStatus.ABSENT].button.inactive
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>غائب</span>
                      </button>

                      {/* LATE */}
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() =>
                          onStatusChange(item.student.id, AttendanceStatus.LATE)
                        }
                        className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed ${
                          currentStatus === AttendanceStatus.LATE
                            ? ATTENDANCE_STATUS_CONFIG[AttendanceStatus.LATE].button.active
                            : ATTENDANCE_STATUS_CONFIG[AttendanceStatus.LATE].button.inactive
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>متأخر</span>
                      </button>

                      {/* EXCUSED */}
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() =>
                          onStatusChange(item.student.id, AttendanceStatus.EXCUSED)
                        }
                        className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed ${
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

                  {/* Notes / Excuse Input */}
                  <td className="py-4 px-4">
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
                            ? 'دقائق التأخر أو ملاحظة...'
                            : 'ملاحظة إضافية (اختياري)...'
                        }
                        className="w-full text-xs font-medium py-2 px-3 pl-8 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4B33] focus:border-transparent transition-all disabled:bg-slate-100 disabled:cursor-not-allowed"
                      />
                      <MessageSquare className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </td>

                  {/* Verification / Recorded Status */}
                  <td className="py-4 px-4 text-center">
                    {item.isRecorded ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 whitespace-nowrap">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span>موثّق</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg whitespace-nowrap">
                        <span>مسودة جديدة</span>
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
