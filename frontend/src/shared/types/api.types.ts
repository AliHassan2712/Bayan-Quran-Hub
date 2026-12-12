/**
 * غلاف استجابة API القياسي المطابق لعقود الخادم الخلفي
 */
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  /** رمز سبب قابل للقراءة آليًا (مثل أسباب رفض الجلسة عند الحالة 401) */
  code?: string;
}

/**
 * البيانات الوصفية القياسية لترقيم الصفحات التي ترجعها جميع نقاط النهاية المرقمة
 */
export interface PaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  totalUsers?: number; // اسم بديل متوافق مع الإصدارات السابقة
}

/**
 * حمولة الاستجابة المرقمة القياسية
 */
export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
  [key: string]: any;
}

/**
 * معاملات الاستعلام الشاملة المقبولة في جميع نقاط النهاية المرقمة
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
 * اسم بديل للتوافق مع الإصدارات السابقة للكود القديم
 */
export type PaginatedData<T> = PaginatedResult<T>;
