'use client';

import React from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { PaginationMeta } from '../../types/api.types';

export interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
  itemName?: string;
  className?: string;
}

function getPaginationRange(current: number, total: number): (number | string)[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | string)[] = [];
  if (current <= 4) {
    for (let i = 1; i <= 5; i++) pages.push(i);
    pages.push('...');
    pages.push(total);
  } else if (current >= total - 3) {
    pages.push(1);
    pages.push('...');
    for (let i = total - 4; i <= total; i++) pages.push(i);
  } else {
    pages.push(1);
    pages.push('...');
    pages.push(current - 1);
    pages.push(current);
    pages.push(current + 1);
    pages.push('...');
    pages.push(total);
  }
  return pages;
}

export const Pagination: React.FC<PaginationProps> = ({
  pagination,
  onPageChange,
  isLoading = false,
  itemName = 'سجل',
  className = '',
}) => {
  const totalCount = pagination.totalItems ?? pagination.totalUsers ?? 0;
  const fromItem =
    totalCount === 0 ? 0 : (pagination.currentPage - 1) * pagination.limit + 1;
  const toItem = Math.min(pagination.currentPage * pagination.limit, totalCount);

  const pages = getPaginationRange(pagination.currentPage, pagination.totalPages);

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 text-xs sm:text-sm select-none ${className}`}
    >
      {/* Range Information */}
      <div className="text-slate-500 font-medium text-xs">
        {totalCount > 0 ? (
          <span>
            عرض <strong className="text-slate-900 font-bold">{fromItem}</strong> إلى{' '}
            <strong className="text-slate-900 font-bold">{toItem}</strong> من أصل{' '}
            <strong className="text-slate-900 font-bold">{totalCount}</strong> {itemName}
          </span>
        ) : (
          <span>لا توجد سجلات للعرض</span>
        )}
      </div>

      {/* Navigation Buttons */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center gap-1.5" dir="rtl">
          {/* Previous Page */}
          <button
            type="button"
            onClick={() => onPageChange(pagination.currentPage - 1)}
            disabled={!pagination.hasPrevPage || isLoading}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all font-bold text-xs cursor-pointer shadow-2xs"
          >
            <ChevronRight className="w-4 h-4" />
            <span>السابق</span>
          </button>

          {/* Page Numbers */}
          <div className="flex items-center gap-1">
            {pages.map((p, idx) => {
              if (p === '...') {
                return (
                  <span
                    key={`dots-${idx}`}
                    className="px-2 py-1 text-slate-400 font-bold"
                  >
                    ...
                  </span>
                );
              }
              const pageNum = p as number;
              const isActive = pageNum === pagination.currentPage;
              return (
                <button
                  type="button"
                  key={pageNum}
                  onClick={() => onPageChange(pageNum)}
                  disabled={isLoading}
                  className={`min-w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center transition-all cursor-pointer ${
                    isActive
                      ? 'bg-bayan-olive-900 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          {/* Next Page */}
          <button
            type="button"
            onClick={() => onPageChange(pagination.currentPage + 1)}
            disabled={!pagination.hasNextPage || isLoading}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all font-bold text-xs cursor-pointer shadow-2xs"
          >
            <span>التالي</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
