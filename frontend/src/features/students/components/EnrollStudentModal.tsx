'use client';

import React, { useState, useEffect } from 'react';
import {
  StudentQuranLevel,
  StudentGender,
  STUDENT_QURAN_LEVEL_LABELS,
  STUDENT_GENDER_LABELS,
  AvailableStudentUser,
  EnrollStudentPayload,
} from '../types/student.types';
import { Halaqah } from '@/features/halaqat';
import { ManagedUser } from '@/features/users';
import { Modal, Input, Button, QURAN_SURAHS } from '@/shared';
import {
  UserPlus,
  BookOpen,
  GraduationCap,
  Users,
  AlertCircle,
  Phone,
  MapPin,
  FileText,
  Award,
} from 'lucide-react';

interface EnrollStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (payload: EnrollStudentPayload) => Promise<void>;
  availableUsers: AvailableStudentUser[];
  activeHalaqat: Halaqah[];
  parents: ManagedUser[];
  preselectedHalaqahId?: string;
}

export const EnrollStudentModal: React.FC<EnrollStudentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  availableUsers,
  activeHalaqat,
  parents,
  preselectedHalaqahId,
}) => {
  const [userId, setUserId] = useState('');
  const [halaqahId, setHalaqahId] = useState(preselectedHalaqahId || '');
  const [parentId, setParentId] = useState('');
  const [gender, setGender] = useState<StudentGender>(StudentGender.MALE);
  const [birthDate, setBirthDate] = useState('');
  const [currentLevel, setCurrentLevel] = useState<StudentQuranLevel>(
    StudentQuranLevel.TALQEEN_BEGINNER
  );
  const [memorizedJuzCount, setMemorizedJuzCount] = useState<number>(0);
  const [surah, setSurah] = useState('سورة الفاتحة');
  const [ayah, setAyah] = useState<number>(1);
  const [juz, setJuz] = useState<number>(1);
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Sync preselected halaqah or first valid halaqah
  useEffect(() => {
    if (preselectedHalaqahId) {
      setHalaqahId(preselectedHalaqahId);
    } else if (activeHalaqat.length > 0 && !halaqahId) {
      const available = activeHalaqat.find((h) => h.currentEnrolledCount < h.capacity);
      if (available) setHalaqahId(available.id);
    }
  }, [preselectedHalaqahId, activeHalaqat, halaqahId]);

  // Sync first available student
  useEffect(() => {
    if (availableUsers.length > 0 && !userId) {
      setUserId(availableUsers[0].id);
    }
  }, [availableUsers, userId]);

  const selectedHalaqah = activeHalaqat.find((h) => h.id === halaqahId);
  const isHalaqahFull =
    selectedHalaqah &&
    selectedHalaqah.currentEnrolledCount >= selectedHalaqah.capacity;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!userId) {
      setFormError('يرجى اختيار حساب الطالب');
      return;
    }

    if (!halaqahId) {
      setFormError('يرجى اختيار الحلقة القرآنية');
      return;
    }

    if (isHalaqahFull) {
      setFormError(
        `عذراً، حلقة "${selectedHalaqah?.name}" مكتملة الاستيعاب (${selectedHalaqah?.currentEnrolledCount}/${selectedHalaqah?.capacity})`
      );
      return;
    }

    setIsLoading(true);
    try {
      await onSuccess({
        userId,
        halaqahId,
        parentId: parentId || null,
        gender,
        birthDate: birthDate || null,
        currentLevel,
        memorizedJuzCount: Number(memorizedJuzCount) || 0,
        currentProgress: {
          surah: surah.trim() || 'سورة الفاتحة',
          ayah: Number(ayah) || 1,
          juz: Number(juz) || 1,
        },
        emergencyPhone: emergencyPhone.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setFormError(
        err.response?.data?.message || err.message || 'حدث خطأ أثناء إلحاق الطالب بالحلقة'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="إلحاق طالب بالحلقة وإنشاء ملفه الأكاديمي"
      description="تسجيل الطالب وربطه بحلقته القرآنية مع توثيق مستواه الحالي وولي أمره وفق النموذج المعتمد."
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="bg-red-50 text-red-700 p-3.5 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span className="font-medium">{formError}</span>
          </div>
        )}

        {/* 1. Student User Account Selection */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-bayan-olive" />
              حساب الطالب المستهدف <span className="text-red-500">*</span>
            </span>
            <span className="text-[11px] font-normal text-slate-400">
              (الطلاب غير الملحقين بحلقات بعد)
            </span>
          </label>

          {availableUsers.length > 0 ? (
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all"
              required
            >
              {availableUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.email} {u.phone ? `(${u.phone})` : ''}
                </option>
              ))}
            </select>
          ) : (
            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-800">
              لا يوجد حالياً حسابات طلاب غير ملحقين بحلقات. يمكنك إنشاء حساب مستخدم طالب
              جديد أولاً من صفحة إدارة المستخدمين.
            </div>
          )}
        </div>

        {/* 2. Target Halaqah & Parent */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-bayan-olive" />
              الحلقة القرآنية <span className="text-red-500">*</span>
            </label>
            <select
              value={halaqahId}
              onChange={(e) => setHalaqahId(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all"
              required
            >
              <option value="" disabled>
                اختر الحلقة القرآنية...
              </option>
              {activeHalaqat.map((h) => {
                const isFull = h.currentEnrolledCount >= h.capacity;
                return (
                  <option key={h.id} value={h.id} disabled={isFull}>
                    {h.name} ({h.currentEnrolledCount}/{h.capacity} طلاب)
                    {isFull ? ' — [مكتملة]' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-bayan-olive" />
              ولي الأمر (اختياري)
            </label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all"
            >
              <option value="">بدون تعيين ولي أمر الآن</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.phone || p.email})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3. Gender & Quran Level */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              الفئة / الجنس <span className="text-red-500">*</span>
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as StudentGender)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all"
            >
              {Object.entries(STUDENT_GENDER_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-bayan-olive" />
              المستوى القرآني المبدئي <span className="text-red-500">*</span>
            </label>
            <select
              value={currentLevel}
              onChange={(e) => setCurrentLevel(e.target.value as StudentQuranLevel)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all"
            >
              {Object.entries(STUDENT_QURAN_LEVEL_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4. Memorized Juz Count & Current Progress */}
        <div className="bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/80 space-y-3">
          <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-bayan-olive" />
            السجل المبدئي للمحفوظ والموضع القرآني
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">
                عدد الأجزاء المحفوظة
              </label>
              <input
                type="number"
                min="0"
                max="30"
                value={memorizedJuzCount}
                onChange={(e) => setMemorizedJuzCount(Number(e.target.value))}
                className="w-full text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-2 text-center"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-[11px] font-bold text-slate-600">
                السورة الحالية
              </label>
              <input
                type="text"
                list="quran-surahs-enroll"
                value={surah}
                onChange={(e) => setSurah(e.target.value)}
                placeholder="اختر أو اكتب اسم السورة..."
                className="w-full text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-2"
              />
              <datalist id="quran-surahs-enroll">
                {QURAN_SURAHS.map((s) => (
                  <option key={s.number} value={s.name}>
                    {s.number}. {s.name} ({s.totalAyahs} آية)
                  </option>
                ))}
              </datalist>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">
                رقم الآية
              </label>
              <input
                type="number"
                min="1"
                value={ayah}
                onChange={(e) => setAyah(Number(e.target.value))}
                className="w-full text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-2 text-center"
              />
            </div>
          </div>
        </div>

        {/* 5. Contact & Address */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-bayan-olive" />
              هاتف الطوارئ / التواصل الإضافي
            </label>
            <input
              type="text"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
              placeholder="059xxxxxxx"
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 dir-ltr text-right"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-bayan-olive" />
              العنوان السكني
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="المدينة - الحي"
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            />
          </div>
        </div>

        {/* 6. Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-bayan-olive" />
            ملاحظات توجيهية عن الطالب
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="أي تفاصيل خاصة بتسميع الطالب أو مواعيده..."
            className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all resize-none"
          />
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
          >
            إلغاء
          </Button>

          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isLoading}
            disabled={availableUsers.length === 0 || isHalaqahFull}
          >
            إلحاق الطالب الآن
          </Button>
        </div>
      </form>
    </Modal>
  );
};
