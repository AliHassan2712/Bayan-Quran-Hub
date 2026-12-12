'use client';

import React, { useEffect } from 'react';
import { X, Printer, QrCode, ShieldCheck, Sparkles } from 'lucide-react';

interface PrintableStudentIdCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: {
    name: string;
    studentPin?: string;
    halaqahName?: string;
    teacherName?: string;
    level?: string;
    phone?: string;
    enrollmentDate?: string;
  };
}

export const PrintableStudentIdCardModal: React.FC<PrintableStudentIdCardModalProps> = ({
  isOpen,
  onClose,
  student,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto"
      >
        {/* ترويسة عناصر التحكم (مخفية عند الطباعة) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-bayan-gold-500/20 text-bayan-gold-400 flex items-center justify-center border border-bayan-gold-500/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-bayan-gold-300">
                بطاقة الهوية القرآنية للطالب
              </h3>
              <p className="text-xs text-slate-400">
                بطاقة تعريف رسمية بحجم الجيب مع رمز الدخول السريع PIN
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-bayan-gold-500 hover:bg-bayan-gold-600 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة البطاقة</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* لوحة البطاقة القابلة للطباعة */}
        <div className="p-6 bg-slate-100 flex items-center justify-center">
          <div
            id="student-id-card"
            className="w-[340px] bg-white rounded-2xl shadow-xl border-2 border-bayan-gold-600 overflow-hidden relative"
          >
            {/* شريط العلامة التجاري العلوي */}
            <div className="bg-gradient-to-l from-bayan-olive-950 via-bayan-olive-900 to-bayan-olive-950 px-4 py-3 text-center border-b-2 border-bayan-gold-500">
              <span className="text-[10px] font-bold text-bayan-gold-300 block">
                مَسْجِدُ وَمَرْكَزُ بَيَانٍ لِتَعْلِيمِ القُرْآنِ الكَرِيمِ
              </span>
              <h2 className="text-sm font-extrabold text-white tracking-wide mt-0.5">
                بِطَاقَةُ الهُوِيَّةِ القُرْآنِيَّةِ
              </h2>
            </div>

            {/* المتن */}
            <div className="p-5 text-right relative">
              {/* العلامة المائية الخلفية */}
              <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
                <Sparkles className="w-36 h-36 text-bayan-gold-600" />
              </div>

              {/* الصورة الرمزية والبيانات الأساسية */}
              <div className="flex items-center gap-3 mb-4">
                <div className="w-14 h-14 rounded-2xl bg-bayan-olive-900 text-bayan-gold-400 font-black text-xl flex items-center justify-center border-2 border-bayan-gold-400 shadow-md">
                  {student.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-black text-base text-slate-900 truncate">
                    {student.name}
                  </h3>
                  <span className="inline-block text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md mt-1">
                    {student.level || 'طالب حلقات القرآن'}
                  </span>
                </div>
              </div>

              {/* قائمة التفاصيل */}
              <div className="space-y-1.5 text-xs border-t border-b border-slate-100 py-3 mb-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-bold">الحلقة:</span>
                  <span className="font-extrabold text-slate-800">
                    {student.halaqahName || 'غير مسكن بحلقة'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-bold">المحفّظ المشرف:</span>
                  <span className="font-extrabold text-slate-800">
                    {student.teacherName || 'الشيخ المشرف'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-bold">رقم الطوارئ:</span>
                  <span className="font-mono text-slate-700">
                    {student.phone || '0599000000'}
                  </span>
                </div>
              </div>

              {/* صندوق رمز الدخول (PIN) ورمز QR */}
              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 block">
                    رمز الدخول السريع (PIN):
                  </span>
                  <span className="font-mono font-black text-lg tracking-widest text-bayan-olive-900">
                    {student.studentPin || '1234'}
                  </span>
                </div>
                <div className="w-11 h-11 bg-white border border-slate-300 rounded-lg flex items-center justify-center text-slate-700">
                  <QrCode className="w-7 h-7" />
                </div>
              </div>
            </div>

            {/* التذييل السفلي */}
            <div className="bg-slate-50 px-4 py-2 border-t border-slate-200 text-center">
              <span className="text-[9px] text-slate-400 font-medium">
                تُبرز هذه البطاقة عند الدخول لجلسات التحفيظ بالمسجد • بَيَان
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
