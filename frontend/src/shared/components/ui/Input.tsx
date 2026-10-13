import React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      startIcon,
      endIcon,
      id,
      disabled,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);

    return (
      <div className="w-full text-right space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-bold text-slate-700 tracking-wide select-none"
          >
            {label}
          </label>
        )}

        <div className="relative rounded-xl shadow-xs">
          {startIcon && (
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none transition-colors">
              {startIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            disabled={disabled}
            className={cn(
              'w-full h-11 sm:h-11 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 text-right',
              'hover:border-slate-300 focus:bg-white',
              'focus:border-bayan-olive-800 focus:outline-none focus:ring-2 focus:ring-bayan-olive-800/15',
              startIcon && 'pr-11',
              endIcon && 'pl-11',
              error && 'border-red-500 hover:border-red-600 focus:border-red-600 focus:ring-red-500/15',
              disabled && 'bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200',
              className
            )}
            {...props}
          />

          {endIcon && (
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 flex items-center justify-center">
              {endIcon}
            </div>
          )}
        </div>

        {error && (
          <p className="text-[11px] text-red-600 font-semibold leading-tight animate-in fade-in duration-150">
            {error}
          </p>
        )}

        {!error && helperText && (
          <p className="text-[11px] text-slate-500 leading-tight">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
