import { Types, Document } from 'mongoose';

export enum TransactionType {
  INCOME = 'INCOME',   // تبرع / دعم / وقف
  EXPENSE = 'EXPENSE', // مصروف / إكرامية / نشاط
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
  CASH = 'CASH',                     // نقدي
  BANK_TRANSFER = 'BANK_TRANSFER',   // تحويل بنكي
  CHEQUE = 'CHEQUE',                 // شيك
  ELECTRONIC = 'ELECTRONIC',         // محفظة إلكترونية
}

export interface IFinancialTransaction extends Document {
  _id: Types.ObjectId;
  receiptNumber: string;             // تلقائي: DON-2026-0001 أو EXP-2026-0001
  type: TransactionType;
  incomeCategory?: IncomeCategory;
  expenseCategory?: ExpenseCategory;
  amount: number;
  donorName?: string;                // اسم المتبرع أو "فاعل خير"
  donorPhone?: string;
  beneficiaryName?: string;          // اسم المستفيد في حال المصروف (مثل اسم الشيخ أو المورد)
  targetHalaqah?: Types.ObjectId;    // مرجع الحلقة إذا كان مخصصاً لحلقة محددة
  targetStudent?: Types.ObjectId;    // مرجع الطالب إذا كانت كفالة/جائزة لطالب
  paymentMethod: PaymentMethod;
  notes?: string;
  transactionDate: Date;
  recordedBy: Types.ObjectId;        // المحاسب أو المدير
  createdAt: Date;
  updatedAt: Date;
}
