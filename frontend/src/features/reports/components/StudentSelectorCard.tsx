'use client';

import React, { useState } from 'react';
import { Sparkles, User, Loader2, Calendar, BookOpen } from 'lucide-react';
import { ReportStudentOption } from '../types/report.types';

interface StudentSelectorCardProps {
  students: ReportStudentOption[];
  selectedStudentId: string;
  onSelectStudent: (studentId: string) => void;
  onGenerateReport: (studentId: string, month: string) => void;
  isGenerating: boolean;
}

export const StudentSelectorCard: React.FC<StudentSelectorCardProps> = ({
  students,
  selectedStudentId,
  onSelectStudent,
  onGenerateReport,
  isGenerating,
}) => {
  const [month, setMonth] = useState('شوال ١٤٤٧ هـ');

  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  return (
    <div className="bg-white rounded-3xl p-6 border border-[#C28E5C]/35 shadow-sm text-stone-900 [direction:rtl]">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-5 border-b border-stone-100">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#FAF5EB] border border-[#C28E5C]/35 flex items-center justify-center text-lg">
              ✨
            </div>
            <div>
              <h2 className="text-base font-black text-[#1C4B33]">
                مولّد التقارير الذكية بالذكاء الاصطناعي (Gemini AI)
              </h2>
              <p className="text-xs text-stone-600 font-medium">
                اختر طفلاً أو طالباً لتوليد تقرير أدائي وتربوي شامل يحلل التسميع، التجويد، والحضور
              </p>
            </div>
          </div>
        </div>

        {/* زر الإجراء */}
        <button
          type="button"
          onClick={() => {
            if (selectedStudentId) {
              onGenerateReport(selectedStudentId, month);
            }
          }}
          disabled={!selectedStudentId || isGenerating}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-[#1C4B33] hover:bg-[#153826] active:scale-98 text-white rounded-2xl text-xs font-black shadow-md transition-all cursor-pointer disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#C28E5C]" />
              <span>جاري صياغة التقرير الذكي عبر Gemini AI...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-[#F5DEB3]" />
              <span>توليد التقرير التحليلي الشامل</span>
            </>
          )}
        </button>
      </div>

      {/* صف محددات الاختيار */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-5">
        {/* محدد اختيار الطالب */}
        <div>
          <label className="block text-xs font-black text-stone-800 mb-1.5">
            اختر الطالب المستهدف:
          </label>
          <div className="relative">
            <User className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none" />
            <select
              value={selectedStudentId}
              onChange={(e) => onSelectStudent(e.target.value)}
              disabled={isGenerating}
              className="w-full pr-10 pl-4 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-stone-900 font-bold text-xs focus:outline-none focus:ring-2 focus:ring-[#1C4B33] transition-all cursor-pointer"
            >
              <option value="">-- اضغط لاختيار الطالب --</option>
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} — حلقة: {st.halaqahName} ({st.currentLevel})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* محدد اختيار الفترة */}
        <div>
          <label className="block text-xs font-black text-stone-800 mb-1.5">
            الفترة / الشهر الدراسي:
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none" />
            <input
              type="text"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              disabled={isGenerating}
              placeholder="مثال: رجب ١٤٤٧ هـ أو الشهر الحالي"
              className="w-full pr-10 pl-4 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-stone-900 font-bold text-xs focus:outline-none focus:ring-2 focus:ring-[#1C4B33] transition-all"
            />
          </div>
        </div>
      </div>

      {/* شارة الملخص السريع عند اختيار طالب */}
      {selectedStudent && (
        <div className="mt-4 p-3 rounded-2xl bg-[#FAF5EB] border border-[#C28E5C]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-black text-[#1C4B33]">الطالب المختار:</span>
            <span className="font-bold text-stone-900">{selectedStudent.name}</span>
            <span className="text-stone-600 font-medium">({selectedStudent.halaqahName})</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-white border border-[#C28E5C]/30 font-bold text-[#8A633B]">
              {selectedStudent.currentLevel}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white border border-stone-200 font-mono font-bold text-stone-800">
              {selectedStudent.memorizedJuzCount} أجزاء محفوظة
            </span>
            {selectedStudent.studentPin && (
              <span className="px-2 py-0.5 rounded-md bg-[#1C4B33] text-[#F5DEB3] font-mono font-bold">
                PIN: {selectedStudent.studentPin}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
