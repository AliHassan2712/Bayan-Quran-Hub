'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  RecitationSessionItem,
  RecitationType,
  RecitationRating,
  CreateRecitationPayload,
  RECITATION_TYPE_LABELS,
  RECITATION_RATING_LABELS,
} from '../types/recitation.types';
import { recitationService } from '../services/recitation.service';
import { studentService } from '@/features/students';
import { halaqahService } from '@/features/halaqat';
import { LiveRecitationModal, StudentOption, HalaqahOption } from '../components/LiveRecitationModal';
import { RecitationHistoryTable } from '../components/RecitationHistoryTable';
import { DeleteRecitationModal } from '../components/DeleteRecitationModal';
import { Button, Pagination, PaginationMeta } from '@/shared';
import { useAuthSession } from '@/features/auth';
import { UserRole } from '@/shared';
import {
  BookOpen,
  Plus,
  Filter,
  Sparkles,
  Award,
  CheckCircle2,
  Calendar,
  Users,
  Search,
  Flame,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';

export const RecitationsView: React.FC = () => {
  const { user } = useAuthSession();
  const isTeacher = user?.role === UserRole.TEACHER;

  const [sessions, setSessions] = useState<RecitationSessionItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    totalItems: 0,
    totalPages: 1,
    currentPage: 1,
    limit: 15,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // حالة عوامل التصفية
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedRating, setSelectedRating] = useState<string>('ALL');
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<string>('ALL');

  // حالة مساعدة لنافذة التسميع المباشر
  const [studentsList, setStudentsList] = useState<StudentOption[]>([]);
  const [halaqatList, setHalaqatList] = useState<HalaqahOption[]>([]);

  // النوافذ المنبثقة
  const [isLiveModalOpen, setIsLiveModalOpen] = useState<boolean>(false);
  const [sessionToDelete, setSessionToDelete] = useState<RecitationSessionItem | null>(null);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const canRecord =
    user?.role === UserRole.ADMIN ||
    user?.role === UserRole.SUPERVISOR ||
    user?.role === UserRole.TEACHER;

  // جلب البيانات المساعدة (الطلاب والحلقات)
  useEffect(() => {
    studentService
      .getStudents({ limit: 100 })
      .then((res) => {
        const mapped: StudentOption[] = (res.students || []).map((s) => ({
          id: s.id,
          name: s.user?.name || 'طالب',
          halaqahId:
            s.halaqah?.id ||
            (s as any).currentHalaqah?._id?.toString() ||
            (s as any).currentHalaqah?.id ||
            (typeof (s as any).currentHalaqah === 'string' ? (s as any).currentHalaqah : undefined),
          halaqahName: s.halaqah?.name || (s as any).currentHalaqah?.name,
          currentLevel: s.currentLevel,
          currentProgress: s.currentProgress,
        }));
        setStudentsList(mapped);
      })
      .catch((err) => console.error('Failed to load students for recitation modal:', err));

    halaqahService
      .getHalaqat({ limit: 100 })
      .then((res) => {
        const list = res.halaqat || res.items || [];
        setHalaqatList(list.map((h: any) => ({ id: h.id, name: h.name, level: h.level })));
      })
      .catch((err) => console.error('Failed to load halaqat for recitation modal:', err));
  }, []);

  // جلب جلسات التسميع
  const fetchSessions = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await recitationService.getRecitations({
        page: pagination.currentPage,
        limit: pagination.limit,
        sessionType: selectedType !== 'ALL' ? selectedType : undefined,
        rating: selectedRating !== 'ALL' ? selectedRating : undefined,
        halaqahId: selectedHalaqahId !== 'ALL' ? selectedHalaqahId : undefined,
      });
      setSessions(res.sessions);
      setPagination(res.pagination);
    } catch (err) {
      console.error('Failed to load recitations:', err);
    } finally {
      setIsLoading(false);
    }
  }, [pagination.currentPage, pagination.limit, selectedType, selectedRating, selectedHalaqahId]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // التصفية من جهة العميل حسب اسم الطالب أو المعلم
  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) return sessions;
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      const studentName = s.student?.name?.toLowerCase() || '';
      const teacherName = s.teacher?.name?.toLowerCase() || '';
      const surahName = `${s.fromSurah} ${s.toSurah}`.toLowerCase();
      return (
        studentName.includes(q) || teacherName.includes(q) || surahName.includes(q)
      );
    });
  }, [sessions, searchQuery]);

  const handleCreateSession = async (payload: CreateRecitationPayload) => {
    await recitationService.createRecitation(payload);
    setSuccessMessage('تم رصد وتوثيق جلسة التسميع بنجاح وتحديث مسار الطالب التلقائي');
    fetchSessions();
    setTimeout(() => setSuccessMessage(null), 3500);
  };

  const handleDeleteSession = async (id: string) => {
    await recitationService.deleteRecitation(id);
    setSuccessMessage('تم حذف جلسة التسميع بنجاح');
    fetchSessions();
    setTimeout(() => setSuccessMessage(null), 3500);
  };

  const handleResetFilters = () => {
    setSelectedType('ALL');
    setSelectedRating('ALL');
    setSelectedHalaqahId('ALL');
    setSearchQuery('');
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  };

  const hasActiveFilters =
    selectedType !== 'ALL' ||
    selectedRating !== 'ALL' ||
    selectedHalaqahId !== 'ALL' ||
    searchQuery.trim() !== '';

  // حسابات مؤشرات الأداء عبر الجلسات المحملة
  const totalMemorizationMistakes = sessions.reduce(
    (acc, s) => acc + (s.memorizationMistakes || 0),
    0
  );
  const totalTajweedMistakes = sessions.reduce(
    (acc, s) => acc + (s.tajweedMistakes || 0),
    0
  );
  const avgScore =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + (s.score || 0), 0) / sessions.length)
      : 100;

  return (
    <div className="space-y-6">
      {/* 1. الترويسة وإطلاق التسميع المباشر */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-bayan-olive mb-1">
            <span>{isTeacher ? 'شؤون حلقتي والتعليم' : 'العملية القرآنية'}</span>
            <span>/</span>
            <span>{isTeacher ? 'جلسات تسميع حلقتي' : 'جلسات التسميع وتصنيف الأخطاء'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-bayan-olive" />
            <span>{isTeacher ? 'جلسات تسميع طلاب حلقتي' : 'سجل التسميع اليومي وتصنيف الأخطاء'}</span>
            <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-bayan-olive-100 text-bayan-olive-900 border border-bayan-olive-200">
              {pagination.totalItems} جلسة مسجلة
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isTeacher
              ? `منظومة توثيق تلاوة طلاب ${user?.halaqahName || 'حلقتك القرآنية'} ورصد أخطاء الحفظ والتجويد والتنبيهات بدقة`
              : 'منظومة توثيق تلاوة الطلاب ورصد أخطاء الحفظ والتجويد والتنبيهات بدقة أكاديمية'}
          </p>
        </div>

        {canRecord && (
          <button
            type="button"
            onClick={() => setIsLiveModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white font-black text-xs shadow-md border border-[#143725] inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 ml-1" />
            <span>رصد جلسة تسميع مباشرة</span>
          </button>
        )}
      </div>

      {/* إشعار النجاح */}
      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 shadow-2xs animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* 2. بطاقات ملخص مؤشرات الأداء الرئيسية العلوية */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* البطاقة 1: الإجمالي */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500">إجمالي الجلسات</span>
            <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-900 flex items-center justify-center border border-bayan-olive-100">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 font-mono tracking-tight">
            {pagination.totalItems}
          </div>
          <div className="text-[11px] font-bold text-slate-400">سجل التسميع المعتمد</div>
        </div>

        {/* البطاقة 2: متوسط الدرجات */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500">متوسط الدرجات</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-950 font-mono tracking-tight">
            {avgScore}%
          </div>
          <div className="text-[11px] font-bold text-emerald-700/80">معدل الإتقان العام</div>
        </div>

        {/* البطاقة 3: أخطاء الحفظ */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500">أخطاء الحفظ المرصودة</span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center border border-rose-100">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-rose-950 font-mono tracking-tight">
            {totalMemorizationMistakes}
          </div>
          <div className="text-[11px] font-bold text-rose-700/80">نسيان وتوقف وتردد</div>
        </div>

        {/* البطاقة 4: أخطاء التجويد */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500">أخطاء التجويد المرصودة</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-100">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-950 font-mono tracking-tight">
            {totalTajweedMistakes}
          </div>
          <div className="text-[11px] font-bold text-amber-700/80">مخارج، مدود، غنن</div>
        </div>
      </div>

      {/* 3. شريط عوامل التصفية */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* حقل البحث */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="البحث باسم الطالب، السورة، أو المحفّظ..."
              className="w-full text-xs font-bold bg-slate-50/80 border border-slate-200 rounded-xl pr-9 pl-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-bayan-olive/30 focus:bg-white transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            )}
          </div>

          {/* قوائم التصفية المنسدلة */}
          <div className="flex flex-wrap items-center gap-2">
            {/* الحلقة (للمشرفين والمديرين فقط) */}
            {!isTeacher && (
              <select
                value={selectedHalaqahId}
                onChange={(e) => {
                  setSelectedHalaqahId(e.target.value);
                  setPagination((prev) => ({ ...prev, currentPage: 1 }));
                }}
                className="text-xs font-bold bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1C4B33] cursor-pointer"
              >
                <option value="ALL">كل الحلقات</option>
                {halaqatList.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            )}

            {/* نوع الجلسة */}
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setPagination((prev) => ({ ...prev, currentPage: 1 }));
              }}
              className="text-xs font-bold bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1C4B33] cursor-pointer"
            >
              <option value="ALL">كل أنواع التسميع</option>
              {Object.values(RecitationType).map((t) => (
                <option key={t} value={t}>
                  {RECITATION_TYPE_LABELS[t]}
                </option>
              ))}
            </select>

            {/* التقييم */}
            <select
              value={selectedRating}
              onChange={(e) => {
                setSelectedRating(e.target.value);
                setPagination((prev) => ({ ...prev, currentPage: 1 }));
              }}
              className="text-xs font-bold bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1C4B33] cursor-pointer"
            >
              <option value="ALL">كل التقديرات</option>
              {Object.values(RecitationRating).map((r) => (
                <option key={r} value={r}>
                  {RECITATION_RATING_LABELS[r]}
                </option>
              ))}
            </select>

            {/* إعادة تعيين المرشحات */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-extrabold text-slate-800 hover:text-black flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 border border-slate-300 transition-colors cursor-pointer"
                title="إعادة ضبط الفلاتر"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-700" />
                <span>إعادة ضبط</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. جدول السجل الرئيسي */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
        <RecitationHistoryTable
          sessions={filteredSessions}
          isLoading={isLoading}
          onDelete={canRecord ? (s) => setSessionToDelete(s) : undefined}
        />

        {pagination.totalItems > pagination.limit && (
          <div className="pt-4 border-t border-slate-100 flex justify-center">
            <Pagination
              pagination={pagination}
              onPageChange={(p) => setPagination((prev) => ({ ...prev, currentPage: p }))}
              itemName="جلسة تسميع"
            />
          </div>
        )}
      </div>

      {/* 5. النوافذ المنبثقة */}
      {isLiveModalOpen && (
        <LiveRecitationModal
          isOpen={isLiveModalOpen}
          onClose={() => setIsLiveModalOpen(false)}
          onSuccess={handleCreateSession}
          studentsList={studentsList}
          halaqatList={halaqatList}
          preselectedHalaqahId={isTeacher && user?.halaqahId ? user.halaqahId : undefined}
        />
      )}

      {sessionToDelete && (
        <DeleteRecitationModal
          session={sessionToDelete}
          isOpen={!!sessionToDelete}
          onClose={() => setSessionToDelete(null)}
          onConfirm={handleDeleteSession}
        />
      )}
    </div>
  );
};
