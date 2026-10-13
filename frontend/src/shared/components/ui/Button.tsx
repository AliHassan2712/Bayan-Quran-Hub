import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'gold' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'start' | 'end';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      children,
      icon,
      iconPosition = 'start',
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-bold rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed select-none active:scale-[0.98] cursor-pointer';

    const variants = {
      primary:
        'bg-[#1C4B33] hover:bg-[#143725] active:bg-[#0A2015] text-white shadow-sm hover:shadow-md focus:ring-bayan-olive-800/40 border border-bayan-olive-900/50',
      gold:
        'bg-[#C28E5C] hover:bg-[#A87445] active:bg-[#875A34] text-white shadow-sm hover:shadow-md focus:ring-bayan-gold-500/40 border border-bayan-gold-600/30',
      outline:
        'bg-white hover:bg-bayan-ivory text-slate-800 border border-slate-200 hover:border-slate-300 shadow-xs focus:ring-bayan-olive-800/20',
      ghost:
        'bg-transparent hover:bg-bayan-olive-50 text-slate-700 hover:text-bayan-olive-900 focus:ring-bayan-olive-800/20',
      danger:
        'bg-red-600 hover:bg-red-700 text-white shadow-sm focus:ring-red-500/40',
    };

    const sizes = {
      sm: 'text-xs px-3.5 py-2 gap-1.5 h-9',
      md: 'text-sm px-5 py-2.5 gap-2 h-11',
      lg: 'text-base px-6 py-3 gap-2.5 h-12',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        {!isLoading && icon && iconPosition === 'start' && (
          <span className="shrink-0 flex items-center">{icon}</span>
        )}
        <span className="truncate">{children}</span>
        {!isLoading && icon && iconPosition === 'end' && (
          <span className="shrink-0 flex items-center">{icon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
