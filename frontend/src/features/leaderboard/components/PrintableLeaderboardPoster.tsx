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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full overflow-hidden [direction:rtl] print:shadow-none print:border-none"
      >
        {/* Controls Bar (Hidden during print) */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-black text-slate-800">
              معاينة بوستر لوحة شرف المسجد للطباعة
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-bayan-olive-900 text-white text-xs font-bold hover:bg-bayan-olive-800 shadow-xs cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4 text-bayan-gold-400" />
              <span>طباعة البوستر الرسمي</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Poster Canvas */}
        <div
          id="printable-honor-poster"
          className="p-8 sm:p-12 space-y-6 print:p-6 border-8 border-double border-bayan-olive-900/40 rounded-3xl m-2 bg-gradient-to-b from-[#FAF7F2] to-white"
        >
          {/* Mosque Header */}
          <div className="text-center space-y-2 border-b-2 border-bayan-olive-900/30 pb-5">
            <div className="flex items-center justify-center gap-2 text-bayan-olive-900 font-extrabold text-sm">
              <BookOpen className="w-5 h-5 text-bayan-gold-500" />
              <span>مَسْجِدُ وَمَرْكَزُ «بَيَان» لِتَعْلِيمِ القُرْآنِ الكَرِيم</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-bayan-olive-950 tracking-tight">
              {posterTitle}
            </h1>
            <p className="text-xs font-bold text-slate-500">
              «وَفِي ذَٰلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ» • {periodLabel}
            </p>
          </div>

          {/* Top 3 Podium Announcement */}
          {data.podium.first && (
            <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-300/60 text-center space-y-2 shadow-2xs">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500 text-white text-xs font-black shadow-2xs">
                <Crown className="w-4 h-4 text-amber-200" />
                <span>المركز الأول 🥇 • {isFemale ? 'فارسة الإتقان' : 'فارس الإتقان'}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-bayan-olive-950">
                الطالب: {data.podium.first.studentName}
              </h2>
              <p className="text-xs font-bold text-slate-600">
                {data.podium.first.halaqahName} • إشراف الشيخ: {data.podium.first.teacherName}
              </p>
              <div className="flex items-center justify-center gap-6 pt-1 text-xs font-black text-bayan-olive-900">
                <span>مؤشر الإتقان: {data.podium.first.compositeScore}%</span>
                <span>•</span>
                <span>المحفوظ: {data.podium.first.memorizedJuzCount} أجزاء</span>
                <span>•</span>
                <span>متوسط التسميع: {data.podium.first.averageScore}%</span>
              </div>
            </div>
          )}

          {/* Honor Roster Table */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-bayan-olive-900 text-white font-bold">
                  <th className="py-2.5 px-3 text-center">الترتيب</th>
                  <th className="py-2.5 px-3">الاسم المبارك</th>
                  <th className="py-2.5 px-3">الحلقة</th>
                  <th className="py-2.5 px-3">المحفّظ</th>
                  <th className="py-2.5 px-3">المحفوظ</th>
                  <th className="py-2.5 px-3 text-center">مؤشر الإتقان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-semibold text-slate-800">
                {data.leaderboard.map((s) => (
                  <tr key={s.studentId} className="even:bg-slate-50/50">
                    <td className="py-2 px-3 text-center font-black">
                      {s.rank === 1 ? '🥇 الأول' : s.rank === 2 ? '🥈 الثاني' : s.rank === 3 ? '🥉 الثالث' : s.rank}
                    </td>
                    <td className="py-2 px-3 font-black text-slate-900">{s.studentName}</td>
                    <td className="py-2 px-3">{s.halaqahName}</td>
                    <td className="py-2 px-3 text-slate-600">{s.teacherName}</td>
                    <td className="py-2 px-3 text-amber-700">{s.memorizedJuzCount} أجزاء</td>
                    <td className="py-2 px-3 text-center font-black text-bayan-olive-950">
                      {s.compositeScore}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer Congratulatory Note */}
          <div className="text-center pt-3 border-t border-slate-200 space-y-1">
            <p className="text-xs font-bold text-bayan-olive-900">
              «بَارَكَ اللَّهُ فِي جُهُودِ أَبْنَائِنَا وَبَنَاتِنَا وَمَحَافِظِيهِمْ، وَجَعَلَهُمْ مِنْ أَهْلِ القُرْآنِ الَّذِينَ هُمْ أَهْلُ اللَّهِ وَخَاصَّتُهُ»
            </p>
            <p className="text-[10px] text-slate-400 font-medium">
              إدارة مركز ومسجد بيان • صدر بتاريخ {new Date().toLocaleDateString('ar-EG')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
