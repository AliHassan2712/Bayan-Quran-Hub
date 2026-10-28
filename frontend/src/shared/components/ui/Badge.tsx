import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'olive' | 'gold' | 'emerald' | 'amber' | 'slate' | 'red';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'olive',
  size = 'md',
  icon,
  children,
  ...props
}) => {
  const variants = {
    olive: 'bg-[#1C4B33]/10 text-[#1C4B33] border-[#1C4B33]/20',
    gold: 'bg-[#C28E5C]/10 text-[#875A34] border-[#C28E5C]/25',
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200/70',
    amber: 'bg-amber-50 text-amber-800 border-amber-200/70',
    slate: 'bg-stone-100 text-stone-700 border-stone-200/70',
    red: 'bg-rose-50 text-rose-800 border-rose-200/70',
  };

  const sizes = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center font-semibold rounded-lg border leading-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
