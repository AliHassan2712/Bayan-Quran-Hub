'use client';

import React, { useState, useEffect } from 'react';
import {
  HalaqahLevel,
  HalaqahStatus,
  HalaqahGender,
  ScheduleDay,
  HALAQAH_LEVEL_LABELS,
  HALAQAH_GENDER_LABELS,
  SCHEDULE_DAY_LABELS,
} from '../types/halaqah.types';
import { CreateHalaqahFormData } from '../schemas/halaqah.schema';
import { Modal, Input, Button } from '@/shared';
import { ManagedUser } from '@/features/users';
import {
  AlertCircle,
  Calendar,
  Clock,
  MapPin,
  GraduationCap,
  Users,
  Check,
  AlertTriangle,
} from 'lucide-react';

interface CreateHalaqahModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: CreateHalaqahFormData) => Promise<void>;
  teachers: ManagedUser[];
  teacherAssignments?: Record<string, { halaqahId: string; halaqahName: string }>;
}

export const CreateHalaqahModal: React.FC<CreateHalaqahModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  teachers,
  teacherAssignments = {},
}) => {
  // Find first available teacher safely
  const availableTeachers = teachers.filter((t) => {
    const tid = String(t.id || (t as any)._id);
    return !teacherAssignments[tid];
  });

  const [name, setName] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [level, setLevel] = useState<HalaqahLevel>(HalaqahLevel.COMPREHENSIVE);
  const [gender, setGender] = useState<HalaqahGender>(HalaqahGender.MALE);
  const [capacity, setCapacity] = useState(15);
  const [days, setDays] = useState<ScheduleDay[]>([
    ScheduleDay.SUNDAY,
    ScheduleDay.TUESDAY,
    ScheduleDay.THURSDAY,
  ]);
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('18:00');
  const [room, setRoom] = useState('قاعة عثمان بن عفان');
  const [description, setDescription] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // When modal opens or teachers update, select first available teacher
  useEffect(() => {
    if (isOpen) {
      setError(null);
      const firstAvailable = teachers.find((t) => {
        const tid = String(t.id || (t as any)._id);
        return !teacherAssignments[tid];
      });
      setTeacherId(firstAvailable ? String(firstAvailable.id || (firstAvailable as any)._id) : '');
    }
  }, [isOpen, teachers, teacherAssignments]);

  const toggleDay = (day: ScheduleDay) => {
    if (days.includes(day)) {
      if (days.length > 1) {
        setDays(days.filter((d) => d !== day));
      }
    } else {
      setDays([...days, day]);
    }
  };

  const applyPreset = (presetDays: ScheduleDay[]) => {
    setDays(presetDays);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('يرجى إدخال اسم الحلقة');
      return;
    }

    if (!teacherId) {
      setError('يرجى اختيار الشيخ المحفّظ');
      return;
    }

    // Check if teacher is assigned to another active halaqah
    if (teacherAssignments[teacherId]) {
      setError(
        `الشيخ المحدد مفرّغ بالفعل لـ "${teacherAssignments[teacherId].halaqahName}". يرجى اختيار محفّظ متاح.`
      );
      return;
    }

    if (days.length === 0) {
      setError('يرجى تحديد يوم واحد على الأقل للحلقة');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSuccess({
        name: name.trim(),
        teacherId,
        level,
        gender,
        capacity: Number(capacity),
        schedule: {
          days,
          startTime,
          endTime,
          room: room.trim() || 'القاعة الرئيسية',
        },
        status: HalaqahStatus.ACTIVE,
        description: description.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل إنشاء الحلقة القرآنية');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="افتتاح حلقة قرآنية جديدة"
      description="إنشاء حلقة جديدة وتعيين الشيخ المحفّظ وتحديد جدول المواعيد"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Basic Info: Name & Teacher */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="اسم الحلقة القرآنية *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: حلقة الإمام عاصم"
            required
          />

          <div className="space-y-1.5 text-right">
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-bayan-olive-800" />
                <span>الشيخ المحفّظ المعين *</span>
              </span>
              <span className="text-[11px] text-slate-400 font-normal">
                (معلّم واحد لكل حلقة)
              </span>
            </label>

            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full text-xs sm:text-sm rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive-600 focus:bg-white transition-all font-sans cursor-pointer"
              required
            >
              <option value="">-- اختر الشيخ المحفّظ --</option>
              {teachers.map((t) => {
                const tid = String(t.id || (t as any)._id);
                const assigned = teacherAssignments[tid];
                return (
                  <option
                    key={tid}
                    value={tid}
                    disabled={!!assigned}
                    className={assigned ? 'text-slate-400 bg-slate-100' : 'text-slate-900 font-medium'}
                  >
                    {t.name} {assigned ? `(معين لـ: ${assigned.halaqahName})` : '(متاح)'}
                  </option>
                );
              })}
            </select>

            {availableTeachers.length === 0 && (
              <p className="text-[11px] text-amber-700 font-bold flex items-center gap-1 mt-1">
                <AlertTriangle className="w-3 h-3 text-amber-600" />
                <span>جميع المعلمين مرتبطون بحلقات حالياً. أضف معلماً جديداً أولاً.</span>
              </p>
            )}
          </div>
        </div>

        {/* 2. Level, Gender & Capacity */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Level */}
          <div className="space-y-1.5 text-right">
            <label className="text-xs font-bold text-slate-700 block">
              المستوى القرآني المستهدف
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as HalaqahLevel)}
              className="w-full text-xs sm:text-sm rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive-600 focus:bg-white transition-all font-sans cursor-pointer"
            >
              {Object.values(HalaqahLevel).map((lvl) => (
                <option key={lvl} value={lvl}>
                  {HALAQAH_LEVEL_LABELS[lvl]}
                </option>
              ))}
            </select>
          </div>

          {/* Gender */}
          <div className="space-y-1.5 text-right">
            <label className="text-xs font-bold text-slate-700 block">
              الفئة
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as HalaqahGender)}
              className="w-full text-xs sm:text-sm rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive-600 focus:bg-white transition-all font-sans cursor-pointer"
            >
              {Object.values(HalaqahGender).map((g) => (
                <option key={g} value={g}>
                  {HALAQAH_GENDER_LABELS[g]}
                </option>
              ))}
            </select>
          </div>

          {/* Capacity */}
          <Input
            label="الطاقة الاستيعابية (طلاب) *"
            type="number"
            min={1}
            max={50}
            value={capacity}
            onChange={(e) => setCapacity(Number(e.target.value))}
            required
          />
        </div>

        {/* 3. Schedule: Days Presets & Selector */}
        <div className="space-y-2 p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-bayan-olive-800" />
              <span>أيام انعقاد الحلقة *</span>
            </span>

            {/* Quick Presets */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400">نماذج سريعة:</span>
              <button
                type="button"
                onClick={() =>
                  applyPreset([
                    ScheduleDay.SUNDAY,
                    ScheduleDay.TUESDAY,
                    ScheduleDay.THURSDAY,
                  ])
                }
                className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white border border-slate-200 hover:border-bayan-olive-600 text-slate-700 hover:text-bayan-olive-900 transition-colors cursor-pointer"
              >
                أحد / ثلاثاء / خميس
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset([
                    ScheduleDay.SATURDAY,
                    ScheduleDay.MONDAY,
                    ScheduleDay.WEDNESDAY,
                  ])
                }
                className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white border border-slate-200 hover:border-bayan-olive-600 text-slate-700 hover:text-bayan-olive-900 transition-colors cursor-pointer"
              >
                سبت / إثنين / أربعاء
              </button>
            </div>
          </div>

          {/* Day Pills */}
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 pt-1">
            {Object.values(ScheduleDay).map((day) => {
              const isSelected = days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`px-2 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 border cursor-pointer ${
                    isSelected
                      ? 'bg-bayan-olive-900 text-white border-bayan-olive-900 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 text-bayan-gold-400" />}
                  <span>{SCHEDULE_DAY_LABELS[day]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Time & Room */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="من الساعة *"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />

          <Input
            label="إلى الساعة *"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
          />

          <Input
            label="مكان / قاعة الحلقة *"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="مثال: قاعة 1"
            required
          />
        </div>

        {/* 5. Optional Notes */}
        <div className="space-y-1 text-right">
          <label className="text-xs font-bold text-slate-700 block">
            وصف أو ملاحظات إضافية (اختياري)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full text-xs sm:text-sm rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive-600 focus:bg-white transition-all font-sans resize-none"
            placeholder="أهداف الحلقة أو أي اشتراطات خاصة..."
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            إلغاء
          </Button>

          <Button
            type="submit"
            isLoading={isSubmitting}
            className="bg-bayan-olive-900 hover:bg-bayan-olive-950 text-white font-bold"
          >
            إنشاء الحلقة الآن
          </Button>
        </div>
      </form>
    </Modal>
  );
};
