'use client';

import React from 'react';
import Link from 'next/link';
import {
  Halaqah,
  HalaqahGender,
  HALAQAH_GENDER_LABELS,
  SCHEDULE_DAY_LABELS,
  HalaqahStatus,
} from '../types/halaqah.types';
import {
  GraduationCap,
  MapPin,
  Clock,
  Eye,
  Pencil,
  Trash2,
  BookOpen,
} from 'lucide-react';

interface HalaqatTableProps {
  halaqat: Halaqah[];
  isLoading: boolean;
  onEdit?: (halaqah: Halaqah) => void;
  onDelete?: (halaqah: Halaqah) => void;
  canManage?: boolean;
}

export const HalaqatTable: React.FC<HalaqatTableProps> = ({
  halaqat,
  isLoading,
  onEdit,
  onDelete,
  canManage = false,
}) => {
  if (halaqat.length === 0) {
    return (
      <div className="py-16 text-center text-slate-400 text-xs">
        لا توجد حلقات قرآنية للعرض في الجدول
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200/70 shadow-xs bg-white">
      <table className="w-full text-right text-xs sm:text-sm">
        <thead>
          <tr className="bg-slate-50/70 text-slate-500 border-b border-slate-200/80 text-xs font-semibold">
            <th className="py-3.5 px-4 font-semibold">الحلقة القرآنية</th>
            <th className="py-3.5 px-4 font-semibold">الشيخ المحفّظ</th>
            <th className="py-3.5 px-4 font-semibold">الفئة</th>
            <th className="py-3.5 px-4 font-semibold">المواعيد والقاعة</th>
            <th className="py-3.5 px-4 font-semibold">الطلاب المسجلون</th>
            <th className="py-3.5 px-4 font-semibold">الحالة</th>
            <th className="py-3.5 px-4 font-semibold text-center">الإجراءات</th>
          </tr>
        </thead>

        <tbody
          className={`divide-y divide-slate-100 transition-opacity duration-200 ${
            isLoading ? 'opacity-50' : 'opacity-100'
          }`}
        >
          {halaqat.map((h) => {
            const isFemale = h.gender === HalaqahGender.FEMALE;
            const occupancyRatio =
              h.capacity > 0
                ? Math.round((h.currentEnrolledCount / h.capacity) * 100)
                : 0;

            return (
              <tr
                key={h.id}
                className="hover:bg-slate-50/70 transition-colors group"
              >
                {/* Halaqah Name */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-bayan-olive/8 text-bayan-olive font-bold flex items-center justify-center text-xs shrink-0 border border-bayan-olive/15 select-none">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <Link
                        href={`/dashboard/halaqat/${h.id}`}
                        className="font-bold text-slate-900 text-sm group-hover:text-bayan-olive transition-colors block line-clamp-1"
                      >
                        {h.name}
                      </Link>
                      <span className="text-xs text-slate-400 font-mono">
                        ID: {h.id.slice(-6)}
                      </span>
                    </div>
                  </div>
                </td>

                {/* Teacher */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-1.5 text-slate-800 font-medium text-xs">
                    <GraduationCap className="w-4 h-4 text-slate-400" />
                    <span>{h.teacher?.name || 'لم يُعيّن'}</span>
                  </div>
                </td>

                {/* Gender */}
                <td className="py-3.5 px-4">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-medium bg-slate-100/80 text-slate-700 border border-slate-200/60">
                    {HALAQAH_GENDER_LABELS[h.gender] || (isFemale ? 'بنات' : 'بنين')}
                  </span>
                </td>

                {/* Schedule & Room */}
                <td className="py-3.5 px-4">
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono text-[11px]" dir="ltr">
                        {h.schedule.startTime} - {h.schedule.endTime}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-slate-400 text-xs">
                      <MapPin className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                      <span>{h.schedule.room}</span>
                    </div>
                  </div>
                </td>

                {/* Enrolled vs Capacity */}
                <td className="py-3.5 px-4">
                  <div className="w-32 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 font-sans">
                        {h.currentEnrolledCount} / {h.capacity}
                      </span>
                      <span className="text-xs text-slate-500 font-sans">
                        {occupancyRatio}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          occupancyRatio >= 95
                            ? 'bg-rose-500'
                            : occupancyRatio >= 80
                            ? 'bg-amber-500'
                            : 'bg-bayan-olive'
                        }`}
                        style={{ width: `${Math.min(occupancyRatio, 100)}%` }}
                      />
                    </div>
                  </div>
                </td>

                {/* Status */}
                <td className="py-3.5 px-4">
                  {h.status === HalaqahStatus.ACTIVE ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>نشطة</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                      <span>معلقة</span>
                    </span>
                  )}
                </td>

                {/* Actions */}
                <td className="py-3.5 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Link
                      href={`/dashboard/halaqat/${h.id}`}
                      className="p-1.5 text-slate-400 hover:text-bayan-olive hover:bg-slate-100 rounded-lg transition-colors active:scale-95"
                      title="عرض تفاصيل الحلقة"
                      aria-label="عرض تفاصيل الحلقة"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>

                    {canManage && (
                      <>
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(h)}
                            className="p-1.5 text-slate-400 hover:text-bayan-olive hover:bg-slate-100 rounded-lg transition-colors cursor-pointer active:scale-95"
                            title="تعديل الحلقة"
                            aria-label="تعديل الحلقة"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}

                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(h)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer active:scale-95"
                            title="حذف الحلقة"
                            aria-label="حذف الحلقة"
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
