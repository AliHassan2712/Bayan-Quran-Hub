'use client';

import React from 'react';
import { BookOpen, Users, Clock, MapPin, ChevronLeft } from 'lucide-react';

export const UpcomingHalaqatWidget: React.FC = () => {
  const halaqat = [
    {
      id: 'h1',
      title: 'حلقة الإتقان والتجويد',
      teacher: 'الشيخ أحمد المصطفى',
      time: '04:00 م - 05:30 م',
      period: 'بعد العصر',
      studentsCount: 14,
      capacity: 15,
      room: 'قاعة الإمام نافع',
      status: 'upcoming',
    },
    {
      id: 'h2',
      title: 'حلقة جزء عم للأشبال',
      teacher: 'الشيخ عثمان الحافظ',
      time: '04:15 م - 05:45 م',
      period: 'بعد العصر',
      studentsCount: 12,
      capacity: 12,
      room: 'قاعة الإمام عاصم',
      status: 'full',
    },
    {
      id: 'h3',
      title: 'حلقة الحفاظ الكبرى (مراجعة)',
      teacher: 'الشيخ رضوان البدري',
      time: '06:15 م - 07:45 م',
      period: 'بعد المغرب',
      studentsCount: 16,
      capacity: 18,
      room: 'المصلى الرئيسي',
      status: 'upcoming',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-bayan-olive-50 text-bayan-olive-800 flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 leading-tight">
              جدول حلقات اليوم
            </h3>
            <span className="text-[10px] text-slate-400">الجلسات المباشرة القادمة</span>
          </div>
        </div>

        <span className="text-[10px] font-bold text-bayan-olive-800 hover:underline cursor-pointer flex items-center gap-0.5">
          عرض الجدول كاملاً
          <ChevronLeft className="w-3 h-3" />
        </span>
      </div>

      <div className="mt-3 space-y-3">
        {halaqat.map((item) => (
          <div
            key={item.id}
            className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 hover:border-bayan-olive-300 transition-all text-right"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-900">
                {item.title}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-bayan-gold-50 text-bayan-gold-800 border border-bayan-gold-200">
                {item.period}
              </span>
            </div>

            <p className="text-[11px] text-slate-600 mt-1 font-medium">
              المحفّظ: <span className="font-bold text-bayan-olive-900">{item.teacher}</span>
            </p>

            <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-200/50 text-[10px] text-slate-500">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>{item.time}</span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  <span>{item.room}</span>
                </div>

                <div className="flex items-center gap-1 font-bold text-slate-700">
                  <Users className="w-3 h-3 text-slate-400" />
                  <span>
                    {item.studentsCount}/{item.capacity}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
