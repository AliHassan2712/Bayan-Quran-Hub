import { Request, Response } from 'express';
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

/**
 * 1. POST /api/finance/donations
 * Record incoming donation/waqf for the mosque/center
 */
export const recordDonation = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      amount,
      donorName,
      donorPhone,
      incomeCategory,
      targetHalaqah,
      targetStudent,
      paymentMethod,
      notes,
      transactionDate,
    } = req.body;

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      res.status(400).json({
        success: false,
        message: 'مبلغ التبرع يجب أن يكون رقماً أكبر من صفر',
      });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id;
    const receiptNumber = await (FinancialTransaction as any).generateReceiptNumber(
      TransactionType.INCOME
    );

    const transaction = await FinancialTransaction.create({
      receiptNumber,
      type: TransactionType.INCOME,
      incomeCategory: incomeCategory || IncomeCategory.GENERAL_DONATION,
      amount: numAmount,
      donorName: donorName?.trim() || 'فاعل خير',
      donorPhone: donorPhone?.trim() || '',
      targetHalaqah: targetHalaqah || null,
      targetStudent: targetStudent || null,
      paymentMethod: paymentMethod || PaymentMethod.CASH,
      notes: notes?.trim() || 'تبرع ودعم لحلقات القرآن الكريم',
      transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
      recordedBy: currentUserId,
    });

    const populated = await FinancialTransaction.findById(transaction._id)
      .populate('targetHalaqah', 'name level')
      .populate('recordedBy', 'name email');

    // Notify Admins and Accountants of the new donation
    dispatchNotification({
      targetRole: UserRole.ADMIN,
      title: 'سند تبرع جديد للمسجد',
      message: `تم قيد تبرع جديد بقيمة ${numAmount} ش.ج من (${donorName?.trim() || 'فاعل خير'}) برقم سند ${receiptNumber}`,
      type: NotificationType.FINANCE,
      link: '/dashboard/finance',
      metadata: { transactionId: transaction._id, receiptNumber, amount: numAmount },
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
    const {
      amount,
      expenseCategory,
      beneficiaryName,
      targetHalaqah,
      targetStudent,
      paymentMethod,
      notes,
      transactionDate,
    } = req.body;

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      res.status(400).json({
        success: false,
        message: 'مبلغ المصروف يجب أن يكون رقماً أكبر من صفر',
      });
      return;
    }

    if (!expenseCategory) {
      res.status(400).json({
        success: false,
        message: 'تصنيف المصروف مطلوب',
      });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id;
    const receiptNumber = await (FinancialTransaction as any).generateReceiptNumber(
      TransactionType.EXPENSE
    );

    const transaction = await FinancialTransaction.create({
      receiptNumber,
      type: TransactionType.EXPENSE,
      expenseCategory,
      amount: numAmount,
      beneficiaryName: beneficiaryName?.trim() || 'المستفيد من النفقة',
      targetHalaqah: targetHalaqah || null,
      targetStudent: targetStudent || null,
      paymentMethod: paymentMethod || PaymentMethod.CASH,
      notes: notes?.trim() || '',
      transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
      recordedBy: currentUserId,
    });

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
 * Retrieve transactions with filters and search
 */
export const getTransactions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { type, category, halaqahId, search, startDate, endDate } = req.query;

    const filter: any = {};

    if (type && Object.values(TransactionType).includes(type as TransactionType)) {
      filter.type = type;
    }

    if (category) {
      filter.$or = [{ incomeCategory: category }, { expenseCategory: category }];
    }

    if (halaqahId) {
      filter.targetHalaqah = halaqahId;
    }

    if (startDate || endDate) {
      filter.transactionDate = {};
      if (startDate) filter.transactionDate.$gte = new Date(startDate as string);
      if (endDate) {
        const eDate = new Date(endDate as string);
        eDate.setUTCHours(23, 59, 59, 999);
        filter.transactionDate.$lte = eDate;
      }
    }

    if (search) {
      const q = String(search).trim();
      const searchRegex = new RegExp(q, 'i');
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

    const transactions = await FinancialTransaction.find(filter)
      .populate('targetHalaqah', 'name level')
      .populate('recordedBy', 'name email')
      .sort({ transactionDate: -1, createdAt: -1 })
      .limit(200);

    res.json({
      success: true,
      data: transactions,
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
    // 1. Overall Aggregations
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
        totalDonations = t.totalAmount;
        donationsCount = t.count;
      } else if (t._id === TransactionType.EXPENSE) {
        totalExpenses = t.totalAmount;
        expensesCount = t.count;
      }
    });

    const netFundBalance = totalDonations - totalExpenses;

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

    // 4. Monthly trend for last 6 months
    const now = new Date();
    const monthlyTrend: Array<{
      monthLabel: string;
      donations: number;
      expenses: number;
      net: number;
    }> = [];

    for (let i = 5; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);

      const monthTransactions = await FinancialTransaction.find({
        transactionDate: { $gte: start, $lte: end },
      });

      const monthDonations = monthTransactions
        .filter((t) => t.type === TransactionType.INCOME)
        .reduce((sum, t) => sum + t.amount, 0);

      const monthExpenses = monthTransactions
        .filter((t) => t.type === TransactionType.EXPENSE)
        .reduce((sum, t) => sum + t.amount, 0);

      const monthNames = [
        'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
        'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
      ];
      const monthLabel = monthNames[start.getMonth()];

      monthlyTrend.push({
        monthLabel,
        donations: monthDonations,
        expenses: monthExpenses,
        net: monthDonations - monthExpenses,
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
 * Breakdown of donations received and expenses spent per each halaqah
 */
export const getHalaqatBudgets = async (_req: Request, res: Response): Promise<void> => {
  try {
    const halaqat = await Halaqah.find({ status: { $ne: 'COMPLETED' } })
      .populate('teacher', 'name phone')
      .populate('supervisor', 'name')
      .sort({ name: 1 });

    const budgets = await Promise.all(
      halaqat.map(async (h) => {
        const transactions = await FinancialTransaction.find({ targetHalaqah: h._id });

        const totalDonations = transactions
          .filter((t) => t.type === TransactionType.INCOME)
          .reduce((sum, t) => sum + t.amount, 0);

        const totalExpenses = transactions
          .filter((t) => t.type === TransactionType.EXPENSE)
          .reduce((sum, t) => sum + t.amount, 0);

        const activeStudents = await Student.countDocuments({
          currentHalaqah: h._id,
          enrollmentStatus: 'ACTIVE',
        });

        return {
          halaqahId: h._id.toString(),
          halaqahName: h.name,
          level: h.level,
          teacherName: (h.teacher as any)?.name || 'غير محدد',
          supervisorName: (h.supervisor as any)?.name || 'غير محدد',
          enrolledStudents: activeStudents,
          capacity: h.capacity,
          totalDonationsReceived: totalDonations,
          totalExpensesSpent: totalExpenses,
          netBalance: totalDonations - totalExpenses,
          transactionsCount: transactions.length,
        };
      })
    );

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
