'use client';

import React, { useState, useEffect } from 'react';
import { X, Printer, CalendarCheck2 } from 'lucide-react';

interface StudentRosterItem {
  id: string;
  name: string;
  attendanceRate?: number;
}

interface PrintableAttendanceSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  halaqahName?: string;
  teacherName?: string;
  roomName?: string;
  students?: StudentRosterItem[];
}

export const PrintableAttendanceSheetModal: React.FC<PrintableAttendanceSheetModalProps> = ({
  isOpen,
  onClose,
  halaqahName = 'حلقة النور الجامعة',
  teacherName = 'الشيخ أحمد محمود',
  roomName = 'قاعة الإمام نافع (المصلى الشرقي)',
  students = [
    { id: '1', name: 'عمر خالد محمود' },
    { id: '2', name: 'زياد أحمد النجار' },
    { id: '3', name: 'يوسف عبد الله المصري' },
    { id: '4', name: 'حمزة مصطفى رضوان' },
    { id: '5', name: 'إبراهيم خليل شاهين' },
  ],
}) => {
  const [selectedMonth, setSelectedMonth] = useState('أكتوبر 2026 / ربيع الآخر 1448هـ');
  const daysInMonth = Array.from({ length: 30 }, (_, i) => i + 1);

  // Close on Escape key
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
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto"
      >
        {/* Controls Header (Hidden in Print) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-bayan-gold-500/20 text-bayan-gold-400 flex items-center justify-center border border-bayan-gold-500/30">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-bayan-gold-300">
                كشف الحضور والغياب الشهري للحلقة (A4 Landscape)
              </h3>
              <p className="text-xs text-slate-400">
                مسودة ورقية رسمية مجهزة لطباعة كشف الحلقة وتسجيل الحضور الميداني
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-white text-xs focus:outline-none"
            />
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-bayan-gold-500 hover:bg-bayan-gold-600 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة الكشف</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Sheet Canvas */}
        <div className="p-4 sm:p-8 bg-white overflow-x-auto print:p-0">
          <div className="w-full min-w-[950px] border-2 border-slate-900 p-6 rounded-lg text-slate-900">
            {/* Header */}
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-4">
              <div>
                <h1 className="text-xl font-black tracking-tight text-bayan-olive-950">
                  مَسْجِدُ وَمَرْكَزُ بَيَانٍ لِتَعْلِيمِ القُرْآنِ الكَرِيمِ
                </h1>
                <p className="text-xs font-bold text-slate-600 mt-0.5">
                  إدارة الشؤون التعليمية وحلقات الإتقان القرآني
                </p>
              </div>

              <div className="text-center px-4 py-1.5 border-2 border-slate-800 rounded-lg bg-slate-50">
                <h2 className="text-base font-extrabold text-slate-900">
                  كَشْفُ الحُضُورِ وَالغِيَابِ الشَّهْرِيِّ
                </h2>
                <span className="text-xs font-bold text-bayan-gold-800 block">
                  شهر: {selectedMonth}
                </span>
              </div>

              <div className="text-left text-xs font-bold text-slate-700 space-y-0.5">
                <div>الحلقة: <span className="font-extrabold text-slate-900">{halaqahName}</span></div>
                <div>المحفّظ: <span className="font-extrabold text-slate-900">{teacherName}</span></div>
                <div>القاعة: <span className="font-normal text-slate-600">{roomName}</span></div>
              </div>
            </div>

            {/* Roster Grid */}
            <table className="w-full border-collapse border border-slate-800 text-center text-xs">
              <thead>
                <tr className="bg-slate-100 font-bold border-b border-slate-800">
                  <th className="border border-slate-800 py-1.5 px-2 w-8">#</th>
                  <th className="border border-slate-800 py-1.5 px-3 text-right w-48">اسم الطالب</th>
                  {daysInMonth.map((day) => (
                    <th key={day} className="border border-slate-800 py-1 w-6 text-[10px]">
                      {day}
                    </th>
                  ))}
                  <th className="border border-slate-800 py-1.5 px-2 w-14">حضور</th>
                  <th className="border border-slate-800 py-1.5 px-2 w-14">غياب</th>
                  <th className="border border-slate-800 py-1.5 px-3 w-32">الملاحظات</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st, idx) => (
                  <tr key={st.id} className="border-b border-slate-400 hover:bg-slate-50">
                    <td className="border border-slate-800 py-2 font-bold">{idx + 1}</td>
                    <td className="border border-slate-800 py-2 px-3 text-right font-extrabold">
                      {st.name}
                    </td>
                    {daysInMonth.map((day) => (
                      <td key={day} className="border border-slate-400 py-2">
                        {/* Empty cell for physical checkmark */}
                      </td>
                    ))}
                    <td className="border border-slate-800 py-2 font-bold bg-slate-50"></td>
                    <td className="border border-slate-800 py-2 font-bold bg-slate-50"></td>
                    <td className="border border-slate-800 py-2"></td>
                  </tr>
                ))}
                {/* Additional Blank Rows for Walk-in or newly enrolled students */}
                {[1, 2, 3].map((extra) => (
                  <tr key={`extra-${extra}`} className="border-b border-slate-400">
                    <td className="border border-slate-800 py-2 font-bold text-slate-400">
                      {students.length + extra}
                    </td>
                    <td className="border border-slate-800 py-2 px-3 text-right text-slate-300">
                      ........................
                    </td>
                    {daysInMonth.map((day) => (
                      <td key={day} className="border border-slate-400 py-2"></td>
                    ))}
                    <td className="border border-slate-800 py-2 bg-slate-50"></td>
                    <td className="border border-slate-800 py-2 bg-slate-50"></td>
                    <td className="border border-slate-800 py-2"></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Symbols Key & Signatures */}
            <div className="mt-4 pt-4 border-t border-slate-400 flex items-center justify-between text-xs">
              <div className="flex items-center gap-4 text-[11px] text-slate-600 font-bold">
                <span>مفتاح الرموز:</span>
                <span className="flex items-center gap-1">✓ حاضر</span>
                <span className="flex items-center gap-1">غ غائب</span>
                <span className="flex items-center gap-1">ع معذور</span>
                <span className="flex items-center gap-1">م متأخر</span>
              </div>

              <div className="flex items-center gap-12 font-bold">
                <div className="text-center">
                  <span className="block mb-4">توقيع شيخ الحلقة:</span>
                  <div className="w-28 border-b border-slate-600" />
                </div>
                <div className="text-center">
                  <span className="block mb-4">توقيع المشرف التعليمي:</span>
                  <div className="w-28 border-b border-slate-600" />
                </div>
                <div className="text-center">
                  <span className="block mb-4">ختم المركز:</span>
                  <div className="w-20 h-10 border border-dashed border-slate-400 rounded-lg flex items-center justify-center text-[10px] text-slate-400">
                    ختم الاعتماد
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
