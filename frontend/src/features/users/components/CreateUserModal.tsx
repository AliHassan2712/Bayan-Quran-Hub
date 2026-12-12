'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createUserSchema, CreateUserFormData } from '../schemas/user.schema';
import { userService } from '../services/user.service';
import { Modal, Input, Button, UserRole } from '@/shared';
import Link from 'next/link';
import {
  UserPlus,
  Eye,
  EyeOff,
  AlertCircle,
  Users,
  ShieldCheck,
  Briefcase,
  BookOpen,
  Calculator,
  UserCheck,
  GraduationCap,
  ArrowLeft,
} from 'lucide-react';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (userName: string, role: UserRole) => void;
}

// أدوار الموظفين وأولياء الأمور المتاحة (تُدار شؤون الطلاب حصريًا من قسم شؤون الطلاب)
const STAFF_ROLES: UserRole[] = [
  UserRole.TEACHER,
  UserRole.PARENT,
  UserRole.SUPERVISOR,
  UserRole.REGISTRAR,
  UserRole.ACCOUNTANT,
  UserRole.ADMIN,
];

const ROLE_CONFIG: Record<
  UserRole,
  {
    icon: React.ComponentType<{ className?: string }>;
    tag: string;
    description: string;
    badgeColor: string;
  }
> = {
  [UserRole.TEACHER]: {
    icon: BookOpen,
    tag: 'معلم حلقة',
    description: 'تسجيل التسميع والحضور والخطط',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  [UserRole.PARENT]: {
    icon: Users,
    tag: 'ولي أمر',
    description: 'متابعة إنجازات وحضور الأبناء',
    badgeColor: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  [UserRole.SUPERVISOR]: {
    icon: ShieldCheck,
    tag: 'مشرف تعليمي',
    description: 'متابعة أداء المعلمين والتقارير',
    badgeColor: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  [UserRole.ACCOUNTANT]: {
    icon: Calculator,
    tag: 'محاسب مالي',
    description: 'إدارة الرسوم والاشتراكات المالية',
    badgeColor: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  [UserRole.REGISTRAR]: {
    icon: UserCheck,
    tag: 'مسجل عام',
    description: 'إدارة تسجيل وقبول الطلاب',
    badgeColor: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  [UserRole.ADMIN]: {
    icon: Briefcase,
    tag: 'مدير النظام',
    description: 'صلاحيات كاملة لإدارة المركز',
    badgeColor: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  [UserRole.STUDENT]: {
    icon: GraduationCap,
    tag: 'طالب قرآني',
    description: 'يتم تسجيله في شؤون الطلاب',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
};

export const CreateUserModal: React.FC<CreateUserModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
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
      role: UserRole.TEACHER,
      phone: '',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (data: CreateUserFormData) => {
    clearErrors('root');
    try {
      const payload: CreateUserFormData = {
        name: data.name.trim(),
        email: data.email?.trim().toLowerCase() || '',
        password: data.password || 'Bayan@123456',
        role: data.role,
        phone: data.phone?.trim() || undefined,
      };

      const createdUser = await userService.createUser(payload);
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="إضافة حساب كادر أو ولي أمر جديد"
      description="إنشاء حساب معتمد للمشايخ، المشرفين، الإدارة، أو أولياء الأمور وتحديد صلاحياتهم."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* إشعار خاص بالطلاب */}
        <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex items-center justify-between text-xs text-emerald-900">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-bayan-olive shrink-0" />
            <span>تريد تسجيل طالب جديد بالـ PIN والحلقة؟</span>
          </div>
          <Link
            href="/dashboard/students"
            onClick={onClose}
            className="inline-flex items-center gap-1 font-bold text-bayan-olive hover:underline"
          >
            <span>شؤون الطلاب</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* خطأ من الخادم */}
        {errors.root && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errors.root.message}</span>
          </div>
        )}

        {/* 1. شبكة اختيار الدور */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700">
            الدور الوظيفي / الصلاحية <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {STAFF_ROLES.map((r) => {
              const cfg = ROLE_CONFIG[r];
              const Icon = cfg.icon;
              const isSelected = selectedRole === r;

              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setValue('role', r, { shouldValidate: true })}
                  className={`p-3 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'border-bayan-olive bg-bayan-olive/5 shadow-xs ring-2 ring-bayan-olive/20'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        isSelected
                          ? 'bg-bayan-olive text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-bayan-olive" />
                    )}
                  </div>

                  <div>
                    <span className="font-bold text-xs text-slate-900 block">
                      {cfg.tag}
                    </span>
                    <span className="text-[10px] text-slate-500 line-clamp-1 block mt-0.5">
                      {cfg.description}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. المعلومات الشخصية ومعلومات الحساب */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <Input
            label="الاسم الكامل"
            placeholder="مثال: الشيخ عبدالرحمن خالد"
            error={errors.name?.message}
            required
            {...register('name')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="البريد الإلكتروني"
              type="email"
              placeholder="user@bayan.com"
              error={errors.email?.message}
              required
              {...register('email')}
            />

            <Input
              label="رقم الهاتف (اختياري)"
              placeholder="059xxxxxxx"
              error={errors.phone?.message}
              {...register('phone')}
            />
          </div>

          {/* كلمة المرور مع زر الإظهار والإخفاء */}
          <div className="relative">
            <Input
              label="كلمة المرور المؤقتة"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              error={errors.password?.message}
              helperText="سيُطلب من المستخدم تغيير كلمة المرور عند أول تسجيل دخول"
              required
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute left-3 top-8.5 text-slate-400 hover:text-slate-600 transition-colors p-1"
              aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* أزرار إجراءات النافذة */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            إلغاء
          </Button>

          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
          >
            إنشاء الحساب الآن
          </Button>
        </div>
      </form>
    </Modal>
  );
};
