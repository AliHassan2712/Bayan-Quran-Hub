/**
 * Core User Roles supported across the Bayan Quran Hub ecosystem
 */
export enum UserRole {
  ADMIN = 'ADMIN',
  SUPERVISOR = 'SUPERVISOR',
  TEACHER = 'TEACHER',
  STUDENT = 'STUDENT',
  PARENT = 'PARENT',
  REGISTRAR = 'REGISTRAR',
  ACCOUNTANT = 'ACCOUNTANT',
}

/**
 * Human-readable Arabic labels for each role
 */
export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'مدير المركز (Admin)',
  [UserRole.SUPERVISOR]: 'مشرف تعليمي (Supervisor)',
  [UserRole.TEACHER]: 'مدرس / محفّظ (Teacher)',
  [UserRole.STUDENT]: 'طالب (Student)',
  [UserRole.PARENT]: 'ولي أمر (Parent)',
  [UserRole.REGISTRAR]: 'مسجل وشؤون طلاب (Registrar)',
  [UserRole.ACCOUNTANT]: 'محاسب مالي (Accountant)',
};

/**
 * Visual styling theme for badges according to role
 */
export const ROLE_BADGE_VARIANTS: Record<
  UserRole,
  { bg: string; text: string; border: string }
> = {
  [UserRole.ADMIN]: {
    bg: 'bg-bayan-olive-900',
    text: 'text-white',
    border: 'border-bayan-olive-950',
  },
  [UserRole.SUPERVISOR]: {
    bg: 'bg-bayan-olive-100',
    text: 'text-bayan-olive-900',
    border: 'border-bayan-olive-300',
  },
  [UserRole.TEACHER]: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
  },
  [UserRole.STUDENT]: {
    bg: 'bg-bayan-gold-50',
    text: 'text-bayan-gold-900',
    border: 'border-bayan-gold-300',
  },
  [UserRole.PARENT]: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
  },
  [UserRole.REGISTRAR]: {
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-300',
  },
  [UserRole.ACCOUNTANT]: {
    bg: 'bg-teal-50',
    text: 'text-teal-800',
    border: 'border-teal-200',
  },
};
