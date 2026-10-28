import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { FinancialTransaction } from '../models/FinancialTransaction.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import {
  TransactionType,
  IncomeCategory,
  ExpenseCategory,
  PaymentMethod,
} from '../types/finance.js';
import { dispatchNotification } from './notificationController.js';
import { NotificationType } from '../types/notification.js';
import { UserRole } from '../types/auth.js';
import { parsePaginationParams } from '../utils/pagination.js';

function escapeRegex(text: string): string {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

function validateTransactionDate(dateInput?: string | Date): { isValid: boolean; date: Date; error?: string } {
  if (!dateInput) {
    return { isValid: true, date: new Date() };
  }
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) {
    return { isValid: false, date, error: 'تاريخ المعاملة غير صالح' };
  }
  const maxFuture = new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (date > maxFuture) {
    return { isValid: false, date, error: 'لا يمكن تسجيل معاملة مالية بتاريخ مستقبلي يتجاوز 24 ساعة' };
  }
  const minDate = new Date('2020-01-01');
  if (date < minDate) {
    return { isValid: false, date, error: 'تاريخ المعاملة قديم جداً وغير مقبول' };
  }
  return { isValid: true, date };
}

// Zod Validation Schemas
const recordDonationSchema = z.object({
  amount: z
    .number({ required_error: 'مبلغ التبرع مطلوب' })
    .positive('مبلغ التبرع يجب أن يكون رقماً أكبر من صفر')
    .finite('المبلغ يجب أن يكون رقماً صالحاً')
    .max(10_000_000, 'المبلغ يتجاوز الحد المسموح به')
    .transform((val) => Math.round(val * 100) / 100),
  donorName: z.string().trim().max(100, 'اسم المتبرع طويل جداً').optional().default('فاعل خير'),
  donorPhone: z.string().trim().max(20, 'رقم هاتف المتبرع طويل جداً').optional().default(''),
  incomeCategory: z
    .nativeEnum(IncomeCategory, {
      errorMap: () => ({ message: 'تصنيف التبرع المحدد غير صالح' }),
    })
    .default(IncomeCategory.GENERAL_DONATION),
  targetHalaqah: z.string().trim().nullable().optional(),
  targetStudent: z.string().trim().nullable().optional(),
  paymentMethod: z
    .nativeEnum(PaymentMethod, {
      errorMap: () => ({ message: 'طريقة الدفع المحددة غير صالحة' }),
    })
    .default(PaymentMethod.CASH),
  notes: z.string().trim().max(500, 'الملاحظات يجب ألا تتجاوز 500 حرف').optional().default('تبرع ودعم لحلقات القرآن الكريم'),
  transactionDate: z.string().or(z.date()).optional(),
});

const recordExpenseSchema = z.object({
  amount: z
    .number({ required_error: 'مبلغ المصروف مطلوب' })
    .positive('مبلغ المصروف يجب أن يكون رقماً أكبر من صفر')
    .finite('المبلغ يجب أن يكون رقماً صالحاً')
    .max(10_000_000, 'المبلغ يتجاوز الحد المسموح به')
    .transform((val) => Math.round(val * 100) / 100),
  expenseCategory: z.nativeEnum(ExpenseCategory, {
    errorMap: () => ({ message: 'تصنيف المصروف المحدد غير صالح أو مطلوب' }),
  }),
  beneficiaryName: z
    .string({ required_error: 'اسم المستفيد أو الجهة مطلوب' })
    .trim()
    .min(2, 'اسم المستفيد يجب ألا يقل عن حرفين')
    .max(100, 'اسم المستفيد طويل جداً'),
  targetHalaqah: z.string().trim().nullable().optional(),
  targetStudent: z.string().trim().nullable().optional(),
  paymentMethod: z
    .nativeEnum(PaymentMethod, {
      errorMap: () => ({ message: 'طريقة الدفع المحددة غير صالحة' }),
    })
    .default(PaymentMethod.CASH),
  notes: z.string().trim().max(500, 'الملاحظات يجب ألا تتجاوز 500 حرف').optional().default(''),
  transactionDate: z.string().or(z.date()).optional(),
});

/**
 * 1. POST /api/finance/donations
 * Record incoming donation/waqf for the mosque/center
 */
