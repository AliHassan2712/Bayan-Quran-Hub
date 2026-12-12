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
import { Modal, Button, QURAN_SURAHS } from '@/shared';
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
  KeyRound,
  Dice5,
  Sparkles,
  Check,
  ChevronDown,
  ChevronUp,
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
  // الوضع: إنشاء مباشر مقابل ربط حساب مستخدم حالي
  const [useExistingAccount, setUseExistingAccount] = useState(false);
  const [userId, setUserId] = useState('');

  // الحقول الأساسية
  const [name, setName] = useState('');
  const [studentPin, setStudentPin] = useState('');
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

  // دالة مساعدة لتوليد رمز دخول (PIN) من 4 أرقام
  const generatePin = () => {
    const pin = Math.floor(1000 + Math.random() * 9000).toString();
    setStudentPin(pin);
  };

  // إعادة تعيين النموذج عند فتح النافذة المنبثقة
  useEffect(() => {
    if (isOpen) {
      setName('');
      generatePin();
      const initialHalaqahId = preselectedHalaqahId || '';
      setHalaqahId(initialHalaqahId);
      setParentId('');

      // تعيين جنس الطالب تلقائيًا وفقًا للحلقة المحددة مسبقًا
      const preHalaqah = activeHalaqat.find((h) => (h.id || (h as any)._id) === initialHalaqahId);
      if (preHalaqah && preHalaqah.gender === 'FEMALE') {
        setGender(StudentGender.FEMALE);
      } else {
        setGender(StudentGender.MALE);
      }

      setBirthDate('');
      setCurrentLevel(StudentQuranLevel.TALQEEN_BEGINNER);
      setMemorizedJuzCount(0);
      setSurah('سورة الفاتحة');
      setAyah(1);
      setJuz(1);
      setEmergencyPhone('');
      setAddress('');
      setNotes('');
      setFormError(null);
      setUseExistingAccount(false);
      setUserId(availableUsers[0]?.id || '');
    }
  }, [isOpen, preselectedHalaqahId, availableUsers, activeHalaqat]);

  // Filter halaqat by the selected gender (بنين in Male halaqat, بنات in Female halaqat, or MIXED)
  const genderMatchedHalaqat = activeHalaqat.filter((h) => {
    if (!h.gender || (h.gender as string) === 'MIXED') return true;
    return h.gender === (gender === StudentGender.FEMALE ? 'FEMALE' : 'MALE');
  });

  const handleGenderChange = (newGender: StudentGender) => {
    setGender(newGender);
    if (halaqahId) {
      const curHalaqah = activeHalaqat.find((h) => (h.id || (h as any)._id) === halaqahId);
      const expectedGender = newGender === StudentGender.FEMALE ? 'FEMALE' : 'MALE';
      if (
        curHalaqah &&
        curHalaqah.gender &&
        (curHalaqah.gender as string) !== 'MIXED' &&
        curHalaqah.gender !== expectedGender
      ) {
        setHalaqahId('');
      }
    }
  };

  const selectedHalaqah = activeHalaqat.find((h) => (h.id || (h as any)._id) === halaqahId);
  const isHalaqahFull =
    selectedHalaqah &&
    selectedHalaqah.currentEnrolledCount >= selectedHalaqah.capacity;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (useExistingAccount && !userId) {
      setFormError('يرجى اختيار حساب الطالب المستهدف');
      return;
    }

    if (!useExistingAccount && (!name || name.trim().length < 2)) {
      setFormError('يرجى إدخال اسم الطالب ثنائياً أو ثلاثياً على الأقل');
      return;
    }

    if (!studentPin || !/^\d{4}$/.test(studentPin.trim())) {
      setFormError('رمز الدخول السريع (PIN) يجب أن يتكون من 4 أرقام عددية');
      return;
    }

    if (halaqahId && isHalaqahFull) {
      setFormError(
        `عذراً، حلقة "${selectedHalaqah?.name}" مكتملة الاستيعاب (${selectedHalaqah?.currentEnrolledCount}/${selectedHalaqah?.capacity})`
      );
      return;
    }

    setIsLoading(true);
    try {
      await onSuccess({
        name: useExistingAccount ? undefined : name.trim(),
        studentPin: studentPin.trim(),
        userId: useExistingAccount ? userId : undefined,
        halaqahId: halaqahId || null,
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
        err.response?.data?.message || err.message || 'حدث خطأ أثناء تسجيل الطالب'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="تسجيل طالب جديد في المركز"
      description="إنشاء ملف أكاديمي متكامل للطالب مع رمز PIN السريع، وتعيين ولي الأمر والحلقة القرآنية."
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="bg-red-50 text-red-700 p-3.5 rounded-2xl text-xs flex items-center gap-2 border border-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span className="font-medium">{formError}</span>
          </div>
        )}

        {/* 1. اسم الطالب ورمز الدخول السريع (PIN) */}
        {!useExistingAccount ? (
          <div className="space-y-4 bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100/80">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-bayan-olive" />
                  اسم الطالب الكامل <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: يوسف أحمد رضوان"
                  className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all"
                  required
                />
              </div>

              {/* رمز الدخول (PIN) المكون من 4 أرقام */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5 text-bayan-olive" />
                    رمز PIN للدخول <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={generatePin}
                    className="text-[10px] text-bayan-olive font-bold hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <Dice5 className="w-3 h-3" />
                    توليد
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={4}
                    value={studentPin}
                    onChange={(e) => setStudentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="1234"
                    className="w-full text-center font-mono font-black text-sm tracking-widest bg-white border border-slate-200 rounded-xl px-2 py-2 text-emerald-800 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive"
                    required
                  />
                </div>
              </div>
            </div>

            <p className="text-[11px] text-emerald-800/80 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-bayan-gold shrink-0" />
              <span>يسجل الطالب دخوله للمركز باستخدام رمز الـ PIN المكون من 4 أرقام دون الحاجة لبريد إلكتروني أو كلمة سر معقدة.</span>
            </p>
          </div>
        ) : (
          <div className="space-y-1.5 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-bayan-olive" />
                اختيار حساب طالب مسجل مسبقاً <span className="text-red-500">*</span>
              </span>
            </label>
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-2.5"
              required
            >
              {availableUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.email} {u.phone ? `(${u.phone})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* خيار تبديل اختياري للحسابات المسبقة غير المعينة */}
        {availableUsers.length > 0 && (
          <div className="text-left">
            <button
              type="button"
              onClick={() => setUseExistingAccount(!useExistingAccount)}
              className="text-[11px] text-slate-500 hover:text-bayan-olive font-semibold transition-colors cursor-pointer"
            >
              {useExistingAccount
                ? '← أو أنشئ حساب طالب جديد مباشرة'
                : '← أو اختر من حسابات الطلاب المسجلة مسبقاً غير الملحقة'}
            </button>
          </div>
        )}

        {/* 2. الحلقة المستهدفة وولي الأمر */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-bayan-olive" />
              الحلقة القرآنية (اختياري)
            </label>
            <select
              value={halaqahId}
              onChange={(e) => {
                const val = e.target.value;
                setHalaqahId(val);
                if (val) {
                  const targetH = activeHalaqat.find((h) => (h.id || (h as any)._id) === val);
                  if (targetH && targetH.gender && (targetH.gender as string) !== 'MIXED') {
                    setGender(targetH.gender === 'FEMALE' ? StudentGender.FEMALE : StudentGender.MALE);
                  }
                }
              }}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all"
            >
              <option value="">بدون حلقة حالياً (تسجيل أولي)</option>
              {genderMatchedHalaqat.map((h) => {
                const hId = h.id || (h as any)._id;
                const isFull = h.currentEnrolledCount >= h.capacity;
                return (
                  <option key={hId} value={hId} disabled={isFull}>
                    {h.name} ({h.currentEnrolledCount}/{h.capacity} طلاب)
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

        {/* 3. الجنس والمستوى القرآني */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                الفئة / الجنس <span className="text-red-500">*</span>
              </label>
              {preselectedHalaqahId && (
                <span className="text-[10px] text-emerald-800 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  مثبتة حسب الحلقة
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!!preselectedHalaqahId}
                onClick={() => handleGenderChange(StudentGender.MALE)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  gender === StudentGender.MALE
                    ? 'bg-bayan-olive text-white border-bayan-olive shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed'
                }`}
              >
                ذكر (بنين)
              </button>
              <button
                type="button"
                disabled={!!preselectedHalaqahId}
                onClick={() => handleGenderChange(StudentGender.FEMALE)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  gender === StudentGender.FEMALE
                    ? 'bg-purple-700 text-white border-purple-700 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed'
                }`}
              >
                أنثى (بنات)
              </button>
            </div>
            {preselectedHalaqahId && (
              <p className="text-[10px] text-slate-400">
                تم تثبيت الفئة تلقائياً لتناسب جنس الحلقة ({gender === StudentGender.FEMALE ? 'بنات' : 'بنين'}).
              </p>
            )}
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

        {/* 4. عدد الأجزاء المحفوظة والتقدم الحالي */}
        <div className="bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/80 space-y-3">
          <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-bayan-olive" />
            السجل المبدئي للمحفوظ والموضع القرآني
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600">
                الأجزاء المحفوظة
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

        {/* 5. بيانات التواصل والعنوان */}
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

        {/* 6. الملاحظات */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-bayan-olive" />
            ملاحظات توجيهية عن الطالب
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="أي تفاصيل خاصة بالطالب أو مواعيد حضوره..."
            className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 focus:border-bayan-olive transition-all resize-none"
          />
        </div>

        {/* أزرار إجراءات النافذة */}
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
            disabled={halaqahId ? isHalaqahFull : false}
          >
            تسجيل الطالب وحفظ الملف
          </Button>
        </div>
      </form>
    </Modal>
  );
};
