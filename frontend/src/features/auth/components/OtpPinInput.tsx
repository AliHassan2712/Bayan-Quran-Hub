'use client';

import React, { useRef, useState, useEffect } from 'react';
import { cn } from '@/shared';

interface OtpPinInputProps {
  length?: number;
  value: string;
  onChange: (otp: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  autoFocus?: boolean;
}

export const OtpPinInput: React.FC<OtpPinInputProps> = ({
  length = 6,
  value,
  onChange,
  disabled = false,
  hasError = false,
  autoFocus = true,
}) => {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const [digits, setDigits] = useState<string[]>(() => {
    const arr = value.split('').slice(0, length);
    while (arr.length < length) arr.push('');
    return arr;
  });

  // المزامنة مع الخاصية value
  useEffect(() => {
    const arr = value.split('').slice(0, length);
    while (arr.length < length) arr.push('');
    setDigits(arr);
  }, [value, length]);

  // التركيز التلقائي على الحقل الأول عند التركيب (mount)
  useEffect(() => {
    if (autoFocus && inputsRef.current[0]) {
      inputsRef.current[0].focus();
    }
  }, [autoFocus]);

  const handleChange = (index: number, val: string) => {
    // قبول الأرقام فقط
    const cleanVal = val.replace(/\D/g, '');
    if (!cleanVal && val !== '') return;

    const newDigits = [...digits];
    newDigits[index] = cleanVal ? cleanVal[cleanVal.length - 1] : '';
    setDigits(newDigits);
    onChange(newDigits.join(''));

    // الانتقال إلى حقل الإدخال التالي عند التعبئة
    if (cleanVal && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        inputsRef.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowRight' && index > 0) {
      e.preventDefault();
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index < length - 1) {
      e.preventDefault();
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasteData) return;

    const newDigits = pasteData.split('');
    while (newDigits.length < length) newDigits.push('');
    setDigits(newDigits);
    onChange(newDigits.join(''));

    // التركيز على آخر حقل معبأ أو الحقل التالي
    const nextIndex = Math.min(pasteData.length, length - 1);
    inputsRef.current[nextIndex]?.focus();
  };

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-2.5 dir-ltr py-1" dir="ltr">
      {Array.from({ length }).map((_, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          disabled={disabled}
          value={digits[index] || ''}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          className={cn(
            'w-11 h-13 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-black font-mono rounded-xl border transition-all duration-200 select-none outline-none',
            'bg-white text-slate-900 shadow-xs hover:border-slate-300',
            'focus:border-bayan-olive-800 focus:ring-2 focus:ring-bayan-olive-800/15 focus:bg-white',
            hasError
              ? 'border-red-400 bg-red-50/20 text-red-900 focus:border-red-500 focus:ring-red-500/15'
              : 'border-slate-200/90',
            disabled && 'bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200'
          )}
          aria-label={`رقم التحقق ${index + 1}`}
        />
      ))}
    </div>
  );
};