export const recordDonation = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = recordDonationSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: parseResult.error.errors[0]?.message || 'بيانات التبرع غير صالحة',
      });
      return;
    }

    const data = parseResult.data;

    // Validate transaction date bounds
    const dateCheck = validateTransactionDate(data.transactionDate);
    if (!dateCheck.isValid) {
      res.status(400).json({
        success: false,
        message: dateCheck.error,
      });
      return;
    }
    const parsedDate = dateCheck.date;

    // Validate referenced entities if provided
    if (data.targetHalaqah) {
      if (!mongoose.isValidObjectId(data.targetHalaqah)) {
        res.status(400).json({ success: false, message: 'معرف الحلقة المستهدفة غير صالح' });
        return;
      }
      const halaqahExists = await Halaqah.exists({ _id: data.targetHalaqah });
      if (!halaqahExists) {
        res.status(400).json({ success: false, message: 'الحلقة المستهدفة غير موجودة' });
        return;
      }
    }

    if (data.targetStudent) {
      if (!mongoose.isValidObjectId(data.targetStudent)) {
        res.status(400).json({ success: false, message: 'معرف الطالب المستهدف غير صالح' });
        return;
      }
      const studentExists = await Student.exists({ _id: data.targetStudent });
      if (!studentExists) {
        res.status(400).json({ success: false, message: 'الطالب المستهدف غير موجود' });
        return;
      }
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id;

    // Resilient creation with retry on receiptNumber collision (E11000)
    let transaction: any;
    let receiptNumber = '';
    const maxRetries = 3;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        receiptNumber = await (FinancialTransaction as any).generateReceiptNumber(
          TransactionType.INCOME,
          parsedDate
        );

        transaction = await FinancialTransaction.create({
          receiptNumber,
          type: TransactionType.INCOME,
          incomeCategory: data.incomeCategory,
          amount: data.amount,
          donorName: data.donorName,
          donorPhone: data.donorPhone,
          targetHalaqah: data.targetHalaqah || null,
          targetStudent: data.targetStudent || null,
          paymentMethod: data.paymentMethod,
          notes: data.notes,
          transactionDate: parsedDate,
          recordedBy: currentUserId,
        });
        break;
      } catch (err: any) {
        if (err.code === 11000 && attempt < maxRetries) {
          continue;
        }
        throw err;
      }
    }

    const populated = await FinancialTransaction.findById(transaction._id)
      .populate('targetHalaqah', 'name level')
      .populate('recordedBy', 'name email');

    // Notify Admins and Accountants of the new donation
    dispatchNotification({
      targetRole: UserRole.ADMIN,
      title: 'سند تبرع جديد للمسجد',
      message: `تم قيد تبرع جديد بقيمة ${data.amount} ش.ج من (${data.donorName}) برقم سند ${receiptNumber}`,
      type: NotificationType.FINANCE,
      link: '/dashboard/finance',
      metadata: { transactionId: transaction._id, receiptNumber, amount: data.amount },
    }).catch((e) => console.error('[Finance Notification Dispatch Error]:', e));

    res.status(201).json({
      success: true,
      message: 'تم تسجيل التبرع وإصدار سند القبض بنجاح',
      data: populated,
    });
  } catch (error: any) {
    console.error('[Record Donation Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تسجيل التبرع المالي',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2. POST /api/finance/expenses
 * Record halaqah or mosque operational expense
 */
export const recordExpense = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = recordExpenseSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: parseResult.error.errors[0]?.message || 'بيانات المصروف غير صالحة',
      });
      return;
    }

    const data = parseResult.data;

    // Validate transaction date bounds
    const dateCheck = validateTransactionDate(data.transactionDate);
    if (!dateCheck.isValid) {
      res.status(400).json({
        success: false,
        message: dateCheck.error,
      });
      return;
    }
    const parsedDate = dateCheck.date;

    // Validate referenced entities if provided
    if (data.targetHalaqah) {
      if (!mongoose.isValidObjectId(data.targetHalaqah)) {
        res.status(400).json({ success: false, message: 'معرف الحلقة المستهدفة غير صالح' });
        return;
      }
      const halaqahExists = await Halaqah.exists({ _id: data.targetHalaqah });
      if (!halaqahExists) {
        res.status(400).json({ success: false, message: 'الحلقة المستهدفة غير موجودة' });
        return;
      }
    }

    if (data.targetStudent) {
      if (!mongoose.isValidObjectId(data.targetStudent)) {
        res.status(400).json({ success: false, message: 'معرف الطالب المستهدف غير صالح' });
        return;
      }
      const studentExists = await Student.exists({ _id: data.targetStudent });
      if (!studentExists) {
        res.status(400).json({ success: false, message: 'الطالب المستهدف غير موجود' });
        return;
      }
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id;

    // Resilient creation with retry on receiptNumber collision (E11000)
    let transaction: any;
    let receiptNumber = '';
    const maxRetries = 3;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        receiptNumber = await (FinancialTransaction as any).generateReceiptNumber(
          TransactionType.EXPENSE,
          parsedDate
        );

        transaction = await FinancialTransaction.create({
          receiptNumber,
          type: TransactionType.EXPENSE,
          expenseCategory: data.expenseCategory,
          amount: data.amount,
          beneficiaryName: data.beneficiaryName,
          targetHalaqah: data.targetHalaqah || null,
          targetStudent: data.targetStudent || null,
          paymentMethod: data.paymentMethod,
          notes: data.notes,
          transactionDate: parsedDate,
          recordedBy: currentUserId,
        });
        break;
      } catch (err: any) {
        if (err.code === 11000 && attempt < maxRetries) {
          continue;
        }
        throw err;
      }
    }

    const populated = await FinancialTransaction.findById(transaction._id)
      .populate('targetHalaqah', 'name level')
      .populate('recordedBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'تم تسجيل المصروف وإصدار سند الصرف بنجاح',
      data: populated,
    });
  } catch (error: any) {
    console.error('[Record Expense Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تسجيل المصروف المالي',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 3. GET /api/finance/transactions
 * Retrieve transactions with pagination, filters, and sanitized search
 */
export const getTransactions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { type, category, halaqahId, startDate, endDate } = req.query;
    const { page, limit, search } = parsePaginationParams(req.query, 50);

    const filter: any = {};

    if (type && Object.values(TransactionType).includes(type as TransactionType)) {
      filter.type = type;
    }

    if (category) {
      filter.$or = [{ incomeCategory: category }, { expenseCategory: category }];
    }

    if (halaqahId) {
      if (mongoose.isValidObjectId(halaqahId)) {
        filter.targetHalaqah = halaqahId;
      }
    }

    if (startDate || endDate) {
      filter.transactionDate = {};
      if (startDate) {
        const sDate = new Date(startDate as string);
        if (!isNaN(sDate.getTime())) {
          filter.transactionDate.$gte = sDate;
        }
      }
      if (endDate) {
        const eDate = new Date(endDate as string);
        if (!isNaN(eDate.getTime())) {
          eDate.setUTCHours(23, 59, 59, 999);
          filter.transactionDate.$lte = eDate;
        }
      }
    }

    if (search) {
      const escaped = escapeRegex(search);
      const searchRegex = new RegExp(escaped, 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { receiptNumber: searchRegex },
          { donorName: searchRegex },
          { beneficiaryName: searchRegex },
          { notes: searchRegex },
        ],
      });
    }

    const skip = (page - 1) * limit;

    const [totalItems, transactions] = await Promise.all([
      FinancialTransaction.countDocuments(filter),
      FinancialTransaction.find(filter)
        .populate('targetHalaqah', 'name level')
        .populate('recordedBy', 'name email')
        .sort({ transactionDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    const totalPages = Math.ceil(totalItems / limit) || 1;

    // Return data array directly for frontend backwards-compatibility + pagination metadata
    res.json({
      success: true,
      data: transactions,
      pagination: {
        totalItems,
        totalPages,
        currentPage: page,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error: any) {
    console.error('[Get Transactions Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب قائمة المعاملات المالية',
    });
  }
};

/**
 * 4. GET /api/finance/overview
 * Treasury and Fund summary: Total donations, total expenses, net balance, category breakdown
 */
export const getFinanceOverview = async (_req: Request, res: Response): Promise<void> => {
  try {
    // 1. Overall Totals Aggregation
    const totals = await FinancialTransaction.aggregate([
      {
        $group: {
          _id: '$type',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    let totalDonations = 0;
    let donationsCount = 0;
    let totalExpenses = 0;
    let expensesCount = 0;

    totals.forEach((t) => {
      if (t._id === TransactionType.INCOME) {
        totalDonations = Math.round(t.totalAmount * 100) / 100;
        donationsCount = t.count;
      } else if (t._id === TransactionType.EXPENSE) {
        totalExpenses = Math.round(t.totalAmount * 100) / 100;
        expensesCount = t.count;
      }
    });

    const netFundBalance = Math.round((totalDonations - totalExpenses) * 100) / 100;

    // 2. Breakdown by Income Category
    const incomeByCategory = await FinancialTransaction.aggregate([
      { $match: { type: TransactionType.INCOME } },
      { $group: { _id: '$incomeCategory', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]);

    // 3. Breakdown by Expense Category
    const expenseByCategory = await FinancialTransaction.aggregate([
      { $match: { type: TransactionType.EXPENSE } },
      { $group: { _id: '$expenseCategory', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]);

    // 4. Monthly trend for last 6 months using single aggregation
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const monthlyAgg = await FinancialTransaction.aggregate([
      {
        $match: {
          transactionDate: { $gte: sixMonthsAgo, $lte: now },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$transactionDate' },
            month: { $month: '$transactionDate' },
            type: '$type',
          },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]);

    const monthlyMap: Record<string, { donations: number; expenses: number }> = {};
    for (const item of monthlyAgg) {
      const key = `${item._id.year}-${item._id.month}`;
      if (!monthlyMap[key]) {
        monthlyMap[key] = { donations: 0, expenses: 0 };
      }
      if (item._id.type === TransactionType.INCOME) {
        monthlyMap[key].donations = Math.round(item.totalAmount * 100) / 100;
      } else if (item._id.type === TransactionType.EXPENSE) {
        monthlyMap[key].expenses = Math.round(item.totalAmount * 100) / 100;
      }
    }

    const monthNames = [
      'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
      'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
    ];

    const monthlyTrend: Array<{
      monthLabel: string;
      donations: number;
      expenses: number;
      net: number;
    }> = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth() + 1; // 1-12
      const key = `${year}-${month}`;
      const data = monthlyMap[key] || { donations: 0, expenses: 0 };
      const net = Math.round((data.donations - data.expenses) * 100) / 100;

      monthlyTrend.push({
        monthLabel: monthNames[d.getMonth()],
        donations: data.donations,
        expenses: data.expenses,
        net,
      });
    }

    // 5. Total sponsored halaqat
    const sponsoredHalaqatCount = await FinancialTransaction.distinct('targetHalaqah', {
      targetHalaqah: { $ne: null },
    });

    res.json({
      success: true,
      data: {
        totalDonations,
        donationsCount,
        totalExpenses,
        expensesCount,
        netFundBalance,
        sponsoredHalaqatCount: sponsoredHalaqatCount.length,
        incomeByCategory,
        expenseByCategory,
        monthlyTrend,
      },
    });
  } catch (error: any) {
    console.error('[Get Finance Overview Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب المؤشرات المالية العامة',
    });
  }
};

/**
 * 5. GET /api/finance/halaqat-budgets
 * Breakdown of donations received and expenses spent per each halaqah (Aggregated, O(1) queries)
 */
export const getHalaqatBudgets = async (_req: Request, res: Response): Promise<void> => {
  try {
    const halaqat = await Halaqah.find({ status: { $ne: 'COMPLETED' } })
      .populate('teacher', 'name')
      .populate('supervisor', 'name')
      .sort({ name: 1 })
      .lean();

    const halaqahIds = halaqat.map((h) => h._id);

    // 1. Single aggregation on FinancialTransaction for all halaqat
    const financialAgg = await FinancialTransaction.aggregate([
      {
        $match: {
          targetHalaqah: { $in: halaqahIds },
        },
      },
      {
        $group: {
          _id: {
            halaqahId: '$targetHalaqah',
            type: '$type',
          },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    // Build lookup map for financial totals
    const financeMap: Record<string, { donations: number; expenses: number; count: number }> = {};
    for (const item of financialAgg) {
      const hId = item._id.halaqahId.toString();
      if (!financeMap[hId]) {
        financeMap[hId] = { donations: 0, expenses: 0, count: 0 };
      }
      if (item._id.type === TransactionType.INCOME) {
        financeMap[hId].donations = Math.round(item.totalAmount * 100) / 100;
      } else if (item._id.type === TransactionType.EXPENSE) {
        financeMap[hId].expenses = Math.round(item.totalAmount * 100) / 100;
      }
      financeMap[hId].count += item.count;
    }

    // 2. Single aggregation on Student for active students counts
    const studentAgg = await Student.aggregate([
      {
        $match: {
          currentHalaqah: { $in: halaqahIds },
          enrollmentStatus: 'ACTIVE',
        },
      },
      {
        $group: {
          _id: '$currentHalaqah',
          count: { $sum: 1 },
        },
      },
    ]);

    // Build lookup map for active student counts
    const studentCountMap: Record<string, number> = {};
    for (const item of studentAgg) {
      const hId = item._id.toString();
      studentCountMap[hId] = item.count;
    }

    // 3. Assemble budgets in-memory
    const budgets = halaqat.map((h) => {
      const hId = h._id.toString();
      const finance = financeMap[hId] || { donations: 0, expenses: 0, count: 0 };
      const activeStudents = studentCountMap[hId] || 0;
      const net = Math.round((finance.donations - finance.expenses) * 100) / 100;

      return {
        halaqahId: hId,
        halaqahName: h.name,
        level: h.level,
        teacherName: (h.teacher as any)?.name || 'غير محدد',
        supervisorName: (h.supervisor as any)?.name || 'غير محدد',
        enrolledStudents: activeStudents,
        capacity: h.capacity,
        totalDonationsReceived: finance.donations,
        totalExpensesSpent: finance.expenses,
        netBalance: net,
        transactionsCount: finance.count,
      };
    });

    res.json({
      success: true,
      data: budgets,
    });
  } catch (error: any) {
    console.error('[Get Halaqat Budgets Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب ميزانيات وتكاليف الحلقات',
    });
  }
};
