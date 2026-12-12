import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import { FinancialTransaction } from '../models/FinancialTransaction.js';
import { UserRole } from '../types/auth.js';
import {
  TransactionType,
  IncomeCategory,
  ExpenseCategory,
  PaymentMethod,
} from '../types/finance.js';
import {
  recordDonation,
  recordExpense,
  getTransactions,
  getFinanceOverview,
  getHalaqatBudgets,
} from '../controllers/financeController.js';

dotenv.config();

function createMockReqRes(user: any, params: any = {}, body: any = {}, query: any = {}) {
  let statusCode = 200;
  let responseData: any = null;

  const req: any = {
    user,
    params,
    body,
    query,
  };

  const res: any = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(data: any) {
      responseData = data;
      return this;
    },
  };

  return {
    req,
    res,
    getStatusCode: () => statusCode,
    getData: () => responseData,
  };
}

async function runTests() {
  await connectDB();
  console.log('\n--- 🧪 STARTING MODULE 6 FINANCE & VOUCHERS VERIFICATION ---\n');

  let passed = 0;
  let failed = 0;

  function assert(description: string, condition: boolean, extraInfo: any = '') {
    if (condition) {
      console.log(`  ✅ PASS: ${description}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${description}`);
      if (extraInfo) console.error('     Details:', extraInfo);
      failed++;
    }
  }

  try {
    // 1. جلب المستخدمين التجريبيين
    let accountant = await User.findOne({ role: UserRole.ACCOUNTANT });
    if (!accountant) {
      accountant = await User.create({
        name: 'المحاسب المعتمد',
        email: 'accountant_test@bayan.org',
        password: 'Password@123',
        role: UserRole.ACCOUNTANT,
      });
    }

    const halaqah = await Halaqah.findOne();
    const student = await Student.findOne();
    if (!halaqah || !student) {
      throw new Error('Seed data required: halaqah and student must exist');
    }

    // --- اختبار 1: تسلسل توليد أرقام الإيصالات وعزل السنوات (C1, H1) ---
    console.log('\n[1] Receipt Number Generation Sequence & Year Mismatch:');
    const don2026_1 = await (FinancialTransaction as any).generateReceiptNumber(
      TransactionType.INCOME,
      new Date('2026-03-15')
    );
    assert(
      'Receipt number for 2026 starts with DON-2026-',
      don2026_1.startsWith('DON-2026-'),
      don2026_1
    );

    const exp2026_1 = await (FinancialTransaction as any).generateReceiptNumber(
      TransactionType.EXPENSE,
      new Date('2026-03-15')
    );
    assert(
      'Expense receipt starts with EXP-2026-',
      exp2026_1.startsWith('EXP-2026-'),
      exp2026_1
    );

    const don2025 = await (FinancialTransaction as any).generateReceiptNumber(
      TransactionType.INCOME,
      new Date('2025-06-01')
    );
    assert(
      'Target date in 2025 generates DON-2025- prefix',
      don2025.startsWith('DON-2025-'),
      don2025
    );

    // --- اختبار 2: تسجيل تبرع صالح بمبلغ عشري ---
    console.log('\n[2] Record Valid Donation & Rounding:');
    const { req: donReq, res: donRes, getStatusCode: getDonStatus, getData: getDonData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {
          amount: 150.555, // Should round to 150.56
          donorName: 'أبو عبد الله',
          donorPhone: '0599123456',
          incomeCategory: IncomeCategory.GENERAL_DONATION,
          targetHalaqah: halaqah._id.toString(),
          paymentMethod: PaymentMethod.CASH,
          notes: 'تبرع لاختبار الدقة العشرية',
        }
      );

    await recordDonation(donReq, donRes);
    assert('recordDonation returns 201 Created', getDonStatus() === 201, getDonData());
    assert(
      'Donation amount rounded to 2 decimal places (150.56)',
      getDonData()?.data?.amount === 150.56,
      getDonData()?.data?.amount
    );
    assert(
      'Donation receipt number correctly generated and saved',
      typeof getDonData()?.data?.receiptNumber === 'string' &&
        getDonData()?.data?.receiptNumber.startsWith('DON-'),
      getDonData()?.data?.receiptNumber
    );

    // --- اختبار 3: التحقق من الصحة - مبلغ سالب أو لا نهائي أو صفري (H2) ---
    console.log('\n[3] Validation Bounds on Amount:');
    const { req: negReq, res: negRes, getStatusCode: getNegStatus, getData: getNegData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {
          amount: -50,
          incomeCategory: IncomeCategory.GENERAL_DONATION,
        }
      );
    await recordDonation(negReq, negRes);
    assert('Negative amount rejected with 400', getNegStatus() === 400, getNegData());

    const { req: zeroReq, res: zeroRes, getStatusCode: getZeroStatus, getData: getZeroData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {
          amount: 0,
          incomeCategory: IncomeCategory.GENERAL_DONATION,
        }
      );
    await recordDonation(zeroReq, zeroRes);
    assert('Zero amount rejected with 400', getZeroStatus() === 400, getZeroData());

    // --- اختبار 4: التحقق من الصحة - وجود الكيان (الحلقة والطالب) ---
    console.log('\n[4] Validation of Referenced Entities:');
    const fakeId = new mongoose.Types.ObjectId().toString();
    const { req: fakeHReq, res: fakeHRes, getStatusCode: getFakeHStatus, getData: getFakeHData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {
          amount: 100,
          incomeCategory: IncomeCategory.GENERAL_DONATION,
          targetHalaqah: fakeId,
        }
      );
    await recordDonation(fakeHReq, fakeHRes);
    assert('Non-existent targetHalaqah rejected with 400', getFakeHStatus() === 400, getFakeHData());

    const { req: fakeSReq, res: fakeSRes, getStatusCode: getFakeSStatus, getData: getFakeSData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {
          amount: 100,
          incomeCategory: IncomeCategory.STUDENT_SPONSORSHIP,
          targetStudent: fakeId,
        }
      );
    await recordDonation(fakeSReq, fakeSRes);
    assert('Non-existent targetStudent rejected with 400', getFakeSStatus() === 400, getFakeSData());

    // --- اختبار 5: التحقق من الصحة - حدود التاريخ (المستقبل والماضي البعيد) ---
    console.log('\n[5] Date Limits Validation:');
    const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const { req: futReq, res: futRes, getStatusCode: getFutStatus, getData: getFutData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {
          amount: 100,
          incomeCategory: IncomeCategory.GENERAL_DONATION,
          transactionDate: futureDate,
        }
      );
    await recordDonation(futReq, futRes);
    assert('Future date > 24 hours rejected with 400', getFutStatus() === 400, getFutData());

    const oldDate = '2015-01-01';
    const { req: oldReq, res: oldRes, getStatusCode: getOldStatus, getData: getOldData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {
          amount: 100,
          incomeCategory: IncomeCategory.GENERAL_DONATION,
          transactionDate: oldDate,
        }
      );
    await recordDonation(oldReq, oldRes);
    assert('Old date prior to 2020 rejected with 400', getOldStatus() === 400, getOldData());

    // --- اختبار 6: التحقق من صحة تسجيل المصروفات ---
    console.log('\n[6] Record Expense Validation:');
    const { req: expFailReq, res: expFailRes, getStatusCode: getExpFailStatus, getData: getExpFailData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {
          amount: 75,
          // حقل beneficiaryName مفقود
          expenseCategory: ExpenseCategory.TEACHER_HONORARIUM,
        }
      );
    await recordExpense(expFailReq, expFailRes);
    assert('Expense without beneficiaryName rejected with 400', getExpFailStatus() === 400, getExpFailData());

    const { req: expReq, res: expRes, getStatusCode: getExpStatus, getData: getExpData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {
          amount: 250,
          beneficiaryName: 'شركة الضيافة والتجهيزات',
          expenseCategory: ExpenseCategory.HOSPITALITY_ACTIVITIES,
          paymentMethod: PaymentMethod.CASH,
          notes: 'شراء ضيافة للحفل التكريمي',
        }
      );
    await recordExpense(expReq, expRes);
    assert('Valid expense returns 201 Created', getExpStatus() === 201, getExpData());
    assert(
      'Expense receipt starts with EXP-',
      getExpData()?.data?.receiptNumber?.startsWith('EXP-'),
      getExpData()?.data?.receiptNumber
    );

    // --- اختبار 7: ترقيم صفحات قائمة المعاملات والبحث الآمن مع تهريب المحارف (H3, M1) ---
    console.log('\n[7] Transactions List & Search Sanitization:');
    const { req: listReq, res: listRes, getStatusCode: getListStatus, getData: getListData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {},
        { page: '1', limit: '10' }
      );
    await getTransactions(listReq, listRes);
    assert('getTransactions returns 200 OK', getListStatus() === 200, getListData());
    assert(
      'Response data is array of transactions for frontend backwards-compatibility',
      Array.isArray(getListData()?.data),
      getListData()?.data?.length
    );
    assert(
      'Pagination metadata present with totalItems',
      typeof getListData()?.pagination?.totalItems === 'number' &&
        getListData()?.pagination?.currentPage === 1,
      getListData()?.pagination
    );

    // البحث باستخدام محارف تعبيرات نمطية خاصة قد تسبب تعطلًا أو ReDoS إذا لم يتم تهريبها
    const { req: searchReq, res: searchRes, getStatusCode: getSearchStatus, getData: getSearchData } =
      createMockReqRes(
        { id: accountant._id, role: UserRole.ACCOUNTANT },
        {},
        {},
        { search: '.*+?^${}()|[]\\' }
      );
    await getTransactions(searchReq, searchRes);
    assert(
      'Search with special regex characters executes safely without crash',
      getSearchStatus() === 200,
      getSearchData()
    );

    // --- اختبار 8: تجميع النظرة العامة المالية ---
    console.log('\n[8] Finance Overview Aggregations:');
    const { req: ovReq, res: ovRes, getStatusCode: getOvStatus, getData: getOvData } =
      createMockReqRes({ id: accountant._id, role: UserRole.ACCOUNTANT });
    await getFinanceOverview(ovReq, ovRes);
    assert('getFinanceOverview returns 200 OK', getOvStatus() === 200, getOvData());
    const ov = getOvData()?.data;
    assert(
      'Overview contains rounded totalDonations and totalExpenses',
      typeof ov?.totalDonations === 'number' && typeof ov?.totalExpenses === 'number',
      ov
    );
    assert(
      'Net fund balance equals donations - expenses',
      ov?.netFundBalance === Math.round((ov.totalDonations - ov.totalExpenses) * 100) / 100,
      ov?.netFundBalance
    );
    assert(
      'Monthly trend returns 6 months without duplicate database loops',
      Array.isArray(ov?.monthlyTrend) && ov?.monthlyTrend.length === 6,
      ov?.monthlyTrend?.length
    );

    // --- اختبار 9: التجميع المحسّن لميزانيات الحلقات ---
    console.log('\n[9] Halaqat Budgets Aggregations (O(1) queries):');
    const { req: bReq, res: bRes, getStatusCode: getBStatus, getData: getBData } =
      createMockReqRes({ id: accountant._id, role: UserRole.ACCOUNTANT });
    await getHalaqatBudgets(bReq, bRes);
    assert('getHalaqatBudgets returns 200 OK', getBStatus() === 200, getBData());
    const budgets = getBData()?.data;
    assert('Budgets is non-empty array', Array.isArray(budgets) && budgets.length > 0, budgets?.length);
    const firstBudget = budgets?.[0];
    assert(
      'Budget item contains expected fields (halaqahName, enrolledStudents, netBalance)',
      firstBudget &&
        typeof firstBudget.halaqahName === 'string' &&
        typeof firstBudget.enrolledStudents === 'number' &&
        typeof firstBudget.netBalance === 'number',
      firstBudget
    );

  } catch (error: any) {
    console.error('\n❌ Unexpected error during Module 6 test execution:', error);
    failed++;
  } finally {
    console.log(`\n==================================================`);
    console.log(`Module 6 Verification Complete: ${passed} Passed, ${failed} Failed`);
    console.log(`==================================================\n`);
    await mongoose.disconnect();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
