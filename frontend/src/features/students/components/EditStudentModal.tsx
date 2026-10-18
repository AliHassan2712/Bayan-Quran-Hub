'use client';

import React, { useState, useEffect } from 'react';
import {
  StudentItem,
  StudentQuranLevel,
  EnrollmentStatus,
  StudentGender,
  STUDENT_QURAN_LEVEL_LABELS,
  ENROLLMENT_STATUS_LABELS,
  STUDENT_GENDER_LABELS,
  UpdateStudentPayload,
} from '../types/student.types';
import { Halaqah } from '@/features/halaqat';
import { ManagedUser } from '@/features/users';
import { Modal, Button, QURAN_SURAHS } from '@/shared';
import {
  GraduationCap,
  Users,
  AlertCircle,
  Phone,
  MapPin,
  FileText,
  Award,
  BookOpen,
  ArrowRightLeft,
} from 'lucide-react';

interface EditStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: StudentItem | null;
  activeHalaqat: Halaqah[];
  parents: ManagedUser[];
  onSuccess: (id: string, payload: UpdateStudentPayload) => Promise<void>;
}

export const EditStudentModal: React.FC<EditStudentModalProps> = ({
  isOpen,
  onClose,
  student,
  activeHalaqat,
  parents,
  onSuccess,
}) => {
  const [halaqahId, setHalaqahId] = useState('');
  const [parentId, setParentId] = useState('');
  const [gender, setGender] = useState<StudentGender>(StudentGender.MALE);
  const [currentLevel, setCurrentLevel] = useState<StudentQuranLevel>(
    StudentQuranLevel.TALQEEN_BEGINNER
  );
  const [memorizedJuzCount, setMemorizedJuzCount] = useState<number>(0);
  const [surah, setSurah] = useState('سورة الفاتحة');
  const [ayah, setAyah] = useState<number>(1);
  const [juz, setJuz] = useState<number>(1);
  const [enrollmentStatus, setEnrollmentStatus] = useState<EnrollmentStatus>(
    EnrollmentStatus.ACTIVE
  );
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [transferReason, setTransferReason] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (student) {
      setHalaqahId(student.halaqah?.id || '');
      setParentId(student.parent?.id || '');
      setGender(student.gender || StudentGender.MALE);
      setCurrentLevel(student.currentLevel || StudentQuranLevel.TALQEEN_BEGINNER);
      setMemorizedJuzCount(student.memorizedJuzCount || 0);
      setSurah(student.currentProgress?.surah || 'سورة الفاتحة');
      setAyah(student.currentProgress?.ayah || 1);
      setJuz(student.currentProgress?.juz || 1);
      setEnrollmentStatus(student.enrollmentStatus || EnrollmentStatus.ACTIVE);
      setEmergencyPhone(student.emergencyPhone || '');
      setAddress(student.address || '');
      setNotes(student.notes || '');
      setTransferReason('');
      setFormError(null);
    }
  }, [student]);

  if (!student) return null;

  const isTransferring = halaqahId !== (student.halaqah?.id || '');
  const targetHalaqah = activeHalaqat.find((h) => h.id === halaqahId);
  const isTargetHalaqahFull =
    isTransferring &&
    targetHalaqah &&
    targetHalaqah.currentEnrolledCount >= targetHalaqah.capacity;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isTransferring && isTargetHalaqahFull) {
      setFormError(
        `عذراً، حلقة "${targetHalaqah?.name}" مكتملة ولا تتسع لنقل الطالب إليها.`
      );
      return;
    }

    setIsLoading(true);
    try {
      await onSuccess(student.id, {
        halaqahId: isTransferring ? halaqahId : undefined,
        parentId: parentId || null,
        gender,
        currentLevel,
        memorizedJuzCount: Number(memorizedJuzCount) || 0,
        currentProgress: {
          surah: surah.trim() || 'سورة الفاتحة',
          ayah: Number(ayah) || 1,
          juz: Number(juz) || 1,
        },
        enrollmentStatus,
        emergencyPhone: emergencyPhone.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
        transferReason: isTransferring ? transferReason.trim() : undefined,
      });
      onClose();
    } catch (err: any) {
      setFormError(
        err.response?.data?.message || err.message || 'فشل في تحديث بيانات الطالب'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`تعديل الملف الأكاديمي: ${student.user?.name || ''}`}
      description="تحديث مستوى الطالب القرآني، موضع التسميع الحالي، أو نقله إلى حلقة قرآنية أخرى."
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="bg-red-50 text-red-700 p-3.5 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span className="font-medium">{formError}</span>
          </div>
        )}

        {/* 1. Halaqah & Transfer Notice */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-bayan-olive" />
            الحلقة القرآنية الحالية
          </label>
          <select
            value={halaqahId}
            onChange={(e) => setHalaqahId(e.target.value)}
            className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all"
            required
          >
            {activeHalaqat.map((h) => {
              const isFull =
                h.id !== student.halaqah?.id &&
                h.currentEnrolledCount >= h.capacity;
              return (
                <option key={h.id} value={h.id} disabled={isFull}>
                  {h.name} ({h.currentEnrolledCount}/{h.capacity} طلاب)
                  {h.id === student.halaqah?.id ? ' [الحلقة الحالية]' : ''}
                  {isFull ? ' — [مكتملة]' : ''}
                </option>
              );
            })}
          </select>

          {isTransferring && (
            <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 space-y-2 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold">
                <ArrowRightLeft className="w-4 h-4 text-amber-600 shrink-0" />
                <span>إجراء نقل الطالب إلى حلقة جديدة</span>
              </div>
              <p className="text-[11px] text-amber-800">
                سيتم أرشفة تاريخ انضمام الطالب لحلقته السابقة وتحديث سعة الحلقتين تلقائياً.
              </p>
              <input
                type="text"
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                placeholder="سبب النقل (مثال: تقدم المستوى، رغبة ولي الأمر، تغيير الموعد)..."
                className="w-full text-xs bg-white border border-amber-300 rounded-lg p-2"
              />
            </div>
          )}
        </div>

        {/* 2. Enrollment Status & Parent */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              حالة الانتظام الأكاديمي
            </label>
            <select
              value={enrollmentStatus}
              onChange={(e) => setEnrollmentStatus(e.target.value as EnrollmentStatus)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            >
              {Object.entries(ENROLLMENT_STATUS_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-bayan-olive" />
              ولي الأمر
            </label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            >
              <option value="">بدون تعيين ولي أمر</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.phone || p.email})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3. Level & Gender */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-bayan-olive" />
              المستوى القرآني الحالي
            </label>
            <select
              value={currentLevel}
              onChange={(e) => setCurrentLevel(e.target.value as StudentQuranLevel)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            >
              {Object.entries(STUDENT_QURAN_LEVEL_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">الفئة / الجنس</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as StudentGender)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            >
              {Object.entries(STUDENT_GENDER_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4. Memorized Progress */}
        <div className="bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/80 space-y-3">
          <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-bayan-olive" />
            تحديث موضع التسميع والمحفوظ
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">
                عدد الأجزاء (0 - 30)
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
              <label className="text-[11px] font-bold text-slate-600">السورة</label>
              <input
                type="text"
                list="quran-surahs-edit"
                value={surah}
                onChange={(e) => setSurah(e.target.value)}
                placeholder="اختر أو اكتب اسم السورة..."
                className="w-full text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-2"
              />
              <datalist id="quran-surahs-edit">
                {QURAN_SURAHS.map((s) => (
                  <option key={s.number} value={s.name}>
                    {s.number}. {s.name} ({s.totalAyahs} آية)
                  </option>
                ))}
              </datalist>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">الآية</label>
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

        {/* 5. Contact & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-bayan-olive" />
              هاتف الطوارئ
            </label>
            <input
              type="text"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 dir-ltr text-right"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-bayan-olive" />
              العنوان
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-bayan-olive" />
            ملاحظات توجيهية
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl p-3 resize-none"
          />
        </div>

        {/* Actions */}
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
            disabled={isTransferring && isTargetHalaqahFull}
          >
            حفظ التعديلات
          </Button>
        </div>
      </form>
    </Modal>
  );
};
