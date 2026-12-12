'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  HalaqahGender,
  HALAQAH_GENDER_LABELS,
} from '../types/halaqah.types';
import { useHalaqatManagement } from '../hooks/useHalaqatManagement';
import { HalaqatGrid } from '../components/HalaqatGrid';
import { HalaqatTable } from '../components/HalaqatTable';
import { CreateHalaqahModal } from '../components/CreateHalaqahModal';
import { EditHalaqahModal } from '../components/EditHalaqahModal';
import { DeleteHalaqahModal } from '../components/DeleteHalaqahModal';
import { useAuthSession } from '@/features/auth';
import {
  UserRole,
  SearchBar,
  FilterTabs,
  Pagination,
} from '@/shared';
import {
  BookOpen,
  Plus,
  LayoutGrid,
  List,
  CheckCircle2,
  AlertCircle,
  Users,
  Loader2,
} from 'lucide-react';

export const HalaqatView: React.FC = () => {
  const router = useRouter();
  const { user } = useAuthSession();
  const isAdmin = user?.role === UserRole.ADMIN;
  const canManage =
    user?.role === UserRole.ADMIN || user?.role === UserRole.REGISTRAR;
  const isTeacher = user?.role === UserRole.TEACHER;

  const {
    halaqat,
    pagination,
    metrics,
    teachers,
    teacherAssignments,
    isLoading,
    errorMessage,
    successMessage,
    // البحث والتصفية
    searchTerm,
    setSearchTerm,
    selectedGender,
    setSelectedGender,
    setPage,
    // مبدّل طريقة العرض
    viewMode,
    setViewMode,
    // النوافذ المنبثقة
    isCreateModalOpen,
    openCreateModal,
    closeCreateModal,
    onCreateHalaqah,
    halaqahToEdit,
    openEditModal,
    closeEditModal,
    onUpdateHalaqah,
    halaqahToDelete,
    openDeleteModal,
    closeDeleteModal,
    onDeleteHalaqah,
  } = useHalaqatManagement(true);

  // إذا كان المستخدم معلماً، يتم توجيهه مباشرة إلى صفحة تفاصيل حلقته!
  useEffect(() => {
    if (isTeacher) {
      if (user?.halaqahId) {
        router.replace(`/dashboard/halaqat/${user.halaqahId}`);
      } else if (halaqat.length > 0) {
        router.replace(`/dashboard/halaqat/${halaqat[0].id}`);
      }
    }
  }, [isTeacher, user?.halaqahId, halaqat, router]);

  if (isTeacher) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-bayan-olive mb-3" />
        <p className="text-xs font-bold text-slate-700">
          جاري نقلك مباشرة إلى تفاصيل حلقتك القرآنية...
        </p>
      </div>
    );
  }

  // تبويبات الجنس: البنين، البنات، الكل
  const genderTabs = [
    { label: 'كافة الحلقات', value: 'ALL', count: metrics?.totalHalaqat },
    {
      label: 'حلقات البنين (ذكور)',
      value: HalaqahGender.MALE,
      count: metrics?.maleHalaqat,
    },
    {
      label: 'حلقات البنات (إناث)',
      value: HalaqahGender.FEMALE,
      count: metrics?.femaleHalaqat,
    },
  ];

  const totalCount = metrics?.totalHalaqat ?? pagination.totalItems;
  const activeCount = metrics?.activeHalaqat ?? 0;
  const maleCount = metrics?.maleHalaqat ?? halaqat.filter((h) => h.gender === HalaqahGender.MALE).length;
  const femaleCount = metrics?.femaleHalaqat ?? halaqat.filter((h) => h.gender === HalaqahGender.FEMALE).length;

  return (
    <div className="space-y-6">
      {/* 1. الترويسة */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/70 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-bayan-olive/8 text-bayan-olive flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <span>إدارة الحلقات والجداول القرآنية</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 mr-11">
            تنظيم الحلقات، توزيع المشايخ المحفّظين، إدارة القاعات، ومتابعة الطاقة الاستيعابية.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-bayan-olive text-white rounded-xl text-xs sm:text-sm font-bold hover:bg-bayan-olive-900 active:scale-[0.98] transition-all shadow-xs shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>افتتاح حلقة جديدة</span>
          </button>
        )}
      </div>

      {/* الإشعارات */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-800 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200/70 text-rose-800 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 2. مؤشرات الأداء الأربعة في الأعلى (صف تنفيذي هادئ) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 shadow-xs space-y-2 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>إجمالي الحلقات</span>
            <BookOpen className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
            {totalCount}
          </div>
          <p className="text-xs text-slate-400">حلقات مسجلة بالمركز</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 shadow-xs space-y-2 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>الحلقات النشطة</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
            {activeCount}
          </div>
          <p className="text-xs text-slate-400">جلسات تلاوة قائمة</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 shadow-xs space-y-2 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>حلقات البنين (ذكور)</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
            {maleCount}
          </div>
          <p className="text-xs text-slate-400">حلقات الذكور</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 shadow-xs space-y-2 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>حلقات البنات (إناث)</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
            {femaleCount}
          </div>
          <p className="text-xs text-slate-400">حلقات الإناث</p>
        </div>
      </div>

      {/* 3. شريط الأدوات: البحث وتبويبات الجنس ومبدّل العرض */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-xs space-y-4">
        {/* تبويبات التصفية العامة للبنين والبنات */}
        <FilterTabs
          tabs={genderTabs}
          selected={selectedGender}
          onChange={setSelectedGender}
        />

        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pt-3 border-t border-slate-100">
          {/* شريط البحث العام */}
          <div className="w-full lg:max-w-md">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              isLoading={isLoading}
              placeholder="بحث باسم الحلقة، القاعة، أو الوصف..."
            />
          </div>

          {/* تبديل وضع العرض */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60 self-end lg:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="عرض جدول"
              aria-label="عرض جدول"
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                viewMode === 'table'
                  ? 'bg-white text-bayan-olive shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <List className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="عرض بطاقات"
              aria-label="عرض بطاقات"
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                viewMode === 'grid'
                  ? 'bg-white text-bayan-olive shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. المحتوى الرئيسي: شبكة مقابل جدول مقابل حالة الفراغ */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-xs space-y-4 animate-pulse"
            >
              <div className="h-4 bg-slate-100 rounded-md w-1/3" />
              <div className="h-5 bg-slate-100 rounded-md w-3/4" />
              <div className="h-3 bg-slate-100 rounded-md w-1/2" />
              <div className="h-2 bg-slate-100 rounded-full w-full" />
            </div>
          ))}
        </div>
      ) : halaqat.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">لا توجد حلقات قرآنية مطابقة</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            جرّب تغيير كلمات البحث أو اختيار تبويب حلقات البنين أو البنات لإظهار الحلقات.
          </p>
          {(searchTerm || selectedGender !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedGender('ALL');
                setPage(1);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-bayan-olive bg-bayan-olive/8 hover:bg-bayan-olive/15 transition-all cursor-pointer mt-2"
            >
              <span>إعادة ضبط الفلاتر</span>
            </button>
          )}
        </div>
      ) : viewMode === 'table' ? (
        <HalaqatTable
          halaqat={halaqat}
          isLoading={isLoading}
          onEdit={openEditModal}
          onDelete={openDeleteModal}
          canManage={canManage}
        />
      ) : (
        <HalaqatGrid
          halaqat={halaqat}
          isLoading={isLoading}
          onEdit={openEditModal}
          onDelete={openDeleteModal}
          canManage={canManage}
        />
      )}

      {/* 5. ترقيم الصفحات */}
      {pagination && (
        <div className="pt-2">
          <Pagination
            pagination={pagination}
            onPageChange={setPage}
            itemName="حلقة"
          />
        </div>
      )}

      {/* 6. النوافذ المنبثقة */}
      <CreateHalaqahModal
        isOpen={isCreateModalOpen}
        onClose={closeCreateModal}
        onSuccess={onCreateHalaqah}
        teachers={teachers}
        teacherAssignments={teacherAssignments}
      />

      {halaqahToEdit && (
        <EditHalaqahModal
          isOpen={!!halaqahToEdit}
          halaqah={halaqahToEdit}
          onClose={closeEditModal}
          onUpdate={onUpdateHalaqah}
          teachers={teachers}
          teacherAssignments={teacherAssignments}
        />
      )}

      {halaqahToDelete && (
        <DeleteHalaqahModal
          isOpen={!!halaqahToDelete}
          halaqah={halaqahToDelete}
          onClose={closeDeleteModal}
          onConfirm={onDeleteHalaqah}
        />
      )}
    </div>
  );
};
