import { z } from 'zod';
import { UserRole } from '@/shared';

export const createUserSchema = z
  .object({
    name: z.string().min(3, 'الاسم يجب أن لا يقل عن 3 أحرف'),
    role: z.nativeEnum(UserRole, { errorMap: () => ({ message: 'يرجى اختيار دور صالح' }) }),
    email: z.string().optional().or(z.literal('')),
    password: z.string().optional().or(z.literal('')),
    studentPin: z.string().optional().or(z.literal('')),
    parentId: z.string().optional().or(z.literal('')),
    phone: z.string().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.role === UserRole.STUDENT) {
      if (data.studentPin && data.studentPin.trim() !== '' && !/^\d{4}$/.test(data.studentPin.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['studentPin'],
          message: 'رمز الدخول (PIN) يجب أن يتكون من 4 أرقام عددية فقط (مثال: 1234)',
        });
      }
      if (data.email && data.email.trim() !== '') {
        const emailValidation = z.string().email().safeParse(data.email.trim());
        if (!emailValidation.success) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['email'],
            message: 'صيغة البريد الإلكتروني غير صحيحة',
          });
        }
      }
    } else {
      // For Staff, Supervisors, Teachers, Accountants, Parents
      if (!data.email || data.email.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['email'],
          message: 'البريد الإلكتروني مطلوب لكادر المركز وأولياء الأمور',
        });
      } else {
        const emailValidation = z.string().email().safeParse(data.email.trim());
        if (!emailValidation.success) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['email'],
            message: 'صيغة البريد الإلكتروني غير صحيحة',
          });
        }
      }

      if (!data.password || data.password.length < 6) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['password'],
          message: 'كلمة المرور يجب أن لا تقل عن 6 أحرف',
        });
      }
    }
  });

export type CreateUserFormData = z.infer<typeof createUserSchema>;
