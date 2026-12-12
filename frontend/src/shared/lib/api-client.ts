import { ApiResponse } from '../types/api.types';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export class ApiError extends Error {
  constructor(
    public override message: string,
    public status: number,
    public details?: any,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestConfig extends Omit<RequestInit, 'body' | 'method'> {
  params?: Record<string, string | number | boolean | undefined>;
}

/**
 * مرسل طلبات HTTP الأساسي
 * يدير تلقائيًا بيانات الاعتماد (ملفات تعريف الارتباط HttpOnly) والترويسات ومعالجة الأخطاء.
 */
async function request<T>(
  endpoint: string,
  method: string,
  body?: any,
  config: RequestConfig = {}
): Promise<ApiResponse<T>> {
  const { params, headers: customHeaders, ...customOptions } = config;

  // بناء عنوان URL مع معاملات الاستعلام
  let fullUrl = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      fullUrl += `${fullUrl.includes('?') ? '&' : '?'}${queryString}`;
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  const requestOptions: RequestInit = {
    method,
    headers,
    credentials: 'include', // Automatically passes and accepts HttpOnly cookies
    ...customOptions,
  };

  if (body !== undefined) {
    requestOptions.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(fullUrl, requestOptions);
    const data: ApiResponse<T> = await response.json();

    if (!response.ok || !data.success) {
      throw new ApiError(
        data.message || 'حدث خطأ أثناء معالجة الطلب في الخادم',
        response.status,
        data.error,
        data.code
      );
    }

    return data;
  } catch (error: any) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      error?.message || 'تعذر الاتصال بخادم النظام (Backend)',
      503
    );
  }
}

/**
 * عميل API الشامل المشترك مع دوال HTTP مخصصة
 */
export const apiClient = {
  get<T>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return request<T>(endpoint, 'GET', undefined, config);
  },

  post<T>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return request<T>(endpoint, 'POST', body, config);
  },

  put<T>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return request<T>(endpoint, 'PUT', body, config);
  },

  patch<T>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return request<T>(endpoint, 'PATCH', body, config);
  },

  delete<T>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return request<T>(endpoint, 'DELETE', undefined, config);
  },
};
