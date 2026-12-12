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
  Users,
  GraduationCap,
  MapPin,
  Clock,
  Calendar,
  Pencil,
  Trash2,
  ChevronLeft,
} from 'lucide-react';

interface HalaqahCardProps {
  halaqah: Halaqah;
  onEdit?: (halaqah: Halaqah) => void;
  onDelete?: (halaqah: Halaqah) => void;
  canManage?: boolean;
}

export const HalaqahCard: React.FC<HalaqahCardProps> = ({
  halaqah,
  onEdit,
  onDelete,
  canManage = false,
}) => {
  const isFemale = halaqah.gender === HalaqahGender.FEMALE;

  const occupancyRatio =
    halaqah.capacity > 0
      ? Math.round((halaqah.currentEnrolledCount / halaqah.capacity) * 100)
      : 0;

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-xs hover:shadow-md hover:border-slate-300/80 transition-all duration-200 flex flex-col justify-between group space-y-3.5">
      {/* 1. الترويسة: الشارات والعنوان */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          {/* شارة الجنس المختصرة */}
          <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-semibold bg-slate-100/80 text-slate-700 border border-slate-200/60">
            {HALAQAH_GENDER_LABELS[halaqah.gender] || (isFemale ? 'بنات' : 'بنين')}
          </span>

          {/* مؤشر الحالة */}
          {halaqah.status === HalaqahStatus.ACTIVE ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>نشطة</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              <span>معلقة</span>
            </span>
          )}
        </div>

        {/* اسم الحلقة */}
        <Link
          href={`/dashboard/halaqat/${halaqah.id}`}
          className="text-base font-bold text-slate-900 group-hover:text-bayan-olive transition-colors line-clamp-1 block tracking-tight"
        >
          {halaqah.name}
        </Link>

        {/* معلومات المعلم */}
        <div className="flex items-center gap-2 text-xs text-slate-700 pt-2 border-t border-slate-100">
          <div className="w-7 h-7 rounded-lg bg-bayan-olive/8 text-bayan-olive flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="font-medium truncate">
            {halaqah.teacher?.name ? `المحفّظ: ${halaqah.teacher.name}` : 'لم يُعيّن محفّظ بعد'}
          </span>
        </div>
      </div>

      {/* 2. الجدول والوقت والقاعة */}
      <div className="space-y-2 text-xs text-slate-500 border-t border-slate-100 pt-3">
        {/* الأيام */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {halaqah.schedule.days.map((day) => (
            <span
              key={day}
              className="bg-slate-100/80 text-slate-700 px-1.5 py-0.5 rounded-md font-medium text-xs"
            >
              {SCHEDULE_DAY_LABELS[day] || day}
            </span>
          ))}
        </div>

        {/* صف الوقت والقاعة */}
        <div className="flex items-center justify-between text-xs font-medium pt-0.5">
          <div className="flex items-center gap-1 text-slate-600 font-mono text-[11px]" dir="ltr">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {halaqah.schedule.startTime} - {halaqah.schedule.endTime}
            </span>
          </div>

          <div className="flex items-center gap-1 text-slate-600 truncate max-w-[120px]">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate font-semibold text-xs">{halaqah.schedule.room}</span>
          </div>
        </div>

        {/* شريط السعة الاستيعابية */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium flex items-center gap-1">
              <Users className="w-3 h-3 text-slate-400" />
              <span>المقاعد المشغولة</span>
            </span>
            <span className="font-bold text-slate-800 font-sans text-xs">
              {halaqah.currentEnrolledCount} / {halaqah.capacity} ({occupancyRatio}%)
            </span>
          </div>

          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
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
      </div>

      {/* 3. أزرار إجراءات التذييل */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs mt-auto">
        <Link
          href={`/dashboard/halaqat/${halaqah.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-bayan-olive hover:text-bayan-olive-900 transition-colors py-1 px-1.5 -mx-1.5 rounded-lg hover:bg-bayan-olive/5"
        >
          <span>عرض التفاصيل</span>
          <ChevronLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
        </Link>

        {canManage && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(halaqah)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-bayan-olive hover:bg-slate-100 transition-colors cursor-pointer active:scale-95"
                title="تعديل الحلقة"
                aria-label="تعديل الحلقة"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(halaqah)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer active:scale-95"
                title="حذف الحلقة"
                aria-label="حذف الحلقة"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
