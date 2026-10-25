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
  CheckCircle2,
  XCircle,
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
    <div className="overflow-x-auto rounded-2xl border border-slate-200/90 shadow-2xs bg-white">
      <table className="w-full text-right text-xs sm:text-sm">
        <thead>
          <tr className="bg-slate-50/80 text-slate-600 border-b border-slate-200 text-xs font-bold">
            <th className="py-4 px-4 font-bold">الحلقة القرآنية</th>
            <th className="py-4 px-4 font-bold">الشيخ المحفّظ</th>
            <th className="py-4 px-4 font-bold">الفئة</th>
            <th className="py-4 px-4 font-bold">المواعيد والقاعة</th>
            <th className="py-4 px-4 font-bold">الطلاب المسجلون</th>
            <th className="py-4 px-4 font-bold">الحالة</th>
            <th className="py-4 px-4 font-bold text-center">الإجراءات</th>
          </tr>
        </thead>

        <tbody
          className={`divide-y divide-slate-100 transition-opacity duration-200 ${
            isLoading ? 'opacity-50' : 'opacity-100'
          }`}
        >
          {halaqat.map((h) => {
            const isFemale = h.gender === HalaqahGender.FEMALE;

            return (
              <tr
                key={h.id}
                className="hover:bg-slate-50/60 transition-colors group"
              >
                {/* Halaqah Name */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-900 font-extrabold flex items-center justify-center text-xs shrink-0 border border-bayan-olive-200/60">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <Link
                        href={`/dashboard/halaqat/${h.id}`}
                        className="font-extrabold text-slate-900 text-sm hover:text-bayan-olive-700 transition-colors block"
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
                  <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                    <GraduationCap className="w-4 h-4 text-bayan-gold-600" />
                    <span>{h.teacher?.name || '—'}</span>
                  </div>
                </td>

                {/* Gender (بنين / بنات) */}
                <td className="py-3.5 px-4">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold border ${
                      isFemale
                        ? 'bg-purple-50 text-purple-800 border-purple-200'
                        : 'bg-blue-50 text-blue-800 border-blue-200'
                    }`}
                  >
                    {HALAQAH_GENDER_LABELS[h.gender] || (isFemale ? 'بنات' : 'بنين')}
                  </span>
                </td>

                {/* Schedule & Room */}
                <td className="py-3.5 px-4">
                  <div className="space-y-0.5 text-xs">
                    <div className="flex items-center gap-1 text-slate-700 font-bold">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{h.schedule.room}</span>
                    </div>
                    <div className="flex items-center gap-1 text-slate-400 font-mono text-[11px]">
                      <Clock className="w-3 h-3" />
                      <span dir="ltr">
                        {h.schedule.startTime} - {h.schedule.endTime}
                      </span>
                    </div>
                  </div>
                </td>

                {/* Capacity */}
                <td className="py-3.5 px-4">
                  <span className="font-mono font-bold text-slate-800 text-xs">
                    {h.currentEnrolledCount} / {h.capacity}
                  </span>
                </td>

                {/* Status */}
                <td className="py-3.5 px-4">
                  {h.status === HalaqahStatus.ACTIVE ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>نشطة</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                      <XCircle className="w-3 h-3" />
                      <span>معلقة</span>
                    </span>
                  )}
                </td>

                {/* Actions */}
                <td className="py-3.5 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Link
                      href={`/dashboard/halaqat/${h.id}`}
                      title="عرض تفاصيل الحلقة"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-bayan-olive-900 hover:bg-slate-100 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>

                    {canManage && onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(h)}
                        title="تعديل بيانات الحلقة"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-bayan-olive-900 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}

                    {canManage && onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(h)}
                        title="حذف الحلقة"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
