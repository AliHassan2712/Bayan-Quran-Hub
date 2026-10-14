'use client';

import React from 'react';

export interface FilterTabOption {
  label: string;
  value: string;
  count?: number;
}

export interface FilterTabsProps {
  tabs: FilterTabOption[];
  selected: string;
  onChange: (value: string) => void;
  className?: string;
}

export const FilterTabs: React.FC<FilterTabsProps> = ({
  tabs,
  selected,
  onChange,
  className = '',
}) => {
  return (
    <div
      className={`flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs scrollbar-none select-none ${className}`}
    >
      {tabs.map((tab) => {
        const isSelected = selected === tab.value;
        return (
          <button
            type="button"
            key={tab.value}
            onClick={() => onChange(tab.value)}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
              isSelected
                ? 'bg-bayan-olive-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`text-[11px] px-1.5 py-0.2 rounded-full font-sans ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200/80 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
