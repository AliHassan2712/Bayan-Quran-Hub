'use client';

import React from 'react';
import { Halaqah } from '../types/halaqah.types';
import { HalaqahCard } from './HalaqahCard';
import { BookOpen } from 'lucide-react';

interface HalaqatGridProps {
  halaqat: Halaqah[];
  isLoading: boolean;
  onEdit?: (halaqah: Halaqah) => void;
  onDelete?: (halaqah: Halaqah) => void;
  canManage?: boolean;
  searchTerm?: string;
  selectedGender?: string;
}

export const HalaqatGrid: React.FC<HalaqatGridProps> = ({
  halaqat,
  isLoading,
  onEdit,
  onDelete,
  canManage = false,
  searchTerm = '',
  selectedGender = 'ALL',
}) => {
  if (halaqat.length === 0) {
    return (
      <div className="py-20 text-center text-slate-500 flex flex-col items-center justify-center gap-3 border border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
        <div className="w-14 h-14 rounded-2xl bg-white text-slate-400 flex items-center justify-center shadow-2xs border border-slate-200">
          <BookOpen className="w-7 h-7 text-slate-400" />
        </div>
        <span className="font-bold text-slate-900 text-base">
          {searchTerm || selectedGender !== 'ALL'
            ? 'لا توجد حلقات مطابقة للبحث أو الفئة المحددة'
            : 'لا توجد حلقات قرآنية مسجلة حالياً'}
        </span>
        <span className="text-xs text-slate-500 max-w-sm">
          {searchTerm || selectedGender !== 'ALL'
            ? 'جرّب كتابة اسم آخر أو اختيار فئة مختلفة (بنين / بنات)'
            : 'استخدم زر "افتتاح حلقة جديدة" لافتتاح أول حلقة في المركز'}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 transition-opacity duration-200 ${
        isLoading ? 'opacity-50' : 'opacity-100'
      }`}
    >
      {halaqat.map((h) => (
        <HalaqahCard
          key={h.id}
          halaqah={h}
          onEdit={onEdit}
          onDelete={onDelete}
          canManage={canManage}
        />
      ))}
    </div>
  );
};
