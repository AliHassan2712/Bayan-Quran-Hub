import { z } from 'zod';
import {
  HalaqahLevel,
  HalaqahStatus,
  HalaqahGender,
  ScheduleDay,
} from '../types/halaqah.types';

export const halaqahScheduleSchema = z.object({
  days: z.array(z.nativeEnum(ScheduleDay)).min(1, 'يجب اختيار يوم واحد على الأقل في الأسبوع'),
  startTime: z.string().min(1, 'وقت بداية الحلقة مطلوب'),
  endTime: z.string().min(1, 'وقت نهاية الحلقة مطلوب'),
  room: z.string().min(1, 'مكان أو قاعة الانعقاد مطلوبة'),
});

export const createHalaqahSchema = z.object({
  name: z.string().min(3, 'اسم الحلقة يجب ألا يقل عن 3 أحرف'),
  teacherId: z.string().min(1, 'يرجى اختيار الشيخ المحفّظ المعين للحلقة'),
  supervisorId: z.string().optional().nullable(),
  level: z.nativeEnum(HalaqahLevel).default(HalaqahLevel.COMPREHENSIVE),
  gender: z.nativeEnum(HalaqahGender),
  capacity: z.number().min(1, 'الطاقة الاستيعابية يجب ألا تقل عن 1').max(50, 'الحد الأقصى 50 طالباً'),
  schedule: halaqahScheduleSchema,
  status: z.nativeEnum(HalaqahStatus).default(HalaqahStatus.ACTIVE),
  description: z.string().optional(),
});

export type CreateHalaqahFormData = z.infer<typeof createHalaqahSchema>;
export type UpdateHalaqahFormData = Partial<CreateHalaqahFormData>;
