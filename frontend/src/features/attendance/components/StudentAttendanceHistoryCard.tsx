'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  StudentAttendanceStats,
  StudentAttendanceRecord,
  AttendanceStatus,
  ATTENDANCE_STATUS_CONFIG,
  ATTENDANCE_STATUS_LABELS,
} from '../types/attendance.types';
import { attendanceService } from '../services/attendance.service';
import {
  CalendarCheck2,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  HelpCircle,
  Sparkles,
  Loader2,
  AlertCircle,
  BookOpen,
} from 'lucide-react';

interface StudentAttendanceHistoryCardProps {
  studentId: string;
}

export const StudentAttendanceHistoryCard: React.FC<StudentAttendanceHistoryCardProps> = ({
  studentId,
}) => {
  const [stats, setStats] = useState<StudentAttendanceStats | null>(null);
  const [records, setRecords] = useState<StudentAttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAttendance = useCallback(async () => {
    if (!studentId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await attendanceService.getStudentAttendance(studentId, {
        limit: 15,
        page: 1,
      });
      setStats(data?.stats || null);
      setRecords(data?.records || []);
    } catch (err: any) {
      console.error('Failed to load student attendance history:', err);
      setStats({
        totalDays: 0,
        presentDays: 0,
        absentDays: 0,
        lateDays: 0,
        excusedDays: 0,
        attendanceRate: 100,
      });
      setRecords([]);
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-2xs text-center py-10 space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-bayan-olive-800 mx-auto" />
        <p className="text-xs font-bold text-slate-500">جاري تحميل سجل حضور وغياب الطالب...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 text-center py-8 text-rose-600 text-xs font-bold">
        {error}
      </div>
    );
  }

  const rate = stats?.attendanceRate ?? 100;
  const rateColor =
    rate >= 90
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : rate >= 75
      ? 'text-amber-700 bg-amber-50 border-amber-200'
      : 'text-rose-700 bg-rose-50 border-rose-200';

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-2xs space-y-6">
      {/* الترويسة */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-900 flex items-center justify-center border border-bayan-olive-200">
            <CalendarCheck2 className="w-5 h-5 text-bayan-olive-800" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900">
              سجل الحضور والانضباط الأكاديمي
            </h3>
            <p className="text-xs text-slate-500">
              مؤشرات التزام الطالب في الجلسات القرآنية وسجل الغياب والتأخر
            </p>
          </div>
        </div>

        {/* شارة نسبة الحضور */}
        <div className={`px-3.5 py-1.5 rounded-xl border font-black text-xs flex items-center gap-1.5 ${rateColor}`}>
          <Sparkles className="w-3.5 h-3.5" />
          <span>نسبة الالتزام: {rate}%</span>
        </div>
      </div>

      {/* صف إحصائيات مؤشرات الأداء */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {/* إجمالي الأيام */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 text-center">
            <span className="text-[11px] font-bold text-slate-500 block mb-1">إجمالي الجلسات</span>
            <span className="text-xl font-black text-slate-900">{stats.totalDays}</span>
          </div>

          {/* حاضر */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-center">
            <span className="text-[11px] font-bold text-emerald-800 block mb-1">أيام الحضور</span>
            <span className="text-xl font-black text-emerald-800">{stats.presentDays}</span>
          </div>

          {/* غائب */}
          <div className="p-3.5 rounded-2xl bg-rose-50/60 border border-rose-200 text-center">
            <span className="text-[11px] font-bold text-rose-800 block mb-1">غياب غير مبرر</span>
            <span className="text-xl font-black text-rose-800">{stats.absentDays}</span>
          </div>

          {/* متأخر */}
          <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200 text-center">
            <span className="text-[11px] font-bold text-amber-800 block mb-1">أيام التأخر</span>
            <span className="text-xl font-black text-amber-800">{stats.lateDays}</span>
          </div>

          {/* بعذر */}
          <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200 text-center col-span-2 sm:col-span-1">
            <span className="text-[11px] font-bold text-blue-800 block mb-1">غياب مبرر (عذر)</span>
            <span className="text-xl font-black text-blue-800">{stats.excusedDays}</span>
          </div>
        </div>
      )}

      {/* جدول السجل الحديث */}
      {records.length === 0 ? (
        <div className="text-center py-6 text-slate-400 text-xs font-medium">
          لم يتم رصد أي جلسات حضور بعد لهذا الطالب
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 font-black">
                <th className="py-2.5 px-3">التاريخ</th>
                <th className="py-2.5 px-3">الحلقة</th>
                <th className="py-2.5 px-3 text-center">الحالة</th>
                <th className="py-2.5 px-3">الملاحظات والعذر</th>
                <th className="py-2.5 px-3">الموثّق</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((r) => {
                const config = ATTENDANCE_STATUS_CONFIG[r.status];
                const formattedDate = new Date(r.date).toLocaleDateString('ar-EG', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  weekday: 'short',
                });

                return (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-3 font-bold text-slate-800 whitespace-nowrap">
                      {formattedDate}
                    </td>
                    <td className="py-3 px-3 text-slate-700 font-medium">
                      {r.halaqah ? r.halaqah.name : '—'}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black border ${config.badge.bg} ${config.badge.text} ${config.badge.border}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${config.dotColor}`} />
                        <span>{config.label}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-[200px] truncate">
                      {r.notes || '—'}
                    </td>
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                      {r.recordedBy || 'النظام'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
