'use client';

import React from 'react';
import { Search, Loader2, X } from 'lucide-react';

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  isLoading?: boolean;
  onClear?: () => void;
  className?: string;
  autoFocus?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'بحث فوري...',
  isLoading = false,
  onClear,
  className = '',
  autoFocus = false,
}) => {
  const handleClear = () => {
    onChange('');
    if (onClear) onClear();
  };

  return (
    <div className={`relative flex-1 max-w-md ${className}`}>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="w-full text-xs sm:text-sm rounded-2xl bg-slate-50 border border-slate-200 pl-9 pr-10 py-2.5 text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive-600 focus:bg-white transition-all font-sans"
      />
      <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />

      {isLoading ? (
        <Loader2 className="w-4 h-4 text-bayan-olive-700 animate-spin absolute left-3 top-1/2 -translate-y-1/2" />
      ) : value ? (
        <button
          type="button"
          onClick={handleClear}
          className="w-4 h-4 text-slate-400 hover:text-slate-600 absolute left-3 top-1/2 -translate-y-1/2 cursor-pointer transition-colors"
          title="مسح البحث"
        >
          <X className="w-4 h-4" />
        </button>
      ) : null}
    </div>
  );
};
