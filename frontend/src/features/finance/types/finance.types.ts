export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
}

export enum IncomeCategory {
  GENERAL_DONATION = 'GENERAL_DONATION',         // تبرع عام لحلقات المسجد
  HALAQAH_SPONSORSHIP = 'HALAQAH_SPONSORSHIP',   // كفالة حلقة قرآنية محددة
  STUDENT_SPONSORSHIP = 'STUDENT_SPONSORSHIP',   // كفالة طالب متميز / يتيم
  COMPETITION_SUPPORT = 'COMPETITION_SUPPORT',   // دعم مسابقة أو حفل تكريم
  MOSQUE_WAQF = 'MOSQUE_WAQF',                   // ريع وقفيات المسجد
  OTHER_INCOME = 'OTHER_INCOME',                 // إيراد آخر
}

export enum ExpenseCategory {
  TEACHER_HONORARIUM = 'TEACHER_HONORARIUM',     // مكافأة وإكرامية محفّظ
  STUDENT_PRIZES = 'STUDENT_PRIZES',             // جوائز وتكريم الطلاب المتفوقين
  LEARNING_RESOURCES = 'LEARNING_RESOURCES',     // مصاحف ومراجع تجويد وقرطاسية
  HOSPITALITY_ACTIVITIES = 'HOSPITALITY_ACTIVITIES', // ضيافة وأنشطة الحلقات
  ROOM_EQUIPMENT = 'ROOM_EQUIPMENT',             // صيانة وتجهيزات قاعات الحلقات
  OTHER_EXPENSE = 'OTHER_EXPENSE',               // مصروف آخر
}

export enum PaymentMethod {
  CASH = 'CASH',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CHEQUE = 'CHEQUE',
  ELECTRONIC = 'ELECTRONIC',
}

export const INCOME_CATEGORY_LABELS: Record<IncomeCategory, string> = {
  [IncomeCategory.GENERAL_DONATION]: 'تبرع عام لحلقات المسجد',
  [IncomeCategory.HALAQAH_SPONSORSHIP]: 'كفالة حلقة قرآنية محددة',
  [IncomeCategory.STUDENT_SPONSORSHIP]: 'كفالة طالب متميز / يتيم',
  [IncomeCategory.COMPETITION_SUPPORT]: 'دعم مسابقات وجوائز قرآنية',
  [IncomeCategory.MOSQUE_WAQF]: 'ريع وقفيات المسجد',
  [IncomeCategory.OTHER_INCOME]: 'إيراد ودعم آخر',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  [ExpenseCategory.TEACHER_HONORARIUM]: 'مكافأة وإكرامية محفّظ',
  [ExpenseCategory.STUDENT_PRIZES]: 'جوائز وتكريم المتفوقين',
  [ExpenseCategory.LEARNING_RESOURCES]: 'مصاحف ومراجع وقرطاسية',
  [ExpenseCategory.HOSPITALITY_ACTIVITIES]: 'ضيافة وأنشطة الحلقات',
  [ExpenseCategory.ROOM_EQUIPMENT]: 'صيانة وتجهيزات قاعات الحلقات',
  [ExpenseCategory.OTHER_EXPENSE]: 'مصروف تشغيلي آخر',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.CASH]: 'نقدي (كاش)',
  [PaymentMethod.BANK_TRANSFER]: 'تحويل بنكي',
  [PaymentMethod.CHEQUE]: 'شيك مصرفي',
  [PaymentMethod.ELECTRONIC]: 'محفظة / دفع إلكتروني',
};

export interface FinancialTransactionItem {
  _id: string;
  receiptNumber: string;
  type: TransactionType;
  incomeCategory?: IncomeCategory;
  expenseCategory?: ExpenseCategory;
  amount: number;
  donorName?: string;
  donorPhone?: string;
  beneficiaryName?: string;
  targetHalaqah?: {
    _id: string;
    name: string;
    level: string;
  } | null;
  paymentMethod: PaymentMethod;
  notes?: string;
  transactionDate: string;
  recordedBy?: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
}

export interface FinanceOverviewData {
  totalDonations: number;
  donationsCount: number;
  totalExpenses: number;
  expensesCount: number;
  netFundBalance: number;
  sponsoredHalaqatCount: number;
  incomeByCategory: Array<{ _id: IncomeCategory; total: number; count: number }>;
  expenseByCategory: Array<{ _id: ExpenseCategory; total: number; count: number }>;
  monthlyTrend: Array<{
    monthLabel: string;
    donations: number;
    expenses: number;
    net: number;
  }>;
}

export interface HalaqahBudgetItem {
  halaqahId: string;
  halaqahName: string;
  level: string;
  teacherName: string;
  supervisorName: string;
  enrolledStudents: number;
  capacity: number;
  totalDonationsReceived: number;
  totalExpensesSpent: number;
  netBalance: number;
  transactionsCount: number;
}
