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
  Award,
  Sparkles,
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
    // Search & Filter
    searchTerm,
    setSearchTerm,
    selectedGender,
    setSelectedGender,
    setPage,
    // View Switcher
    viewMode,
    setViewMode,
    // Modals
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

  // If user is a teacher, redirect directly to their halaqah details page!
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
        <Loader2 className="w-9 h-9 animate-spin text-bayan-olive-900 mb-3" />
        <p className="text-sm font-black text-slate-800">
          جاري نقلك مباشرة إلى تفاصيل حلقتك القرآنية...
        </p>
      </div>
    );
  }

  // Gender tabs: Boys, Girls, All (in alignment with Gaza Quran centers reality)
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
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-bayan-olive-900" />
            <span>إدارة الحلقات والجداول القرآنية</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            تنظيم الحلقات، توزيع المشايخ المحفّظين، إدارة القاعات، ومتابعة الطاقة الاستيعابية
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-bayan-olive-900 hover:bg-bayan-olive-950 text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 text-bayan-gold-400" />
            <span>افتتاح حلقة جديدة</span>
          </button>
        )}
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold flex items-center gap-2.5 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold flex items-center gap-2.5 animate-in fade-in">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 2. Top 4 KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">إجمالي الحلقات</span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 font-sans tracking-tight">
            {totalCount}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">الحلقات النشطة</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-700 font-sans tracking-tight">
            {activeCount}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">حلقات البنين (ذكور)</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-blue-800 font-sans tracking-tight">
            {maleCount}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">حلقات البنات (إناث)</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-800 font-sans tracking-tight">
            {femaleCount}
          </div>
        </div>
      </div>

      {/* 3. Toolbar: Search, Gender Tabs (Boys/Girls), and View Switcher */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Universal SearchBar */}
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            isLoading={isLoading}
            placeholder="بحث باسم الحلقة، القاعة، أو الوصف..."
          />

          <div className="flex items-center justify-between lg:justify-end gap-3">
            {/* Universal FilterTabs for Boys / Girls */}
            <FilterTabs
              tabs={genderTabs}
              selected={selectedGender}
              onChange={setSelectedGender}
            />

            {/* View Mode Toggle */}
            <div className="hidden sm:flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="عرض بطاقات"
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-bayan-olive-900 shadow-2xs font-bold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title="عرض جدول"
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-bayan-olive-900 shadow-2xs font-bold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 4. Active View Content */}
        {viewMode === 'grid' ? (
          <HalaqatGrid
            halaqat={halaqat}
            isLoading={isLoading}
            onEdit={canManage ? openEditModal : undefined}
            onDelete={isAdmin ? openDeleteModal : undefined}
            canManage={canManage}
            searchTerm={searchTerm}
            selectedGender={selectedGender}
          />
        ) : (
          <HalaqatTable
            halaqat={halaqat}
            isLoading={isLoading}
            onEdit={canManage ? openEditModal : undefined}
            onDelete={isAdmin ? openDeleteModal : undefined}
            canManage={canManage}
          />
        )}

        {/* 5. Universal Pagination */}
        <Pagination
          pagination={pagination}
          onPageChange={setPage}
          isLoading={isLoading}
          itemName="حلقة قرآنية"
        />
      </div>

      {/* Modals */}
      <CreateHalaqahModal
        isOpen={isCreateModalOpen}
        onClose={closeCreateModal}
        onSuccess={onCreateHalaqah}
        teachers={teachers}
        teacherAssignments={teacherAssignments}
      />

      <EditHalaqahModal
        halaqah={halaqahToEdit}
        isOpen={!!halaqahToEdit}
        onClose={closeEditModal}
        onUpdate={onUpdateHalaqah}
        teachers={teachers}
        teacherAssignments={teacherAssignments}
      />

      <DeleteHalaqahModal
        halaqah={halaqahToDelete}
        isOpen={!!halaqahToDelete}
        onClose={closeDeleteModal}
        onConfirm={onDeleteHalaqah}
      />
    </div>
  );
};
