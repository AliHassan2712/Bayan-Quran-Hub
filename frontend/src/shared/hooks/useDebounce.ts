'use client';

import { useState, useEffect } from 'react';

/**
 * خطاف useDebounce
 * يؤخر تحديث القيمة حتى تنقضي مدة `delay` بالملي ثانية
 * منذ آخر مرة تم فيها تعديل القيمة.
 */
export function useDebounce<T>(value: T, delay: number = 400): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
