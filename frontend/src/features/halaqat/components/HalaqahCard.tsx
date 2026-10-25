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
  CheckCircle2,
  XCircle,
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
    <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group space-y-4">
      {/* 1. Header: Badges & Title */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          {/* Gender Badge (بنين / بنات) */}
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold border ${
              isFemale
                ? 'bg-purple-50 text-purple-800 border-purple-200'
                : 'bg-blue-50 text-blue-800 border-blue-200'
            }`}
          >
            {HALAQAH_GENDER_LABELS[halaqah.gender] || (isFemale ? 'بنات' : 'بنين')}
          </span>

          {/* Status Badge */}
          {halaqah.status === HalaqahStatus.ACTIVE ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <CheckCircle2 className="w-3 h-3" />
              <span>نشطة</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
              <XCircle className="w-3 h-3" />
              <span>معلقة</span>
            </span>
          )}
        </div>

        {/* Halaqah Name */}
        <Link
          href={`/dashboard/halaqat/${halaqah.id}`}
          className="text-base font-black text-slate-900 group-hover:text-bayan-olive-900 transition-colors line-clamp-1 block tracking-tight"
        >
          {halaqah.name}
        </Link>

        {/* Teacher Info */}
        <div className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 p-2.5 rounded-2xl border border-slate-100/80">
          <div className="w-7 h-7 rounded-xl bg-bayan-olive-100 text-bayan-olive-900 flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="font-extrabold truncate">
            {halaqah.teacher?.name || 'لم يُعيّن محفّظ بعد'}
          </span>
        </div>
      </div>

      {/* 2. Schedule, Time & Room */}
      <div className="space-y-2 text-xs text-slate-500 border-t border-slate-100 pt-3">
        {/* Days */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {halaqah.schedule.days.map((day) => (
            <span
              key={day}
              className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded-md font-bold text-[11px]"
            >
              {SCHEDULE_DAY_LABELS[day] || day}
            </span>
          ))}
        </div>

        {/* Time & Room Row */}
        <div className="flex items-center justify-between text-[11px] font-medium pt-0.5">
          <div className="flex items-center gap-1 text-slate-600 font-mono" dir="ltr">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {halaqah.schedule.startTime} - {halaqah.schedule.endTime}
            </span>
          </div>

          <div className="flex items-center gap-1 text-slate-600 truncate max-w-[120px]">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate font-bold">{halaqah.schedule.room}</span>
          </div>
        </div>

        {/* Capacity Bar */}
        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-500 font-bold flex items-center gap-1">
              <Users className="w-3 h-3 text-slate-400" />
              <span>المقاعد</span>
            </span>
            <span className="font-bold text-slate-900 font-mono">
              {halaqah.currentEnrolledCount} / {halaqah.capacity} طالب
            </span>
          </div>

          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                occupancyRatio >= 90
                  ? 'bg-rose-500'
                  : occupancyRatio >= 70
                  ? 'bg-amber-500'
                  : 'bg-bayan-olive-700'
              }`}
              style={{ width: `${Math.min(occupancyRatio, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3. Footer Actions */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
        <Link
          href={`/dashboard/halaqat/${halaqah.id}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-bayan-olive-900 hover:text-bayan-olive-950 transition-colors"
        >
          <span>عرض التفاصيل</span>
          <ChevronLeft className="w-3.5 h-3.5" />
        </Link>

        {canManage && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(halaqah)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                title="تعديل الحلقة"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(halaqah)}
                className="p-1.5 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="حذف الحلقة"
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
