import { apiClient } from '@/shared';
import { API_ROUTES } from '@/shared/constants/routes.constant';
import {
  FinanceOverviewData,
  FinancialTransactionItem,
  HalaqahBudgetItem,
  TransactionType,
  IncomeCategory,
  ExpenseCategory,
  PaymentMethod,
} from '../types/finance.types';

export interface RecordDonationPayload {
  amount: number;
  donorName?: string;
  donorPhone?: string;
  incomeCategory: IncomeCategory;
  targetHalaqah?: string | null;
  paymentMethod: PaymentMethod;
  notes?: string;
  transactionDate?: string;
}

export interface RecordExpensePayload {
  amount: number;
  expenseCategory: ExpenseCategory;
  beneficiaryName: string;
  targetHalaqah?: string | null;
  paymentMethod: PaymentMethod;
  notes?: string;
  transactionDate?: string;
}

export interface GetTransactionsParams {
  type?: TransactionType;
  category?: string;
  halaqahId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export const financeService = {
  /**
   * 1. جلب الإحصائيات العامة للصندوق والاتجاه العام
   */
  async getFinanceOverview(): Promise<FinanceOverviewData> {
    const response = await apiClient.get<FinanceOverviewData>(API_ROUTES.FINANCE.OVERVIEW);
    if (!response.data) {
      throw new Error(response.message || 'فشل في جلب إحصائيات مالية المسجد');
    }
    return response.data;
  },

  /**
   * 2. جلب ميزانيات الحلقات وتوزيع التكاليف
   */
  async getHalaqatBudgets(): Promise<HalaqahBudgetItem[]> {
    const response = await apiClient.get<HalaqahBudgetItem[]>(API_ROUTES.FINANCE.HALAQAT_BUDGETS);
    if (!response.data) {
      throw new Error(response.message || 'فشل في جلب ميزانيات الحلقات');
    }
    return response.data;
  },

  /**
   * 3. جلب قائمة المعاملات المالية مع عوامل التصفية
   */
  async getTransactions(params?: GetTransactionsParams): Promise<FinancialTransactionItem[]> {
    const query = new URLSearchParams();
    if (params?.type) query.append('type', params.type);
    if (params?.category) query.append('category', params.category);
    if (params?.halaqahId) query.append('halaqahId', params.halaqahId);
    if (params?.search) query.append('search', params.search);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);

    const url = `${API_ROUTES.FINANCE.TRANSACTIONS}${query.toString() ? `?${query.toString()}` : ''}`;
    const response = await apiClient.get<FinancialTransactionItem[]>(url);
    if (!response.data) {
      throw new Error(response.message || 'فشل في جلب قائمة المعاملات والسندات');
    }
    return response.data;
  },

  /**
   * 4. تسجيل تبرع
   */
  async recordDonation(payload: RecordDonationPayload): Promise<FinancialTransactionItem> {
    const response = await apiClient.post<FinancialTransactionItem>(
      API_ROUTES.FINANCE.DONATIONS,
      payload
    );
    if (!response.data) {
      throw new Error(response.message || 'فشل في تسجيل التبرع وإصدار السند');
    }
    return response.data;
  },

  /**
   * 5. تسجيل مصروف
   */
  async recordExpense(payload: RecordExpensePayload): Promise<FinancialTransactionItem> {
    const response = await apiClient.post<FinancialTransactionItem>(
      API_ROUTES.FINANCE.EXPENSES,
      payload
    );
    if (!response.data) {
      throw new Error(response.message || 'فشل في تسجيل المصروف وإصدار السند');
    }
    return response.data;
  },
};
