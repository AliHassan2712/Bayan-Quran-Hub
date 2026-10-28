/**
 * Standard API response envelope matching backend contracts
 */
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  /** Machine-readable reason code (e.g. session rejection reasons on 401) */
  code?: string;
}

/**
 * Standard pagination metadata returned by all paginated endpoints
 */
export interface PaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  totalUsers?: number; // Backwards-compatible alias
}

/**
 * Standard paginated response payload
 */
export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
  [key: string]: any;
}

/**
 * Universal query parameters accepted by all paginated endpoints
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  [key: string]: any;
}

/**
 * Backwards compatibility alias for older code
 */
export type PaginatedData<T> = PaginatedResult<T>;
