'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useDebounce } from './useDebounce';
import { PaginatedResult, PaginationMeta, PaginationParams } from '../types/api.types';

export interface UseDataTableOptions<T, F extends Record<string, any> = Record<string, any>> {
  /**
   * دالة جلب API التي تستقبل معاملات الترقيم والمرشحات المخصصة
   * وتُرجع كائن PaginatedResult<T> قياسيًا.
   */
  fetcher: (params: PaginationParams & F) => Promise<PaginatedResult<T>>;
  /**
   * المرشحات المخصصة الأولية (مثل { role: 'ALL', status: 'ACTIVE' })
   */
  initialFilters?: F;
  /**
   * عبارة البحث الأولية
   */
  initialSearch?: string;
  /**
   * الصفحة الأولية (الافتراضي: 1)
   */
  initialPage?: number;
  /**
   * الحد الأولي لحجم الصفحة (الافتراضي: 10)
   */
  initialLimit?: number;
  /**
   * مدة التأخير بالملي ثانية (debounce) لحقل البحث (الافتراضي: 400ms)
   */
  debounceMs?: number;
  /**
   * ما إذا كان الجلب مفعّلًا (الافتراضي: true)
   */
  enabled?: boolean;
}

export const initialPaginationMeta: PaginationMeta = {
  totalItems: 0,
  totalPages: 1,
  currentPage: 1,
  limit: 10,
  hasNextPage: false,
  hasPrevPage: false,
};

/**
 * خطاف جدول البيانات الشامل لأي كيان في منصة بَيَان.
 * يتولى البحث المؤخر (debounced)، والمرشحات المخصصة، وترقيم الصفحات من جهة الخادم،
 * ودورة حياة الطلب، ومزامنة ذاكرة التخزين المؤقت دون كود مكرر.
 */
export function useDataTable<T, F extends Record<string, any> = Record<string, any>>({
  fetcher,
  initialFilters = {} as F,
  initialSearch = '',
  initialPage = 1,
  initialLimit = 10,
  debounceMs = 400,
  enabled = true,
}: UseDataTableOptions<T, F>) {
  const [items, setItems] = useState<T[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    ...initialPaginationMeta,
    currentPage: initialPage,
    limit: initialLimit,
  });
  const [extraData, setExtraData] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // الحفاظ على استقرار مرجع دالة الجلب لتجنب الحلقات اللانهائية عند تمرير دوال مضمنة
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  // حالة البحث
  const [searchTerm, setSearchTerm] = useState<string>(initialSearch);
  const debouncedSearch = useDebounce(searchTerm, debounceMs);

  // حالة عوامل التصفية
  const [filters, setFiltersState] = useState<F>(initialFilters);

  // حالة الصفحة
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [limit, setLimit] = useState<number>(initialLimit);

  // تتبع المرشحات السابقة لاكتشاف التغييرات وإعادة تعيين الصفحة
  const prevSearchRef = useRef(debouncedSearch);
  const prevFiltersRef = useRef(JSON.stringify(filters));
  const activeRequestIdRef = useRef(0);

  // تنفيذ مستقر لعملية الجلب
  const executeFetch = useCallback(
    async (pageToFetch: number, activeFilters: F, activeSearch: string, activeLimit: number) => {
      if (!enabled) return;

      const requestId = ++activeRequestIdRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const queryParams = {
          page: pageToFetch,
          limit: activeLimit,
          search: activeSearch && activeSearch.trim() ? activeSearch.trim() : undefined,
          ...activeFilters,
        } as PaginationParams & F;

        const response = await fetcherRef.current(queryParams);

        // الاعتماد فقط إذا كان هذا الطلب لا يزال الأحدث
        if (requestId === activeRequestIdRef.current) {
          const fetchedItems = response.items || (response as any).users || [];
          setItems(fetchedItems);
          setPagination(response.pagination || initialPaginationMeta);

          // استخراج الحقول الإضافية (مثل الإحصائيات والملخص وغيرها)
          const { items: _items, pagination: _pagination, ...rest } = response;
          setExtraData(rest);
        }
      } catch (err: any) {
        if (requestId === activeRequestIdRef.current) {
          setError(err.message || 'حدث خطأ أثناء جلب البيانات');
        }
      } finally {
        if (requestId === activeRequestIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    [enabled]
  );

  // تأثير لمزامنة تغييرات المرشح / البحث / الصفحة تلقائيًا
  useEffect(() => {
    if (!enabled) return;

    const filtersJson = JSON.stringify(filters);
    const searchChanged = prevSearchRef.current !== debouncedSearch;
    const filtersChanged = prevFiltersRef.current !== filtersJson;

    if (searchChanged || filtersChanged) {
      prevSearchRef.current = debouncedSearch;
      prevFiltersRef.current = filtersJson;

      if (currentPage !== 1) {
        // إعادة تعيين الصفحة إلى 1 سيعيد تشغيل هذا التأثير تلقائيًا مع الصفحة 1
        setCurrentPage(1);
        return;
      }
    }

    executeFetch(currentPage, filters, debouncedSearch, limit);
  }, [enabled, debouncedSearch, filters, currentPage, limit, executeFetch]);

  // تعيين مرشح واحد
  const setFilter = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setFiltersState((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  // تعيين عدة مرشحات
  const setFilters = useCallback((newFilters: Partial<F>) => {
    setFiltersState((prev) => ({
      ...prev,
      ...newFilters,
    }));
  }, []);

  // إعادة تعيين المرشحات إلى القيم الأولية
  const resetFilters = useCallback(() => {
    setSearchTerm(initialSearch);
    setFiltersState(initialFilters);
    setCurrentPage(1);
  }, [initialSearch, initialFilters]);

  // إعادة الجلب يدويًا
  const refetch = useCallback(async () => {
    await executeFetch(currentPage, filters, debouncedSearch, limit);
  }, [executeFetch, currentPage, filters, debouncedSearch, limit]);

  return {
    items,
    pagination,
    extraData,
    isLoading,
    error,
    // البحث
    searchTerm,
    setSearchTerm,
    debouncedSearch,
    // عوامل التصفية
    filters,
    setFilter,
    setFilters,
    resetFilters,
    // ترقيم الصفحات
    currentPage,
    setPage: setCurrentPage,
    limit,
    setLimit,
    // الإجراءات
    refetch,
  };
}
