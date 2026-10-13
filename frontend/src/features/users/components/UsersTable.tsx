'use client';

import React from 'react';
import { ManagedUser } from '../types/user.types';
import { Badge, ROLE_LABELS, ROLE_BADGE_VARIANTS } from '@/shared';
import { CheckCircle2, XCircle, Users, Loader2 } from 'lucide-react';

interface UsersTableProps {
  users: ManagedUser[];
  isLoading: boolean;
  onToggleStatus?: (userId: string) => void;
}

export const UsersTable: React.FC<UsersTableProps> = ({
  users,
  isLoading,
  onToggleStatus,
}) => {
  if (isLoading) {
    return (
      <div className="py-12 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-bayan-olive-800" />
        <span>جاري تحميل بيانات المستخدمين...</span>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="py-12 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2 border border-dashed border-slate-200 rounded-xl">
        <Users className="w-8 h-8 text-slate-300" />
        <span className="font-semibold text-slate-700">لا يوجد مستخدمون مسجلون حالياً</span>
        <span className="text-slate-400">استخدم زر "إضافة مستخدم جديد" لإصدار أول حساب</span>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90">
      <table className="w-full text-right text-xs">
        <thead>
          <tr className="bg-slate-50/90 text-slate-700 border-b border-slate-200">
            <th className="py-3.5 px-4 font-bold">الاسم</th>
            <th className="py-3.5 px-4 font-bold">البريد الإلكتروني</th>
            <th className="py-3.5 px-4 font-bold">الدور والصلاحية</th>
            <th className="py-3.5 px-4 font-bold">رقم الهاتف</th>
            <th className="py-3.5 px-4 font-bold">الحالة</th>
            {onToggleStatus && <th className="py-3.5 px-4 font-bold text-center">الإجراء</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {users.map((u) => {
            const roleStyle = ROLE_BADGE_VARIANTS[u.role] || {
              bg: 'bg-slate-100',
              text: 'text-slate-800',
              border: 'border-slate-300',
            };

            return (
              <tr key={u.id} className="hover:bg-bayan-ivory/50 transition-colors">
                <td className="py-3.5 px-4 font-bold text-slate-900">{u.name}</td>
                <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]" dir="ltr">
                  {u.email}
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${roleStyle.bg} ${roleStyle.text} ${roleStyle.border}`}
                  >
                    {ROLE_LABELS[u.role] || u.role}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-slate-600" dir="ltr">
                  {u.phone || '—'}
                </td>
                <td className="py-3.5 px-4">
                  {u.isActive ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" /> نشط
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200">
                      <XCircle className="w-3 h-3" /> معطل
                    </span>
                  )}
                </td>
                {onToggleStatus && (
                  <td className="py-3.5 px-4 text-center">
                    <button
                      onClick={() => onToggleStatus(u.id)}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-800 underline underline-offset-2"
                    >
                      {u.isActive ? 'تعطيل' : 'تفعيل'}
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
