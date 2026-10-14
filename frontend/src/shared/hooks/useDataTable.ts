'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useDebounce } from './useDebounce';
import { PaginatedResult, PaginationMeta, PaginationParams } from '../types/api.types';

export interface UseDataTableOptions<T, F extends Record<string, any> = Record<string, any>> {
  /**
   * The API fetch function that receives pagination params & custom filters
   * and returns a standard PaginatedResult<T>.
   */
  fetcher: (params: PaginationParams & F) => Promise<PaginatedResult<T>>;
  /**
   * Initial custom filters (e.g. { role: 'ALL', status: 'ACTIVE' })
   */
  initialFilters?: F;
  /**
   * Initial search term
   */
  initialSearch?: string;
  /**
   * Initial page (default: 1)
   */
  initialPage?: number;
  /**
   * Initial page size limit (default: 10)
   */
  initialLimit?: number;
  /**
   * Debounce delay in ms for the search input (default: 400ms)
   */
  debounceMs?: number;
  /**
   * Whether fetching is enabled (default: true)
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
 * Universal Data Table Hook for any entity in the Bayan system.
 * Handles debounced search, custom filters, server-side pagination,
 * request lifecycle, and cache synchronization with zero boilerplate.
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

  // Keep fetcher reference stable to avoid infinite loops when passing inline functions
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  // Search state
  const [searchTerm, setSearchTerm] = useState<string>(initialSearch);
  const debouncedSearch = useDebounce(searchTerm, debounceMs);

  // Filters state
  const [filters, setFiltersState] = useState<F>(initialFilters);

  // Page state
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [limit, setLimit] = useState<number>(initialLimit);

  // Track previous filters to detect changes and reset page
  const prevSearchRef = useRef(debouncedSearch);
  const prevFiltersRef = useRef(JSON.stringify(filters));
  const activeRequestIdRef = useRef(0);

  // Stable fetch execution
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

        // Only commit if this request is still the newest one
        if (requestId === activeRequestIdRef.current) {
          const fetchedItems = response.items || (response as any).users || [];
          setItems(fetchedItems);
          setPagination(response.pagination || initialPaginationMeta);

          // Extract extra fields (like counts, summary, etc.)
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

  // Effect to automatically synchronize filter / search / page changes
  useEffect(() => {
    if (!enabled) return;

    const filtersJson = JSON.stringify(filters);
    const searchChanged = prevSearchRef.current !== debouncedSearch;
    const filtersChanged = prevFiltersRef.current !== filtersJson;

    if (searchChanged || filtersChanged) {
      prevSearchRef.current = debouncedSearch;
      prevFiltersRef.current = filtersJson;

      if (currentPage !== 1) {
        // Resetting page to 1 will naturally re-trigger this effect with page 1
        setCurrentPage(1);
        return;
      }
    }

    executeFetch(currentPage, filters, debouncedSearch, limit);
  }, [enabled, debouncedSearch, filters, currentPage, limit, executeFetch]);

  // Set single filter
  const setFilter = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setFiltersState((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  // Set multiple filters
  const setFilters = useCallback((newFilters: Partial<F>) => {
    setFiltersState((prev) => ({
      ...prev,
      ...newFilters,
    }));
  }, []);

  // Reset filters to initial
  const resetFilters = useCallback(() => {
    setSearchTerm(initialSearch);
    setFiltersState(initialFilters);
    setCurrentPage(1);
  }, [initialSearch, initialFilters]);

  // Manual refetch
  const refetch = useCallback(async () => {
    await executeFetch(currentPage, filters, debouncedSearch, limit);
  }, [executeFetch, currentPage, filters, debouncedSearch, limit]);

  return {
    items,
    pagination,
    extraData,
    isLoading,
    error,
    // Search
    searchTerm,
    setSearchTerm,
    debouncedSearch,
    // Filters
    filters,
    setFilter,
    setFilters,
    resetFilters,
    // Pagination
    currentPage,
    setPage: setCurrentPage,
    limit,
    setLimit,
    // Actions
    refetch,
  };
}
