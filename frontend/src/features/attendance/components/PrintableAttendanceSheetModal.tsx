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

  // الإغلاق عند الضغط على مفتاح Escape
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
        {/* ترويسة عناصر التحكم (مخفية عند الطباعة) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-bayan-gold-500/20 text-bayan-gold-400 flex items-center justify-center border border-bayan-gold-500/30">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-bayan-gold-300">
                كشف الحضور والغياب الشهري للحلقة (A4 أفقي)
              </h3>
              <p className="text-xs text-slate-400">
                مجهز للطباعة الورقية الرسمية بمقاس A4 أفقي وأعلى درجات الوضوح
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              placeholder="الشهر والسنة"
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-white text-xs focus:outline-none focus:border-bayan-gold-500"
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

        {/* أنماط الطباعة لورق A4 أفقي */}
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            @page {
              size: A4 landscape;
              margin: 8mm;
            }
            body * {
              visibility: hidden !important;
            }
            #printable-attendance-sheet, #printable-attendance-sheet * {
              visibility: visible !important;
            }
            #printable-attendance-sheet {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
              color: black !important;
              box-shadow: none !important;
            }
            .print\\:hidden {
              display: none !important;
            }
          }
        `}} />

        {/* مساحة الكشف القابل للطباعة */}
        <div className="p-4 sm:p-6 bg-white overflow-x-auto print:p-0">
          <div
            id="printable-attendance-sheet"
            className="w-full min-w-[980px] border-2 border-slate-900 p-5 rounded-lg text-slate-900 bg-white"
          >
            {/* الترويسة */}
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-3">
              <div className="text-right">
                <div className="text-xs text-slate-500 font-bold mb-0.5">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
                <h1 className="text-lg font-black tracking-tight text-bayan-olive-950">
                  مَسْجِدُ وَمَرْكَزُ بَيَانٍ لِتَعْلِيمِ القُرْآنِ الكَرِيمِ
                </h1>
                <p className="text-[11px] font-bold text-slate-600">
                  إدارة الشؤون التعليمية • سجل متابعة الحضور والغياب الميداني
                </p>
              </div>

              <div className="text-center px-5 py-2 border-2 border-slate-900 rounded-xl bg-slate-50 shadow-xs">
                <h2 className="text-sm font-black text-slate-950">
                  كَشْفُ الحُضُورِ وَالغِيَابِ الشَّهْرِيِّ
                </h2>
                <span className="text-xs font-bold text-bayan-gold-900 block mt-0.5">
                  شهر: {selectedMonth}
                </span>
              </div>

              <div className="text-left text-xs font-bold text-slate-800 space-y-1 bg-slate-50 p-2.5 rounded-lg border border-slate-300">
                <div>الحلقة: <span className="font-extrabold text-bayan-olive-900">{halaqahName}</span></div>
                <div>المحفّظ: <span className="font-extrabold text-slate-900">{teacherName}</span></div>
                <div>القاعة: <span className="font-medium text-slate-600">{roomName}</span></div>
              </div>
            </div>

            {/* شبكة كشف الحضور */}
            <table className="w-full border-collapse border border-slate-800 text-center text-xs">
              <thead>
                <tr className="bg-slate-100 font-bold border-b border-slate-800 text-[11px]">
                  <th className="border border-slate-800 py-1.5 px-1 w-7">#</th>
                  <th className="border border-slate-800 py-1.5 px-3 text-right min-w-[150px]">اسم الطالب</th>
                  {daysInMonth.map((day) => (
                    <th key={day} className="border border-slate-800 py-1 w-[26px] text-[10px]">
                      {day}
                    </th>
                  ))}
                  <th className="border border-slate-800 py-1.5 px-1.5 w-12 bg-emerald-50 text-emerald-950">حضور</th>
                  <th className="border border-slate-800 py-1.5 px-1.5 w-12 bg-rose-50 text-rose-950">غياب</th>
                  <th className="border border-slate-800 py-1.5 px-1.5 w-12 bg-amber-50 text-amber-950">عذر</th>
                  <th className="border border-slate-800 py-1.5 px-2 min-w-[100px]">الملاحظات</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st, idx) => (
                  <tr key={st.id} className="border-b border-slate-400 hover:bg-slate-50">
                    <td className="border border-slate-800 py-1.5 font-bold text-[11px] bg-slate-50">{idx + 1}</td>
                    <td className="border border-slate-800 py-1.5 px-2 text-right font-bold text-slate-900">
                      {st.name}
                    </td>
                    {daysInMonth.map((day) => (
                      <td key={day} className="border border-slate-400 py-1.5 text-center">
                        {/* خلية فارغة لوضع علامة الصح يدويًا */}
                      </td>
                    ))}
                    <td className="border border-slate-800 py-1.5 font-bold bg-emerald-50/40"></td>
                    <td className="border border-slate-800 py-1.5 font-bold bg-rose-50/40"></td>
                    <td className="border border-slate-800 py-1.5 font-bold bg-amber-50/40"></td>
                    <td className="border border-slate-800 py-1.5"></td>
                  </tr>
                ))}
                {/* صفوف فارغة إضافية للطلاب الحاضرين دون موعد أو المسجلين حديثًا */}
                {[1, 2, 3].map((extra) => (
                  <tr key={`extra-${extra}`} className="border-b border-slate-400">
                    <td className="border border-slate-800 py-1.5 font-bold text-slate-400 text-[11px]">
                      {students.length + extra}
                    </td>
                    <td className="border border-slate-800 py-1.5 px-2 text-right text-slate-300">
                      ........................
                    </td>
                    {daysInMonth.map((day) => (
                      <td key={day} className="border border-slate-400 py-1.5"></td>
                    ))}
                    <td className="border border-slate-800 py-1.5 bg-slate-50"></td>
                    <td className="border border-slate-800 py-1.5 bg-slate-50"></td>
                    <td className="border border-slate-800 py-1.5 bg-slate-50"></td>
                    <td className="border border-slate-800 py-1.5"></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* دليل الرموز والتواقيع */}
            <div className="mt-3 pt-3 border-t-2 border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-3 text-[11px] text-slate-700 font-bold bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-300">
                <span className="text-slate-900">دليل الرموز:</span>
                <span className="text-emerald-700">✓ حاضر</span>
                <span className="text-rose-700">غ غائب</span>
                <span className="text-amber-700">ع معذور</span>
                <span className="text-blue-700">م متأخر</span>
              </div>

              <div className="flex items-center gap-10 font-bold text-slate-900">
                <div className="text-center">
                  <span className="block mb-3 text-[11px]">توقيع شيخ الحلقة:</span>
                  <div className="w-28 border-b-2 border-slate-700" />
                </div>
                <div className="text-center">
                  <span className="block mb-3 text-[11px]">توقيع المشرف التعليمي:</span>
                  <div className="w-28 border-b-2 border-slate-700" />
                </div>
                <div className="text-center">
                  <span className="block mb-3 text-[11px]">اعتماد الإدارة والختم:</span>
                  <div className="w-24 h-9 border border-dashed border-slate-500 rounded-lg flex items-center justify-center text-[10px] text-slate-400">
                    ختم المركز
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
