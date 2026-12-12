import { Model, FilterQuery } from 'mongoose';
import { PaginatedResult, PaginationMeta } from '../types/pagination.js';

export interface PaginateOptions<T = any> {
  page?: number | string;
  limit?: number | string;
  defaultLimit?: number;
  maxLimit?: number;
  search?: string;
  searchFields?: (keyof T | string)[];
  filters?: FilterQuery<any>;
  sort?: any;
  select?: string | Record<string, number>;
  populate?: any;
  itemKey?: string;
  transform?: (doc: any) => T;
  extraData?: Record<string, any>;
}

/**
 * تحليل معاملات استعلام ترقيم الصفحات من Express req.query
 */
export function parsePaginationParams(query: Record<string, any>, defaultLimit: number = 10) {
  const page = Math.max(1, parseInt(query.page as string, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(query.limit as string, 10) || defaultLimit));
  const search = typeof query.search === 'string' && query.search.trim() ? query.search.trim() : undefined;
  const sortBy = typeof query.sortBy === 'string' ? query.sortBy : undefined;
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  return { page, limit, search, sortBy, sortOrder };
}

/**
 * أداة مساعدة شاملة لترقيم الصفحات لأي نموذج Mongoose في منصة بَيَان.
 * تتولى الحساب (count)، والتخطي (skip)، والحد (limit)، والبحث بالتعبيرات النمطية عبر الحقول، والفرز، وحساب البيانات الوصفية.
 */
export async function paginateModel<T = any>(
  model: Model<any>,
  options: PaginateOptions<T>
): Promise<PaginatedResult<T>> {
  const page = Math.max(1, parseInt(String(options.page), 10) || 1);
  const defaultLimit = options.defaultLimit || 10;
  const maxLimit = options.maxLimit || 100;
  const limit = Math.max(1, Math.min(maxLimit, parseInt(String(options.limit), 10) || defaultLimit));
  const skip = (page - 1) * limit;

  // بناء استعلام التصفية في MongoDB
  const queryFilter: FilterQuery<any> = { ...(options.filters || {}) };

  // بحث عام عبر الحقول المحددة
  if (options.search && typeof options.search === 'string' && options.search.trim() !== '') {
    const cleanSearch = options.search.trim();
    const searchFields = options.searchFields || [];
    if (searchFields.length > 0) {
      queryFilter.$or = searchFields.map((field) => ({
        [field]: { $regex: cleanSearch, $options: 'i' },
      }));
    }
  }

  // بناء الاستعلام
  let query = model.find(queryFilter);

  if (options.select) {
    query = query.select(options.select);
  }

  if (options.sort) {
    query = query.sort(options.sort);
  } else {
    query = query.sort({ createdAt: -1 });
  }

  if (options.populate) {
    query = query.populate(options.populate);
  }

  query = query.skip(skip).limit(limit);

  // تنفيذ العدّ والاستعلام بشكل متزامن
  const [totalItems, rawDocs] = await Promise.all([
    model.countDocuments(queryFilter),
    query.exec(),
  ]);

  const totalPages = Math.ceil(totalItems / limit) || 1;

  // تحويل المستندات إذا تم توفير دالة transform
  const items: T[] = options.transform
    ? rawDocs.map(options.transform)
    : rawDocs.map((doc) => (typeof doc.toObject === 'function' ? doc.toObject() : doc));

  const pagination: PaginationMeta = {
    totalItems,
    totalPages,
    currentPage: page,
    limit,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
    totalUsers: totalItems, // Backwards-compatible alias
  };

  const result: PaginatedResult<T> = {
    items,
    pagination,
    ...(options.extraData || {}),
  };

  // إذا تم طلب مفتاح عناصر محدد itemKey (مثل 'users' أو 'students' أو 'halaqat')، يتم تضمينه أيضًا
  if (options.itemKey) {
    result[options.itemKey] = items;
  }

  return result;
}
