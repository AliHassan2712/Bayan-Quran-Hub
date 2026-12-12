'use client';

import React, { useEffect } from 'react';
import { X, Printer, Crown, BookOpen, Star, Sparkles } from 'lucide-react';
import { LeaderboardResponseData } from '../types/leaderboard.types';

interface PrintableLeaderboardPosterProps {
  data: LeaderboardResponseData | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PrintableLeaderboardPoster: React.FC<PrintableLeaderboardPosterProps> = ({
  data,
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !data) return null;

  const isFemale = data.gender === 'FEMALE';
  const posterTitle = isFemale
    ? 'لَوْحَةُ شَرَفِ حَافِظَاتِ القُرْآنِ الكَرِيم'
    : 'لَوْحَةُ شَرَفِ فُرْسَانِ القُرْآنِ الكَرِيم';

  const periodLabel = data.period === 'MONTHLY' ? 'أوائل الشهر الحالي' : 'لوحة الشرف العامة للمركز';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static"
    >
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 6mm;
          }
          body {
            background: #ffffff !important;
          }
          body * {
            visibility: hidden;
          }
          #printable-honor-poster,
          #printable-honor-poster * {
            visibility: visible;
          }
          #printable-honor-poster {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 16px !important;
            border: 4px double #1C4B33 !important;
            box-shadow: none !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full overflow-hidden [direction:rtl] print:shadow-none print:border-none print:max-w-none my-auto"
      >
        {/* شريط أدوات التحكم (مخفي أثناء الطباعة) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-bayan-gold-400" />
            <h3 className="text-sm font-black text-bayan-gold-300">
              معاينة بوستر لوحة شرف المسجد (A4 للطباعة)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-bayan-gold-500 hover:bg-bayan-gold-400 text-slate-950 text-xs font-black shadow-md cursor-pointer transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة البوستر الرسمي</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* لوحة الملصق القابل للطباعة */}
        <div
          id="printable-honor-poster"
          className="p-6 sm:p-10 space-y-5 print:p-4 border-8 border-double border-bayan-olive-900/60 rounded-3xl m-2 bg-gradient-to-b from-[#FAF7F2] via-white to-[#FAF7F2]"
        >
          {/* ترويسة المسجد أو المركز */}
          <div className="text-center space-y-1.5 border-b-2 border-bayan-olive-900/40 pb-4">
            <div className="text-[11px] font-mono tracking-widest text-bayan-gold-700 font-bold mb-1">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </div>
            <div className="flex items-center justify-center gap-2 text-bayan-olive-900 font-black text-sm">
              <BookOpen className="w-5 h-5 text-bayan-gold-600" />
              <span>مَسْجِدُ وَمَرْكَزُ «بَيَان» لِتَعْلِيمِ القُرْآنِ الكَرِيم</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-bayan-olive-950 tracking-tight pt-1">
              {posterTitle}
            </h1>
            <p className="text-xs font-extrabold text-slate-600">
              «وَفِي ذَٰلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ» • {periodLabel}
            </p>
          </div>

          {/* بطاقات منصة التتويج لأول 3 مراكز */}
          {data.podium.first && (
            <div className="grid grid-cols-3 gap-2.5 text-center">
              {/* المركز الثاني */}
              {data.podium.second ? (
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-300 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 inline-block mb-1">
                      🥈 المركز الثاني
                    </span>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                      {data.podium.second.studentName}
                    </h3>
                    <p className="text-[10px] text-slate-500 font-medium truncate">
                      {data.podium.second.halaqahName}
                    </p>
                  </div>
                  <div className="text-[11px] font-black text-bayan-olive-900 pt-1">
                    {data.podium.second.compositeScore}%
                  </div>
                </div>
              ) : <div />}

              {/* المركز الأول */}
              <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-400 flex flex-col justify-between shadow-2xs">
                <div>
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500 text-white inline-flex items-center gap-1 mb-1">
                    <Crown className="w-3 h-3 text-amber-200" />
                    <span>🥇 المركز الأول</span>
                  </span>
                  <h2 className="text-sm sm:text-base font-black text-bayan-olive-950 truncate">
                    {data.podium.first.studentName}
                  </h2>
                  <p className="text-[10px] text-slate-600 font-bold truncate">
                    {data.podium.first.halaqahName}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    الشيخ: {data.podium.first.teacherName}
                  </p>
                </div>
                <div className="text-xs sm:text-sm font-black text-amber-800 pt-1">
                  مؤشر الإتقان: {data.podium.first.compositeScore}%
                </div>
              </div>

              {/* المركز الثالث */}
              {data.podium.third ? (
                <div className="p-3 rounded-2xl bg-amber-50/50 border border-amber-200 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 inline-block mb-1">
                      🥉 المركز الثالث
                    </span>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                      {data.podium.third.studentName}
                    </h3>
                    <p className="text-[10px] text-slate-500 font-medium truncate">
                      {data.podium.third.halaqahName}
                    </p>
                  </div>
                  <div className="text-[11px] font-black text-bayan-olive-900 pt-1">
                    {data.podium.third.compositeScore}%
                  </div>
                </div>
              ) : <div />}
            </div>
          )}

          {/* جدول قائمة الشرف */}
          <div className="rounded-xl border border-slate-300 overflow-hidden shadow-2xs">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-bayan-olive-900 text-white font-bold">
                  <th className="py-2 px-3 text-center w-14">الترتيب</th>
                  <th className="py-2 px-3">الاسم المبارك</th>
                  <th className="py-2 px-3">الحلقة القرآنية</th>
                  <th className="py-2 px-3">الشيخ المحفّظ</th>
                  <th className="py-2 px-3 text-center">المحفوظ</th>
                  <th className="py-2 px-3 text-center w-24">مؤشر الإتقان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-semibold text-slate-800 bg-white">
                {data.leaderboard.map((s) => (
                  <tr key={s.studentId} className="even:bg-slate-50/70">
                    <td className="py-1.5 px-3 text-center font-black">
                      {s.rank === 1 ? '🥇 1' : s.rank === 2 ? '🥈 2' : s.rank === 3 ? '🥉 3' : s.rank}
                    </td>
                    <td className="py-1.5 px-3 font-black text-slate-900">{s.studentName}</td>
                    <td className="py-1.5 px-3 text-slate-700">{s.halaqahName}</td>
                    <td className="py-1.5 px-3 text-slate-600">{s.teacherName}</td>
                    <td className="py-1.5 px-3 text-center text-amber-800 font-bold">{s.memorizedJuzCount} أجزاء</td>
                    <td className="py-1.5 px-3 text-center font-black text-bayan-olive-950">
                      {s.compositeScore}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* رسالة تهنئة ختامية */}
          <div className="text-center pt-2 border-t border-slate-200/80 space-y-1">
            <p className="text-[11px] font-bold text-bayan-olive-950">
              «بَارَكَ اللَّهُ فِي جُهُودِ أَبْنَائِنَا وَبَنَاتِنَا وَمَحَافِظِيهِمْ، وَجَعَلَهُمْ مِنْ أَهْلِ القُرْآنِ الَّذِينَ هُمْ أَهْلُ اللَّهِ وَخَاصَّتُهُ»
            </p>
            <p className="text-[9px] text-slate-400 font-medium">
              إدارة مركز ومسجد بيان • صدر بتاريخ {new Date().toLocaleDateString('ar-EG')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
