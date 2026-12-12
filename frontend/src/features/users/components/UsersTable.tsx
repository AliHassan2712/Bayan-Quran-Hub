'use client';

import React from 'react';
import Link from 'next/link';
import { ManagedUser, RoleCounts } from '../types/user.types';
import {
  ROLE_LABELS,
  ROLE_BADGE_VARIANTS,
  UserRole,
  Pagination,
  SearchBar,
  FilterTabs,
  PaginationMeta,
} from '@/shared';
import {
  CheckCircle2,
  XCircle,
  Users,
  Shield,
  UserCheck,
  UserX,
  Pencil,
  Trash2,
  Eye,
} from 'lucide-react';

interface UsersTableProps {
  users: ManagedUser[];
  pagination: PaginationMeta;
  counts?: RoleCounts;
  isLoading: boolean;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedRole: string;
  onRoleChange: (role: string) => void;
  onPageChange: (page: number) => void;
  onToggleStatus?: (userId: string) => void;
  onEdit?: (user: ManagedUser) => void;
  onDelete?: (user: ManagedUser) => void;
}

export const UsersTable: React.FC<UsersTableProps> = ({
  users,
  pagination,
  counts,
  isLoading,
  searchTerm,
  onSearchChange,
  selectedRole,
  onRoleChange,
  onPageChange,
  onToggleStatus,
  onEdit,
  onDelete,
}) => {
  const roleTabs = [
    { label: 'الكل (الكادر وأولياء الأمور)', value: 'ALL', count: counts?.ALL },
    { label: 'المعلمون', value: UserRole.TEACHER, count: counts?.[UserRole.TEACHER] },
    { label: 'المشرفون', value: UserRole.SUPERVISOR, count: counts?.[UserRole.SUPERVISOR] },
    { label: 'أولياء الأمور', value: UserRole.PARENT, count: counts?.[UserRole.PARENT] },
    { label: 'الإدارة', value: UserRole.ADMIN, count: counts?.[UserRole.ADMIN] },
    { label: 'المسجلون', value: UserRole.REGISTRAR, count: counts?.[UserRole.REGISTRAR] },
  ];

  return (
    <div className="space-y-5">
      {/* شريط أدوات البحث وتبويبات التصفية المشترك */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pt-1">
        <SearchBar
          value={searchTerm}
          onChange={onSearchChange}
          isLoading={isLoading}
          placeholder="بحث فوري بالاسم، البريد، أو الهاتف..."
        />

        <FilterTabs
          tabs={roleTabs}
          selected={selectedRole}
          onChange={onRoleChange}
        />
      </div>

      {/* عداد إحصائيات التصفية */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>
          عرض نتائج البحث:{' '}
          <strong className="text-slate-900 font-bold">{users.length}</strong> في الصفحة الحالية
          {(pagination.totalItems ?? pagination.totalUsers ?? 0) > 0 && (
            <>
              {' '}(من إجمالي <strong className="text-slate-900 font-bold">{pagination.totalItems ?? pagination.totalUsers}</strong> نتيجة مطابقة)
            </>
          )}
        </span>
      </div>

      {/* جدول المستخدمين الحديث */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/90 shadow-2xs bg-white relative">
        <table className="w-full text-right text-xs sm:text-sm">
          <thead>
            <tr className="bg-slate-50/80 text-slate-600 border-b border-slate-200 text-xs font-bold">
              <th className="py-4 px-4 font-bold">المستخدم</th>
              <th className="py-4 px-4 font-bold">البريد الإلكتروني</th>
              <th className="py-4 px-4 font-bold">الدور والصلاحية</th>
              <th className="py-4 px-4 font-bold">رقم الهاتف</th>
              <th className="py-4 px-4 font-bold">الحالة</th>
              {onToggleStatus && (
                <th className="py-4 px-4 font-bold text-center">الإجراء</th>
              )}
            </tr>
          </thead>

          <tbody
            className={`divide-y divide-slate-100 transition-opacity duration-200 ${
              isLoading ? 'opacity-50' : 'opacity-100'
            }`}
          >
            {users.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-16 text-center text-slate-500">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                      <Users className="w-6 h-6" />
                    </div>
                    <span className="font-bold text-slate-800 text-sm">
                      {searchTerm || selectedRole !== 'ALL'
                        ? 'لا توجد نتائج مطابقة لمعايير البحث المحددة'
                        : 'لا يوجد مستخدمون مسجلون حالياً'}
                    </span>
                    <span className="text-xs text-slate-400">
                      {searchTerm || selectedRole !== 'ALL'
                        ? 'جرّب البحث باسم أو بريد آخر أو إعادة ضبط الفلاتر'
                        : 'استخدم زر "إضافة مستخدم جديد" لإصدار أول حساب'}
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const roleStyle = ROLE_BADGE_VARIANTS[u.role] || {
                  bg: 'bg-slate-100',
                  text: 'text-slate-800',
                  border: 'border-slate-300',
                };

                return (
                  <tr
                    key={u.id}
                    className="hover:bg-slate-50/60 transition-colors group"
                  >
                    {/* اسم المستخدم + الصورة الرمزية */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/dashboard/users/${u.id}`}
                          className="w-10 h-10 rounded-xl bg-bayan-olive-50 text-bayan-olive-900 font-extrabold flex items-center justify-center text-sm shrink-0 border border-bayan-olive-200/60 shadow-2xs hover:bg-bayan-olive-100 transition-colors"
                        >
                          {u.name.charAt(0)}
                        </Link>
                        <div>
                          <Link
                            href={`/dashboard/users/${u.id}`}
                            className="font-extrabold text-slate-900 text-sm hover:text-bayan-olive-700 transition-colors block"
                          >
                            {u.name}
                          </Link>
                          <div className="text-xs text-slate-400 font-mono">
                            ID: {u.id.slice(-6)}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* البريد الإلكتروني / رمز دخول الطالب (PIN) */}
                    <td className="py-3.5 px-4 text-xs" dir="ltr">
                      {u.role === UserRole.STUDENT && u.studentPin ? (
                        <div className="flex flex-col gap-1 items-start">
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-black text-emerald-900 bg-emerald-100 px-2.5 py-0.5 rounded-lg border border-emerald-300 shadow-2xs">
                            PIN: {u.studentPin}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono truncate max-w-[140px]" title={u.email}>
                            {u.email}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-600 font-mono text-xs">{u.email}</span>
                      )}
                    </td>

                    {/* شارة الدور */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border ${roleStyle.bg} ${roleStyle.text} ${roleStyle.border}`}
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>{ROLE_LABELS[u.role] || u.role}</span>
                      </span>
                    </td>

                    {/* رقم الهاتف */}
                    <td className="py-3.5 px-4 text-slate-600 font-mono text-xs" dir="ltr">
                      {u.phone || '—'}
                    </td>

                    {/* الحالة */}
                    <td className="py-3.5 px-4">
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>نشط</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>معطل</span>
                        </span>
                      )}
                    </td>

                    {/* أزرار الإجراءات */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {/* رابط عرض التفاصيل */}
                        <Link
                          href={`/dashboard/users/${u.id}`}
                          title="عرض ملف المستخدم والتفاصيل"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-bayan-olive-900 hover:bg-slate-100 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>

                        {/* زر التعديل */}
                        {onEdit && (
                          <button
                            onClick={() => onEdit(u)}
                            title="تعديل بيانات المستخدم"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-bayan-olive-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}

                        {/* زر تبديل الحالة */}
                        {onToggleStatus && (
                          <button
                            onClick={() => onToggleStatus(u.id)}
                            title={u.isActive ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              u.isActive
                                ? 'text-slate-400 hover:text-amber-700 hover:bg-amber-50'
                                : 'text-slate-400 hover:text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {u.isActive ? (
                              <UserX className="w-4 h-4" />
                            ) : (
                              <UserCheck className="w-4 h-4" />
                            )}
                          </button>
                        )}

                        {/* زر الحذف */}
                        {onDelete && (
                          <button
                            onClick={() => onDelete(u)}
                            title="حذف الحساب نهائياً"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* مكون ترقيم الصفحات المشترك القابل لإعادة الاستخدام */}
      <Pagination
        pagination={pagination}
        onPageChange={onPageChange}
        isLoading={isLoading}
        itemName="مستخدم"
      />
    </div>
  );
};
