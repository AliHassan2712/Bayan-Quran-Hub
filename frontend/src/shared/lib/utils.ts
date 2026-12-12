import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * أداة مساعدة قياسية لدمج فئات Tailwind CSS بأمان ودون تعارضات
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * تنسيق الأرقام وفق الإعدادات المحلية العربية
 */
export function formatArabicNumber(num: number): string {
  return new Intl.NumberFormat('ar-SA').format(num);
}

/**
 * تنسيق التاريخ بالصيغة العربية القياسية
 */
export function formatArabicDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}
