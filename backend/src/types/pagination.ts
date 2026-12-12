export interface PaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  totalUsers?: number; // اسم بديل للتوافق مع الإصدارات السابقة
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
  [key: string]: any;
}

export interface PaginationQueryOptions {
  page?: string | number;
  limit?: string | number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc' | 1 | -1;
  [key: string]: any;
}
