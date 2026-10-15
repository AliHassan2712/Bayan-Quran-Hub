'use client';

import React, { useState, useEffect } from 'react';
import {
  Halaqah,
  HalaqahLevel,
  HalaqahStatus,
  HalaqahGender,
  ScheduleDay,
  HALAQAH_LEVEL_LABELS,
  HALAQAH_STATUS_LABELS,
  HALAQAH_GENDER_LABELS,
  SCHEDULE_DAY_LABELS,
} from '../types/halaqah.types';
import { UpdateHalaqahFormData } from '../schemas/halaqah.schema';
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
} from 'lucide-react';

interface EditHalaqahModalProps {
  halaqah: Halaqah | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (id: string, data: UpdateHalaqahFormData) => Promise<void>;
  teachers: ManagedUser[];
  teacherAssignments?: Record<string, { halaqahId: string; halaqahName: string }>;
}

export const EditHalaqahModal: React.FC<EditHalaqahModalProps> = ({
  halaqah,
  isOpen,
  onClose,
  onUpdate,
  teachers,
  teacherAssignments = {},
}) => {
  const [name, setName] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [level, setLevel] = useState<HalaqahLevel>(HalaqahLevel.COMPREHENSIVE);
  const [gender, setGender] = useState<HalaqahGender>(HalaqahGender.MALE);
  const [capacity, setCapacity] = useState(15);
  const [days, setDays] = useState<ScheduleDay[]>([]);
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('18:00');
  const [room, setRoom] = useState('');
  const [status, setStatus] = useState<HalaqahStatus>(HalaqahStatus.ACTIVE);
  const [description, setDescription] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (halaqah) {
      setName(halaqah.name);
      setTeacherId(halaqah.teacher?.id || '');
      setLevel(halaqah.level);
      setGender(halaqah.gender);
      setCapacity(halaqah.capacity);
      setDays(halaqah.schedule.days);
      setStartTime(halaqah.schedule.startTime);
      setEndTime(halaqah.schedule.endTime);
      setRoom(halaqah.schedule.room);
      setStatus(halaqah.status);
      setDescription(halaqah.description || '');
      setError(null);
    }
  }, [halaqah]);

  if (!halaqah) return null;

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

    // Check if new teacher is already assigned to a DIFFERENT active halaqah
    const assigned = teacherAssignments[teacherId];
    if (assigned && assigned.halaqahId !== halaqah.id) {
      setError(
        `الشيخ المحدد مفرّغ بالفعل لـ "${assigned.halaqahName}". يرجى اختيار محفّظ متاح.`
      );
      return;
    }

    if (days.length === 0) {
      setError('يرجى تحديد يوم واحد على الأقل للحلقة');
      return;
    }

    setIsSubmitting(true);
    try {
      await onUpdate(halaqah.id, {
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
        status,
        description: description.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل تحديث بيانات الحلقة القرآنية');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="تعديل بيانات الحلقة القرآنية"
      description={`تحديث بيانات ومواعيد: ${halaqah.name}`}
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
              {teachers.map((t) => {
                const tid = String(t.id || (t as any)._id);
                const assigned = teacherAssignments[tid];
                const isCurrentHalaqahTeacher = assigned && assigned.halaqahId === halaqah.id;
                const isOtherHalaqahTeacher = assigned && assigned.halaqahId !== halaqah.id;

                return (
                  <option
                    key={tid}
                    value={tid}
                    disabled={isOtherHalaqahTeacher}
                    className={
                      isOtherHalaqahTeacher
                        ? 'text-slate-400 bg-slate-100'
                        : 'text-slate-900 font-medium'
                    }
                  >
                    {t.name}{' '}
                    {isCurrentHalaqahTeacher
                      ? '(المحفّظ الحالي)'
                      : isOtherHalaqahTeacher
                      ? `(معين لـ: ${assigned.halaqahName})`
                      : '(متاح)'}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* 2. Level, Status & Capacity */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Level */}
          <div className="space-y-1.5 text-right">
            <label className="text-xs font-bold text-slate-700 block">
              المستوى القرآني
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

          {/* Status */}
          <div className="space-y-1.5 text-right">
            <label className="text-xs font-bold text-slate-700 block">
              حالة الحلقة
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as HalaqahStatus)}
              className="w-full text-xs sm:text-sm rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive-600 focus:bg-white transition-all font-sans cursor-pointer"
            >
              {Object.values(HalaqahStatus).map((st) => (
                <option key={st} value={st}>
                  {HALAQAH_STATUS_LABELS[st]}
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
            placeholder="ملاحظات حول الحلقة..."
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
            حفظ التعديلات
          </Button>
        </div>
      </form>
    </Modal>
  );
};
