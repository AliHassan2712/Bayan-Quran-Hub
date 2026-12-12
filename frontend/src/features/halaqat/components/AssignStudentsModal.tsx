'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Modal, Button, formatStudentQuranLevel, formatMemorizedCount } from '@/shared';
import { halaqahService } from '../services/halaqah.service';
import { Halaqah } from '../types/halaqah.types';
import {
  Users,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Award,
  BookOpen,
  Filter,
  UserPlus,
  Compass,
  Check,
} from 'lucide-react';

interface AssignStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  halaqah: Halaqah;
  onSuccess: () => void;
  onOpenCreateStudent?: () => void;
}

export const AssignStudentsModal: React.FC<AssignStudentsModalProps> = ({
  isOpen,
  onClose,
  halaqah,
  onSuccess,
  onOpenCreateStudent,
}) => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [students, setStudents] = useState<any[]>([]);
  const [remainingSeats, setRemainingSeats] = useState(0);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unassigned'>('unassigned');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const isFemale = halaqah.gender === 'FEMALE';

  // جلب الطلاب المؤهلين عند فتح النافذة
  useEffect(() => {
    if (isOpen && halaqah.id) {
      setLoading(true);
      setError(null);
      setSuccessMsg(null);
      setSelectedIds([]);
      setSearch('');

      halaqahService
        .getEligibleStudents(halaqah.id)
        .then((res) => {
          const list = res?.students || [];
          setStudents(list);
          const rem =
            res?.halaqah?.remainingSeats ??
            Math.max(0, halaqah.capacity - (halaqah.currentEnrolledCount || 0));
          setRemainingSeats(rem);
        })
        .catch((err: any) => {
          setError(err?.message || 'فشل جلب قائمة الطلاب المؤهلين');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [isOpen, halaqah.id, halaqah.capacity, halaqah.currentEnrolledCount]);

  // تصفية الطلاب بناءً على البحث وتبويب التصفية
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const studentName = s.user?.name || '';
      const pin = s.user?.studentPin || '';
      const matchesSearch =
        search.trim() === '' ||
        studentName.toLowerCase().includes(search.toLowerCase().trim()) ||
        pin.includes(search.trim());

      const hasNoHalaqah = !s.currentHalaqah;
      if (filterMode === 'unassigned') {
        return matchesSearch && hasNoHalaqah;
      }
      return matchesSearch;
    });
  }, [students, search, filterMode]);

  const toggleSelectStudent = (id: string) => {
    setError(null);
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      if (selectedIds.length >= remainingSeats) {
        setError(`لا يمكن اختيار أكثر من ${remainingSeats} طلاب (الطاقة الاستيعابية المتبقية للحلقة).`);
        return;
      }
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleSelectAllVisible = () => {
    setError(null);
    const unselectedVisible = filteredStudents
      .map((s) => s.id || s._id)
      .filter((id) => !selectedIds.includes(id));

    const availableSlots = remainingSeats - selectedIds.length;
    if (availableSlots <= 0) return;

    const toAdd = unselectedVisible.slice(0, availableSlots);
    setSelectedIds([...selectedIds, ...toAdd]);
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
    setError(null);
  };

  const handleSubmit = async () => {
    if (selectedIds.length === 0) {
      setError('يرجى تحديد طالب واحد على الأقل لإلحاقه بالحلقة');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const msg = await halaqahService.assignStudents(halaqah.id, selectedIds);
      setSuccessMsg(msg);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 900);
    } catch (err: any) {
      setError(err?.message || 'فشل إلحاق الطلاب بالحلقة');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="إلحاق طلاب بالحلقة القرآنية"
      description={`اختيار الطلاب وتسكينهم في حلقة «${halaqah.name}» وفق الشروط والضوابط الشرعية والأكاديمية`}
      maxWidth="2xl"
    >
      <div className="space-y-4">
        {/* شريط معايير الحلقة وحالة المقاعد */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-50 via-white to-emerald-50/40 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-base shrink-0 border ${
                isFemale
                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
            >
              {isFemale ? '👧' : '👦'}
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-slate-900 text-sm">{halaqah.name}</span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                    isFemale
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {isFemale ? 'حلقة بنات (طالبات فقط)' : 'حلقة بنين (طلاب فقط)'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                تظهر هنا حصراً قائمة {isFemale ? 'الطالبات' : 'الطلاب'} المتوافقين تماماً مع فئة الحلقة.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
            <span className="text-xs font-bold text-slate-600">المقاعد الشاغرة:</span>
            <span
              className={`font-mono font-black text-xs px-3 py-1 rounded-xl border ${
                remainingSeats > 0
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  : 'bg-rose-50 text-rose-800 border-rose-300'
              }`}
            >
              {remainingSeats} مقاعد متبقية
            </span>
          </div>
        </div>

        {/* إشعارات الخطأ والنجاح */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* شريط أدوات البحث والتصفية */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {/* مربع البحث */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`بحث باسم ${isFemale ? 'الطالبة' : 'الطالب'} أو الـ PIN...`}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all"
            />
          </div>

          {/* تبويبات التصفية */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setFilterMode('unassigned')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterMode === 'unassigned'
                  ? 'bg-white text-slate-900 shadow-2xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              غير ملحقين بحلقة ({students.filter((s) => !s.currentHalaqah).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              جميع المؤهلين ({students.length})
            </button>
          </div>
        </div>

        {/* معلومات عدد المحددين وأزرار الإجراءات الجماعية */}
        <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-600">المحدد للإلحاق:</span>
            <span className="font-mono font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              {selectedIds.length} من {remainingSeats} مقعد
            </span>
          </div>

          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleClearSelection}
                className="text-[11px] text-slate-500 hover:text-rose-600 font-bold cursor-pointer"
              >
                إلغاء التحديد
              </button>
            )}

            {filteredStudents.length > 0 && selectedIds.length < remainingSeats && (
              <button
                type="button"
                onClick={handleSelectAllVisible}
                className="text-[11px] text-bayan-olive hover:underline font-bold cursor-pointer"
              >
                تحديد الكل حتى اكتمال المقاعد
              </button>
            )}
          </div>
        </div>

        {/* قائمة الطلاب المؤهلين */}
        {loading ? (
          <div className="py-14 text-center text-xs text-slate-400 font-bold flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-bayan-olive" />
            <span>جاري استرجاع قائمة {isFemale ? 'الطالبات المؤهلات' : 'الطلاب المؤهلين'}...</span>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-10 text-center space-y-2 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200 p-6">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-slate-700">
              لا يوجد {isFemale ? 'طالبات مؤهلات' : 'طلاب مؤهلون'} وفق المعايير المحددة
            </p>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              {filterMode === 'unassigned'
                ? 'جميع الطلاب المسجلين تم تسكينهم في حلقات مسبقاً، أو يمكنك اختيار تبويب «جميع المؤهلين» لنقل طالب من حلقة أخرى.'
                : 'لم يتم العثور على نتائج تطابق معايير البحث.'}
            </p>
          </div>
        ) : (
          <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
            {filteredStudents.map((s) => {
              const studentId = s.id || s._id;
              const isSelected = selectedIds.includes(studentId);
              const studentName = s.user?.name || 'طالب';
              const pin = s.user?.studentPin;
              const currentHalaqahName = s.currentHalaqah?.name;

              return (
                <div
                  key={studentId}
                  onClick={() => toggleSelectStudent(studentId)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 select-none ${
                    isSelected
                      ? 'bg-emerald-50/90 border-emerald-400 ring-2 ring-emerald-200/60 shadow-2xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* مؤشر مربع الاختيار */}
                    <div
                      className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-3" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-slate-900 text-xs sm:text-sm truncate">
                          {studentName}
                        </span>

                        {pin && (
                          <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md border border-slate-200">
                            PIN: {pin}
                          </span>
                        )}

                        <span className="text-[10px] font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                          {formatStudentQuranLevel(s.currentLevel)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1 flex-wrap">
                        <span>المحفوظ: {formatMemorizedCount(s.memorizedJuzCount || 0, s.currentLevel)}</span>
                        <span>•</span>
                        {currentHalaqahName ? (
                          <span className="text-amber-800 font-medium">
                            مسجل في: {currentHalaqahName} (سيتم نقله)
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-bold">
                            غير مسكن في حلقة حالياً ✓
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-xl shrink-0 border transition-all ${
                      isSelected
                        ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {isSelected ? 'تم الاختيار ✓' : 'تحديد'}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* أزرار إجراءات النافذة */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {onOpenCreateStudent ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCreateStudent();
              }}
              className="text-xs text-bayan-olive hover:underline font-bold flex items-center gap-1.5 cursor-pointer self-start"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>أو تسجيل وقيد طالب جديد من الصفر ↤</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center justify-end gap-2.5">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              إلغاء
            </Button>

            <Button
              type="button"
              onClick={handleSubmit}
              isLoading={submitting}
              disabled={submitting || selectedIds.length === 0}
              className="bg-bayan-olive text-white hover:bg-bayan-olive-900 font-black text-xs"
            >
              <span>إلحاق {selectedIds.length > 0 ? `(${selectedIds.length}) طلاب` : 'الطلاب'} بالحلقة</span>
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
