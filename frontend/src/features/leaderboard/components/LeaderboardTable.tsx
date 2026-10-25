'use client';

import React from 'react';
import { Award, BookOpen, User, CheckCircle2, Star } from 'lucide-react';
import { StudentRankItem } from '../types/leaderboard.types';

interface LeaderboardTableProps {
  students: StudentRankItem[];
  gender: 'MALE' | 'FEMALE';
}

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  students,
  gender,
}) => {
  const isFemale = gender === 'FEMALE';

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
      {/* Table Header */}
      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              {isFemale ? 'قائمة شرف حافظات القرآن الكريم' : 'قائمة شرف فرسان القرآن الكريم'}
            </h3>
            <p className="text-[11px] text-slate-400 font-semibold">
              ترتيب الطلاب وفق المؤشر المركب لدرجات التسميع، الإنجاز، والمواظبة على الحضور
            </p>
          </div>
        </div>

        <span className="text-xs font-bold text-slate-400">
          أفضل {students.length} طلاب
        </span>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-50/80 text-[11px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-100">
              <th className="py-3.5 px-5 text-center">الترتيب</th>
              <th className="py-3.5 px-4">{isFemale ? 'اسم الطالبة' : 'اسم الطالب'}</th>
              <th className="py-3.5 px-4">الحلقة القرآنية</th>
              <th className="py-3.5 px-4">المستوى والمحفوظ</th>
              <th className="py-3.5 px-4">معدل التسميع</th>
              <th className="py-3.5 px-4">نسبة الحضور</th>
              <th className="py-3.5 px-5 text-center">مؤشر الإتقان العام</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-xs">
            {students.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400 font-semibold">
                  لا توجد سجلات كافية لعرض لوحة الشرف حالياً
                </td>
              </tr>
            ) : (
              students.map((st) => {
                const isTopThree = st.rank <= 3;
                const rankPill = {
                  1: 'bg-amber-500 text-white shadow-xs',
                  2: 'bg-slate-500 text-white shadow-xs',
                  3: 'bg-amber-800 text-white shadow-xs',
                }[st.rank] || 'bg-slate-100 text-slate-700';

                return (
                  <tr
                    key={st.studentId}
                    className={`hover:bg-slate-50/70 transition-colors ${
                      isTopThree ? 'bg-amber-50/20' : ''
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3.5 px-5 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-black ${rankPill}`}
                      >
                        {st.rank === 1 ? '🥇' : st.rank === 2 ? '🥈' : st.rank === 3 ? '🥉' : st.rank}
                      </span>
                    </td>

                    {/* Student Name & Title Badge */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-bayan-olive-900 text-bayan-gold-400 font-extrabold text-xs flex items-center justify-center shadow-2xs shrink-0">
                          {st.studentName.charAt(0)}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block leading-tight">
                            {st.studentName}
                          </span>
                          <span className="text-[10px] text-bayan-olive-800 font-semibold inline-block mt-0.5">
                            {st.badgeTitle}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Halaqah & Teacher */}
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-800 block leading-tight">
                        {st.halaqahName}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">
                        الشيخ: {st.teacherName}
                      </span>
                    </td>

                    {/* Level & Memorized Juz */}
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-amber-700 block text-xs">
                        {st.memorizedJuzCount} أجزاء منجزة
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium block">
                        {st.currentLevel}
                      </span>
                    </td>

                    {/* Recitation Score */}
                    <td className="py-3.5 px-4">
                      <span className="font-black text-slate-900 text-sm">
                        {st.averageScore}%
                      </span>
                      <span className="text-[10px] text-slate-400 block font-medium">
                        من {st.totalRecitations} جلسة
                      </span>
                    </td>

                    {/* Attendance Rate */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-bold text-slate-800">
                          {st.attendanceRate}%
                        </span>
                      </div>
                    </td>

                    {/* Composite Mastery Score */}
                    <td className="py-3.5 px-5 text-center">
                      <div className="inline-flex items-center justify-center px-3 py-1 rounded-xl bg-bayan-olive-900 text-bayan-gold-400 font-black text-sm shadow-2xs">
                        {st.compositeScore}%
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
