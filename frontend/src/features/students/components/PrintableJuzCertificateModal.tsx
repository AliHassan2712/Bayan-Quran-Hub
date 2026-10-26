'use client';

import React, { useState, useEffect } from 'react';
import { X, Printer, Award, Sparkles, CheckCircle2 } from 'lucide-react';

interface PrintableJuzCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName?: string;
  halaqahName?: string;
  teacherName?: string;
  defaultJuz?: string;
}

export const PrintableJuzCertificateModal: React.FC<PrintableJuzCertificateModalProps> = ({
  isOpen,
  onClose,
  studentName = 'عمر خالد محمود',
  halaqahName = 'حلقة النور الجامعة',
  teacherName = 'الشيخ أحمد محمود',
  defaultJuz = 'الجزء الثلاثون (جزء عمّ)',
}) => {
  const [name, setName] = useState(studentName);
  const [halaqah, setHalaqah] = useState(halaqahName);
  const [teacher, setTeacher] = useState(teacherName);
  const [juz, setJuz] = useState(defaultJuz);
  const [rating, setRating] = useState('ممتاز مع مرتبة الشرف (98%)');
  const [dateStr, setDateStr] = useState(
    new Date().toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  );

  useEffect(() => {
    setName(studentName);
    setHalaqah(halaqahName);
    setTeacher(teacherName);
    setJuz(defaultJuz);
  }, [studentName, halaqahName, teacherName, defaultJuz]);

  // Handle ESC key close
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
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto"
      >
        {/* Modal Controls Header (Hidden in Print) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-bayan-gold-500/20 text-bayan-gold-400 flex items-center justify-center border border-bayan-gold-500/30">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-bayan-gold-300">
                شهادة إتقان وحفظ جزء قرآني
              </h3>
              <p className="text-xs text-slate-400">
                شهادة تكريم ملكية معتمدة من إدارة المسجد وحلقات القرآن الكريم
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-bayan-gold-500 hover:bg-bayan-gold-600 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة الشهادة (A4)</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick Customization Toolbar (Hidden in Print) */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">اسم الطالب:</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 focus:outline-none focus:border-bayan-gold-500 bg-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">الجزء القرآني المنجز:</label>
            <select
              value={juz}
              onChange={(e) => setJuz(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 focus:outline-none focus:border-bayan-gold-500 bg-white"
            >
              <option value="الجزء الثلاثون (جزء عمّ)">الجزء الثلاثون (جزء عمّ)</option>
              <option value="الجزء التاسع والعشرون (جزء تبارك)">الجزء التاسع والعشرون (جزء تبارك)</option>
              <option value="الجزء الثامن والعشرون (جزء قد سمع)">الجزء الثامن والعشرون (جزء قد سمع)</option>
              <option value="الجزء السابع والعشرون (جزء الذاريات)">الجزء السابع والعشرون (جزء الذاريات)</option>
              <option value="الجزء السادس والعشرون (جزء الأحقاف)">الجزء السادس والعشرون (جزء الأحقاف)</option>
              <option value="الجزء الأول (سورة الفاتحة والبقرة)">الجزء الأول (سورة الفاتحة والبقرة)</option>
              <option value="خمسة أجزاء متتالية">خمسة أجزاء متتالية</option>
              <option value="عشرة أجزاء متتالية">عشرة أجزاء متتالية</option>
              <option value="القرآن الكريم كاملاً (ختمة مباركة)">القرآن الكريم كاملاً (ختمة مباركة)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">تقدير الإتقان والتسميع:</label>
            <input
              type="text"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 focus:outline-none focus:border-bayan-gold-500 bg-white"
            />
          </div>
        </div>

        {/* ================= Printable Certificate Canvas ================= */}
        <div className="p-4 sm:p-8 bg-amber-50/30 overflow-x-auto">
          <div
            id="certificate-print-area"
            className="w-full max-w-[800px] mx-auto bg-white border-8 border-double border-bayan-gold-600 rounded-2xl p-8 sm:p-12 relative shadow-lg text-slate-800"
            style={{ minHeight: '520px' }}
          >
            {/* Corner Decorative Elements */}
            <div className="absolute top-2 right-2 w-8 h-8 border-t-2 border-r-2 border-bayan-gold-600 rounded-tr-lg" />
            <div className="absolute top-2 left-2 w-8 h-8 border-t-2 border-l-2 border-bayan-gold-600 rounded-tl-lg" />
            <div className="absolute bottom-2 right-2 w-8 h-8 border-b-2 border-r-2 border-bayan-gold-600 rounded-br-lg" />
            <div className="absolute bottom-2 left-2 w-8 h-8 border-b-2 border-l-2 border-bayan-gold-600 rounded-bl-lg" />

            {/* Inner Border */}
            <div className="border border-bayan-gold-400/50 p-6 sm:p-8 rounded-xl text-center relative">
              {/* Bismillah & Mosque Header */}
              <div className="mb-4">
                <span className="text-xs font-bold text-bayan-olive-900 tracking-wider block mb-1">
                  مَسْجِدُ وَمَرْكَزُ بَيَانٍ لِتَعْلِيمِ القُرْآنِ الكَرِيمِ
                </span>
                <p className="font-serif text-base text-bayan-gold-700 select-none">
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </p>
                <p className="text-[11px] text-slate-500 italic mt-0.5 font-serif">
                  ﴿ إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ وَيُبَشِّرُ الْمُؤْمِنِينَ ﴾
                </p>
              </div>

              {/* Certificate Title */}
              <div className="my-5">
                <div className="inline-block bg-gradient-to-r from-bayan-olive-950 via-bayan-olive-900 to-bayan-olive-950 text-bayan-gold-400 px-8 py-2 rounded-full shadow-md border border-bayan-gold-500/40">
                  <h1 className="text-xl sm:text-2xl font-black tracking-wide">
                    شَهَادَةُ إِتْقَانٍ وَحِفْظِ جُزْءٍ قُرْآنِيّ
                  </h1>
                </div>
              </div>

              {/* Student Praise Body */}
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl mx-auto my-3 font-medium">
                تَشْهَدُ إِدَارَةُ مَسْجِدِ وَمَرْكَزِ بَيَانٍ لِتَعْلِيمِ القُرْآنِ الكَرِيمِ بِأَنَّ الطَّالِبَ المُجْتَهِدَ:
              </p>

              {/* Student Name Callout */}
              <div className="my-3">
                <span className="text-2xl sm:text-3xl font-extrabold text-bayan-olive-950 underline decoration-bayan-gold-500 decoration-4 underline-offset-8">
                  {name}
                </span>
              </div>

              {/* Achievement description */}
              <p className="text-sm text-slate-700 leading-loose max-w-xl mx-auto mt-4 font-normal">
                قَدْ أَتَمَّ بِحَمْدِ اللَّهِ وَتَوْفِيقِهِ حِفْظَ وَتَسْمِيعَ{' '}
                <strong className="text-bayan-olive-900 font-extrabold text-base bg-amber-100/60 px-2.5 py-0.5 rounded-lg border border-amber-200">
                  {juz}
                </strong>{' '}
                عَنْ ظَهْرِ قَلْبٍ مَعَ مُرَاعَاةِ أَحْكَامِ التِّلَاوَةِ وَالتَّجْوِيدِ فِي{' '}
                <span className="font-bold text-slate-800">{halaqah}</span>، وَنَالَ تَقْدِيرَ:{' '}
                <strong className="text-emerald-800 font-extrabold">{rating}</strong>.
              </p>

              <p className="text-xs text-slate-500 italic mt-3">
                سَائِلِينَ المَوْلَى عَزَّ وَجَلَّ أَنْ يَجْعَلَ القُرْآنَ العَظِيمَ رَبِيعَ قَلْبِهِ وَنُورَ صَدْرِهِ، وَأَنْ يَكْسُوَ وَالِدَيْهِ تَاجَ الوَقَارِ.
              </p>

              {/* Signatures & Stamps Footer */}
              <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-3 items-end text-xs">
                {/* Teacher Signature */}
                <div className="text-center">
                  <span className="text-[11px] text-slate-500 block mb-1">شَيْخُ وَمُحَفِّظُ الحَلْقَةِ</span>
                  <span className="font-extrabold text-slate-800 block text-xs">{teacher}</span>
                  <div className="w-24 border-b border-dotted border-slate-400 mx-auto mt-4" />
                </div>

                {/* Royal Center Stamp */}
                <div className="text-center flex flex-col items-center justify-center">
                  <div className="w-20 h-20 rounded-full border-4 border-double border-bayan-gold-600 flex flex-col items-center justify-center text-bayan-gold-700 bg-amber-50/50 shadow-inner select-none rotate-3">
                    <Sparkles className="w-4 h-4 text-bayan-gold-600 mb-0.5" />
                    <span className="text-[8px] font-black leading-tight text-center">
                      مَسْجِدُ بَيَانٍ
                      <br />
                      خَاتَمُ الإِتْقَانِ
                    </span>
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 mt-0.5" />
                  </div>
                  <span className="text-[9px] text-slate-400 mt-1">{dateStr}</span>
                </div>

                {/* Supervisor / Mosque Imam Signature */}
                <div className="text-center">
                  <span className="text-[11px] text-slate-500 block mb-1">المُشْرِفُ العَامُّ / إِمَامُ المَسْجِدِ</span>
                  <span className="font-extrabold text-slate-800 block text-xs">د. قاسم (المشرف التعليمي)</span>
                  <div className="w-24 border-b border-dotted border-slate-400 mx-auto mt-4" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
