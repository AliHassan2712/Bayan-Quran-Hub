'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createUserSchema, CreateUserFormData } from '../schemas/user.schema';
import { userService } from '../services/user.service';
import { Modal, Input, Button, UserRole, ROLE_LABELS } from '@/shared';
import { AlertCircle } from 'lucide-react';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (userName: string, role: UserRole) => void;
}

export const CreateUserModal: React.FC<CreateUserModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: '',
      email: '',
      password: 'Bayan@123456',
      role: UserRole.STUDENT,
      phone: '',
    },
  });

  const onSubmit = async (data: CreateUserFormData) => {
    clearErrors('root');
    try {
      const createdUser = await userService.createUser(data);
      reset();
      onSuccess(createdUser.name, createdUser.role);
      onClose();
    } catch (err: any) {
      setError('root', {
        type: 'server',
        message: err.message || 'فشل إنشاء الحساب، يرجى المحاولة مرة أخرى',
      });
    }
  };

  const handleClose = () => {
    reset();
    clearErrors();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="إضافة مستخدم جديد للمركز (تسجيل مغلق)"
      description="إنشاء حساب معتمد لأحد منسوبي المركز أو الطلاب مع تعيين الصلاحية"
      maxWidth="md"
    >
      {errors.root?.message && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2 animate-in fade-in"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errors.root.message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
        <Input
          label="الاسم الكامل"
          placeholder="مثال: عبد الرحمن محمد"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="البريد الإلكتروني"
          type="email"
          dir="ltr"
          placeholder="user@bayan.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            الدور والصلاحية
          </label>
          <select
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-bayan-olive-700 focus:outline-none focus:ring-2 focus:ring-bayan-olive-700/20 text-right"
            {...register('role')}
          >
            {Object.values(UserRole).map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
          {errors.role && (
            <p className="mt-1 text-xs text-red-600 font-medium leading-tight">
              {errors.role.message}
            </p>
          )}
        </div>

        <Input
          label="رقم الهاتف (اختياري)"
          type="tel"
          dir="ltr"
          placeholder="0599000000"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <Input
          label="كلمة المرور الأولية"
          type="text"
          dir="ltr"
          helperText="يستطيع العضو تغيير كلمة المرور عند أول تسجيل دخول"
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-slate-100 mt-5">
          <Button type="button" variant="outline" size="sm" onClick={handleClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
            حفظ وإصدار الحساب
          </Button>
        </div>
      </form>
    </Modal>
  );
};
