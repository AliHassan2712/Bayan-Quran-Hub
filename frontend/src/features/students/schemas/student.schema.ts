import { z } from 'zod';
import {
  StudentQuranLevel,
  EnrollmentStatus,
  StudentGender,
} from '../types/student.types';

export const enrollStudentSchema = z.object({
  name: z.string().min(2, 'يرجى إدخال اسم الطالب ثلاثياً أو ثنائياً على الأقل'),
  studentPin: z.string().regex(/^\d{4}$/, 'رمز الـ PIN يجب أن يتكون من 4 أرقام').optional().or(z.literal('')),
  userId: z.string().optional().nullable(),
  halaqahId: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  gender: z.nativeEnum(StudentGender, {
    errorMap: () => ({ message: 'يرجى تحديد جنس الطالب' }),
  }),
  birthDate: z.string().optional().nullable(),
  currentLevel: z.nativeEnum(StudentQuranLevel, {
    errorMap: () => ({ message: 'يرجى تحديد المستوى القرآني' }),
  }),
  memorizedJuzCount: z.coerce
    .number()
    .min(0, 'عدد الأجزاء لا يمكن أن يقل عن 0')
    .max(30, 'عدد الأجزاء لا يمكن أن يزيد عن 30 جزءاً'),
  currentProgressSurah: z.string().optional().default('سورة الفاتحة'),
  currentProgressAyah: z.coerce.number().min(1).optional().default(1),
  currentProgressJuz: z.coerce.number().min(1).max(30).optional().default(1),
  emergencyPhone: z.string().optional().default(''),
  address: z.string().optional().default(''),
  notes: z.string().optional().default(''),
});

export type EnrollStudentFormValues = z.infer<typeof enrollStudentSchema>;

export const editStudentSchema = z.object({
  name: z.string().min(2, 'يرجى إدخال اسم الطالب').optional(),
  studentPin: z.string().regex(/^\d{4}$/, 'رمز الـ PIN يجب أن يتكون من 4 أرقام').optional().or(z.literal('')),
  halaqahId: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  gender: z.nativeEnum(StudentGender),
  birthDate: z.string().optional().nullable(),
  currentLevel: z.nativeEnum(StudentQuranLevel),
  memorizedJuzCount: z.coerce.number().min(0).max(30),
  currentProgressSurah: z.string().optional(),
  currentProgressAyah: z.coerce.number().min(1).optional(),
  currentProgressJuz: z.coerce.number().min(1).max(30).optional(),
  enrollmentStatus: z.nativeEnum(EnrollmentStatus),
  emergencyPhone: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
  transferReason: z.string().optional(),
});

export type EditStudentFormValues = z.infer<typeof editStudentSchema>;
