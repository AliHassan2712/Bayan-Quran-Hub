import { z } from 'zod';
import { UserRole } from '@/shared';

export const createUserSchema = z.object({
  name: z.string().min(3, 'الاسم يجب أن لا يقل عن 3 أحرف'),
  email: z.string().min(1, 'البريد الإلكتروني مطلوب').email('صيغة البريد الإلكتروني غير صحيحة'),
  password: z.string().min(6, 'كلمة المرور يجب أن لا تقل عن 6 أحرف'),
  role: z.nativeEnum(UserRole, { errorMap: () => ({ message: 'يرجى اختيار دور صالح' }) }),
  phone: z.string().optional(),
});

export type CreateUserFormData = z.infer<typeof createUserSchema>;
