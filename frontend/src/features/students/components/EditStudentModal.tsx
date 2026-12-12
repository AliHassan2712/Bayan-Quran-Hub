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
  KeyRound,
  Dice5,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  UserCheck,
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
  const [name, setName] = useState('');
  const [originalPin, setOriginalPin] = useState('');
  const [studentPin, setStudentPin] = useState('');
  const [copied, setCopied] = useState(false);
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
      setName(student.user?.name || '');
      const currentPin = student.user?.studentPin || student.studentPin || '';
      setOriginalPin(currentPin);
      setStudentPin(currentPin);
      setCopied(false);
      setHalaqahId(student.halaqah?.id || '');
      setParentId(student.parent?.id || '');
      setGender(student.gender || StudentGender.MALE);
      setCurrentLevel(student.currentLevel || StudentQuranLevel.TALQEEN_BEGINNER);
      setMemorizedJuzCount(student.memorizedJuzCount || 0);
      setSurah(student.currentProgress?.surah || 'سورة الفاتحة');
      setAyah(student.currentProgress?.ayah || 1);
      setJuz(student.currentProgress?.juz || 1);
      setEnrollmentStatus(student.enrollmentStatus || EnrollmentStatus.ACTIVE);
      setEmergencyPhone(student.emergencyPhone || student.user?.phone || '');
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

  // تصفية الحلقات المطابقة لجنس الطالب
  const genderMatchedHalaqat = activeHalaqat.filter((h) => {
    if (!h.gender) return true;
    return h.gender === (gender === StudentGender.FEMALE ? 'FEMALE' : 'MALE');
  });

  const handleGenderChange = (newGender: StudentGender) => {
    setGender(newGender);
    if (halaqahId) {
      const curHalaqah = activeHalaqat.find((h) => h.id === halaqahId);
      const expectedGender = newGender === StudentGender.FEMALE ? 'FEMALE' : 'MALE';
      if (curHalaqah && curHalaqah.gender && curHalaqah.gender !== expectedGender) {
        setHalaqahId(''); // مسح الحلقة المختارة إذا كانت غير متوافقة مع الجنس الجديد
      }
    }
  };

  const generateNewPin = () => {
    const randomPin = Math.floor(1000 + Math.random() * 9000).toString();
    setStudentPin(randomPin);
  };

  const handleCopyPin = (pinToCopy: string) => {
    if (!pinToCopy) return;
    navigator.clipboard.writeText(pinToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isPinChanged = studentPin !== originalPin;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name || name.trim().length < 2) {
      setFormError('يرجى إدخال اسم الطالب');
      return;
    }

    if (studentPin && !/^\d{4}$/.test(studentPin.trim())) {
      setFormError('رمز الـ PIN يجب أن يتكون من 4 أرقام عددية');
      return;
    }

    if (isTransferring && isTargetHalaqahFull) {
      setFormError(
        `عذراً، حلقة "${targetHalaqah?.name}" مكتملة ولا تتسع لنقل الطالب إليها.`
      );
      return;
    }

    setIsLoading(true);
    try {
      await onSuccess(student.id, {
        name: name.trim() !== student.user?.name ? name.trim() : undefined,
        studentPin: isPinChanged ? studentPin.trim() : undefined,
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
        err.response?.data?.message || err.message || 'حدث خطأ أثناء تحديث بيانات الطالب'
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
      description="تحديث بيانات الطالب، رمز PIN السريع، موضع التسميع الحالي، أو نقله إلى حلقة قرآنية أخرى."
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="bg-red-50 text-red-700 p-3.5 rounded-2xl text-xs flex items-center gap-2 border border-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span className="font-medium">{formError}</span>
          </div>
        )}

        {/* 1. اسم الطالب والإدارة السريعة لرمز الدخول (PIN) */}
        <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100/90 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-bayan-olive" />
                اسم الطالب الكامل <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive"
                required
              />
            </div>

            {/* محرر رمز الدخول (PIN) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-bayan-olive" />
                  رمز الـ PIN للدخول
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={generateNewPin}
                    className="text-[10px] text-bayan-olive font-bold hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <Dice5 className="w-3 h-3" />
                    توليد جديد
                  </button>
                  {isPinChanged && originalPin && (
                    <button
                      type="button"
                      onClick={() => setStudentPin(originalPin)}
                      title="استعادة الرمز الأصلي"
                      className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center gap-0.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="relative flex items-center">
                <input
                  type="text"
                  maxLength={4}
                  value={studentPin}
                  onChange={(e) => setStudentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full text-center font-mono font-black text-sm tracking-widest bg-white border border-slate-200 rounded-xl px-2 py-2 text-emerald-800 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive"
                />
                <button
                  type="button"
                  onClick={() => handleCopyPin(studentPin)}
                  className="absolute left-2 text-slate-400 hover:text-emerald-700 transition-colors p-1"
                  title="نسخ الـ PIN"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {isPinChanged && (
            <div className="text-[11px] text-amber-800 bg-amber-100/70 px-3 py-1.5 rounded-lg flex items-center justify-between">
              <span>سيتم تحديث رمز الدخول للطالب من <strong>{originalPin || 'غير محدد'}</strong> إلى <strong>{studentPin}</strong></span>
              <span className="font-bold text-amber-900">تغيير معلّق للحفظ</span>
            </div>
          )}
        </div>

        {/* 2. الحلقة وإشعار النقل */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-bayan-olive" />
            الحلقة القرآنية الحالية
          </label>
          <select
            value={halaqahId}
            onChange={(e) => setHalaqahId(e.target.value)}
            className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all"
          >
            <option value="">بدون حلقة حالياً</option>
            {genderMatchedHalaqat.map((h) => {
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
          {genderMatchedHalaqat.length === 0 && (
            <p className="text-[10px] text-amber-700 font-bold mt-1">
              لا توجد حلقات متاحة لفئة {gender === StudentGender.FEMALE ? 'البنات' : 'البنين'} حالياً.
            </p>
          )}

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

        {/* 3. حالة القيد وولي الأمر */}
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

        {/* 4. الجنس والمستوى القرآني */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              الفئة / الجنس
            </label>
            <select
              value={gender}
              onChange={(e) => handleGenderChange(e.target.value as StudentGender)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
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
        </div>

        {/* 5. الأجزاء المحفوظة والتقدم الحالي */}
        <div className="bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/80 space-y-3">
          <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-bayan-olive" />
            المحفوظ والموضع القرآني المعتمد
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">
                عدد الأجزاء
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

        {/* 6. هاتف الطوارئ والعنوان */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-bayan-olive" />
              هاتف التواصل / الطوارئ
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

        {/* 7. الملاحظات */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-bayan-olive" />
            ملاحظات توجيهية
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="ملاحظات حول مستوى الطالب أو سلوكه أو مواعيده..."
            className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl p-3 resize-none"
          />
        </div>

        {/* الإجراءات */}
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
