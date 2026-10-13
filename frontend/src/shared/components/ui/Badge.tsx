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
    olive: 'bg-bayan-olive-50 text-bayan-olive-900 border-bayan-olive-200/80',
    gold: 'bg-bayan-gold-50 text-bayan-gold-900 border-bayan-gold-200/80',
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    amber: 'bg-amber-50 text-amber-800 border-amber-200/80',
    slate: 'bg-slate-100 text-slate-800 border-slate-200',
    red: 'bg-red-50 text-red-800 border-red-200',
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
