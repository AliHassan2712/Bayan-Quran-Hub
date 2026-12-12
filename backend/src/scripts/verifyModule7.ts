import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { UserRole } from '../types/auth.js';
import {
  generateStudentMonthlyReport,
  getAnalyticsOverview,
  getStudentsForReports,
  getLeaderboard,
} from '../controllers/reportController.js';
import { generateStudentAIReport, StudentReportContext } from '../services/aiReportService.js';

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
  console.log('\n--- 🧪 STARTING MODULE 7 REPORTS & LEADERBOARD VERIFICATION ---\n');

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
    // 1. جلب المعلمين والحلقات التجريبية
    const [teacher1, teacher2] = await User.find({ role: UserRole.TEACHER }).limit(2);
    if (!teacher1 || !teacher2) {
      throw new Error('Need at least two seeded teachers');
    }

    const halaqah1 = await Halaqah.findOne({ teacher: teacher1._id });
    const halaqah2 = await Halaqah.findOne({ teacher: teacher2._id });
    if (!halaqah1 || !halaqah2) {
      throw new Error('Need at least two halaqat with different teachers');
    }

    // البحث عن طالب في الحلقة 1 وطالب في الحلقة 2
    let studentH1 = await Student.findOne({ currentHalaqah: halaqah1._id });
    let studentH2 = await Student.findOne({ currentHalaqah: halaqah2._id });

    if (!studentH1) {
      // إعادة تعيين أو إيجاد أي طالب
      studentH1 = await Student.findOne();
      if (studentH1) {
        studentH1.currentHalaqah = halaqah1._id as any;
        await studentH1.save();
      }
    }

    if (!studentH2 || studentH2._id.toString() === studentH1?._id.toString()) {
      const otherStudent = await Student.findOne({ _id: { $ne: studentH1?._id } });
      if (otherStudent) {
        otherStudent.currentHalaqah = halaqah2._id as any;
        await otherStudent.save();
        studentH2 = otherStudent;
      }
    }

    if (!studentH1 || !studentH2) {
      throw new Error('Need at least two students in different halaqat');
    }

    // --- اختبار 1: حماية المعلم من ثغرة IDOR في generateStudentMonthlyReport (C1) ---
    console.log('\n[1] Teacher IDOR Isolation on AI Report Generation:');
    // المعلم 1 يحاول إصدار تقرير لطالب في الحلقة 2 (محظور)
    const { req: t1FailReq, res: t1FailRes, getStatusCode: getT1FailStatus, getData: getT1FailData } =
      createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        {},
        { studentId: studentH2._id.toString() }
      );
    await generateStudentMonthlyReport(t1FailReq, t1FailRes);
    assert(
      'Teacher outside student halaqah receives 403 Forbidden',
      getT1FailStatus() === 403,
      getT1FailData()
    );

    // المعلم 1 يصدر تقريرًا لطالب في حلقته الحلقة 1 (مسموح)
    const { req: t1PassReq, res: t1PassRes, getStatusCode: getT1PassStatus, getData: getT1PassData } =
      createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        {},
        { studentId: studentH1._id.toString() }
      );
    await generateStudentMonthlyReport(t1PassReq, t1PassRes);
    assert(
      'Teacher inside student halaqah receives 200 OK',
      getT1PassStatus() === 200,
      getT1PassData()
    );
    assert(
      'Report contains valid pedagogical context and report payload',
      getT1PassData()?.data?.context && getT1PassData()?.data?.report,
      getT1PassData()?.data
    );

    // اختبار إصابة الذاكرة المؤقتة في الاستدعاء الثاني المتطابق
    const { req: cacheReq, res: cacheRes, getStatusCode: getCacheStatus, getData: getCacheData } =
      createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        {},
        { studentId: studentH1._id.toString() }
      );
    await generateStudentMonthlyReport(cacheReq, cacheRes);
    assert(
      'Second identical call returns 200 OK from cache',
      getCacheStatus() === 200 &&
        getCacheData()?.message?.includes('الذاكرة المؤقتة'),
      getCacheData()?.message
    );

    // --- اختبار 2: التحكم في وصول الطالب وولي الأمر في generateStudentMonthlyReport ---
    console.log('\n[2] Student & Parent Access Control:');
    const studentUser = studentH1.user?.toString();
    const strangerStudentUser = new mongoose.Types.ObjectId().toString();

    // طلب الطالب لتقريره الخاص -> 200 OK
    const { req: stPassReq, res: stPassRes, getStatusCode: getStPassStatus } =
      createMockReqRes(
        { id: studentUser, role: UserRole.STUDENT },
        {},
        { studentId: studentH1._id.toString() }
      );
    await generateStudentMonthlyReport(stPassReq, stPassRes);
    assert('Student requesting own report receives 200 OK', getStPassStatus() === 200);

    // طلب الطالب لتقرير شخص آخر -> 403 Forbidden
    const { req: stFailReq, res: stFailRes, getStatusCode: getStFailStatus } =
      createMockReqRes(
        { id: strangerStudentUser, role: UserRole.STUDENT },
        {},
        { studentId: studentH1._id.toString() }
      );
    await generateStudentMonthlyReport(stFailReq, stFailRes);
    assert('Student requesting another student report receives 403 Forbidden', getStFailStatus() === 403);

    // طلب ولي الأمر لتقرير طالب غير تابع له -> 403 Forbidden
    const strangerParent = new mongoose.Types.ObjectId().toString();
    const { req: pFailReq, res: pFailRes, getStatusCode: getPFailStatus } =
      createMockReqRes(
        { id: strangerParent, role: UserRole.PARENT },
        {},
        { studentId: studentH1._id.toString() }
      );
    await generateStudentMonthlyReport(pFailReq, pFailRes);
    assert('Parent requesting non-child student receives 403 Forbidden', getPFailStatus() === 403);

    // --- اختبار 3: التحقق من عدم صلاحية studentId ---
    console.log('\n[3] Input Validation on studentId:');
    const { req: badIdReq, res: badIdRes, getStatusCode: getBadIdStatus } =
      createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        {},
        { studentId: 'not-an-objectid-123' }
      );
    await generateStudentMonthlyReport(badIdReq, badIdRes);
    assert('Invalid studentId string returns 400 Bad Request', getBadIdStatus() === 400);

    const fakeValidId = new mongoose.Types.ObjectId().toString();
    const { req: nonExistReq, res: nonExistRes, getStatusCode: getNonExistStatus } =
      createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        {},
        { studentId: fakeValidId }
      );
    await generateStudentMonthlyReport(nonExistReq, nonExistRes);
    assert('Non-existent studentId returns 404 Not Found', getNonExistStatus() === 404);

    // --- اختبار 4: تجميعات لوحة الشرف وتنقية المدخلات (H2, M1, M6) ---
    console.log('\n[4] Leaderboard Performance & Sanitization:');
    const { req: lbReq, res: lbRes, getStatusCode: getLbStatus, getData: getLbData } =
      createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        {},
        {},
        { gender: 'MALE', period: 'MONTHLY', limit: '10' }
      );
    await getLeaderboard(lbReq, lbRes);
    assert('getLeaderboard returns 200 OK', getLbStatus() === 200, getLbData());
    assert(
      'Leaderboard payload contains podium and ranked list',
      getLbData()?.data?.podium && Array.isArray(getLbData()?.data?.leaderboard),
      getLbData()?.data
    );
    if (getLbData()?.data?.leaderboard?.length > 0) {
      assert(
        'First ranked student has rank 1 and compositeScore >= 0',
        getLbData()?.data?.leaderboard[0]?.rank === 1 &&
          typeof getLbData()?.data?.leaderboard[0]?.compositeScore === 'number',
        getLbData()?.data?.leaderboard[0]
      );
    }

    // تنقية قيمة limit السالبة
    const { req: negLimReq, res: negLimRes, getStatusCode: getNegLimStatus, getData: getNegLimData } =
      createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        {},
        {},
        { limit: '-5' }
      );
    await getLeaderboard(negLimReq, negLimRes);
    assert(
      'Negative limit clamped safely without array truncation crash',
      getNegLimStatus() === 200 &&
        Array.isArray(getNegLimData()?.data?.leaderboard),
      getNegLimData()?.data?.leaderboard?.length
    );

    // تنقية قيمة gender غير الصالحة
    const { req: invGenReq, res: invGenRes, getData: getInvGenData } =
      createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        {},
        {},
        { gender: 'INVALID_XYZ' }
      );
    await getLeaderboard(invGenReq, invGenRes);
    assert(
      'Invalid gender defaults safely to MALE',
      getInvGenData()?.data?.gender === 'MALE',
      getInvGenData()?.data?.gender
    );

    // --- اختبار 5: تحديد نطاق الصلاحيات حسب الدور في النظرة العامة للتحليلات ---
    console.log('\n[5] Analytics Overview Role Scoping:');
    const { req: anAdminReq, res: anAdminRes, getStatusCode: getAnAdminStatus, getData: getAnAdminData } =
      createMockReqRes({ id: new mongoose.Types.ObjectId().toString(), role: UserRole.ADMIN });
    await getAnalyticsOverview(anAdminReq, anAdminRes);
    assert('Admin receives 200 OK for analytics-overview', getAnAdminStatus() === 200);
    assert(
      'Analytics contains weeklyProgress, attendance breakdown, and levelDistribution',
      Array.isArray(getAnAdminData()?.data?.weeklyProgress) &&
        getAnAdminData()?.data?.attendance &&
        Array.isArray(getAnAdminData()?.data?.levelDistribution),
      getAnAdminData()?.data
    );

    const { req: anTeacherReq, res: anTeacherRes, getStatusCode: getAnTeacherStatus } =
      createMockReqRes({ id: teacher1._id.toString(), role: UserRole.TEACHER });
    await getAnalyticsOverview(anTeacherReq, anTeacherRes);
    assert('Teacher receives 200 OK with scoped analytics', getAnTeacherStatus() === 200);

    // --- اختبار 6: تحديد نطاق قائمة الطلاب للتقارير ---
    console.log('\n[6] Students Dropdown List Scoping:');
    const { req: slTReq, res: slTRes, getStatusCode: getSlTStatus, getData: getSlTData } =
      createMockReqRes({ id: teacher1._id.toString(), role: UserRole.TEACHER });
    await getStudentsForReports(slTReq, slTRes);
    assert('getStudentsForReports returns 200 OK for Teacher', getSlTStatus() === 200);
    assert(
      'Students list is an array and does NOT leak studentPin',
      Array.isArray(getSlTData()?.data) &&
        getSlTData()?.data.every((s: any) => s.studentPin === undefined),
      getSlTData()?.data?.[0]
    );

    // --- الاختبار 7: التحقق من اشتراط الذكاء الاصطناعي الحقيقي في توليد التقارير ---
    console.log('\n[7] فحص اشتراط الذكاء الاصطناعي للتقارير:');
    const mockContext: StudentReportContext = {
      studentId: studentH1._id.toString(),
      studentName: 'أحمد المقرئ',
      currentLevel: 'المستوى الثاني',
      memorizedJuzCount: 5,
      halaqahName: 'حلقة الإمام عاصم',
      teacherName: 'الشيخ الفاضل',
      monthName: 'رجب',
      recitationSummary: {
        totalSessions: 0,
        passedSessions: 0,
        passRate: 0,
        averageScore: 0,
        totalMemorizationMistakes: 0,
        totalTajweedMistakes: 0,
        surahsCovered: [],
        recentScores: [],
      },
      attendanceSummary: {
        totalDays: 0,
        presentDays: 0,
        lateDays: 0,
        absentDays: 0,
        excusedDays: 0,
        attendanceRate: 0,
      },
      alertsCount: 0,
    };

    let reportResult: any = null;
    let threwAiError = false;
    try {
      reportResult = await generateStudentAIReport(mockContext);
    } catch (err: any) {
      threwAiError = err?.name === 'AIServiceUnavailableError';
    }

    assert(
      'توليد التقرير يتم عبر Gemini AI أو يرفض العمل عند انقطاع الاتصال',
      threwAiError || reportResult?.generatedByAI === true,
      reportResult || { threwAiError }
    );

  } catch (error: any) {
    console.error('\n❌ Unexpected error during Module 7 test execution:', error);
    failed++;
  } finally {
    console.log(`\n==================================================`);
    console.log(`Module 7 Verification Complete: ${passed} Passed, ${failed} Failed`);
    console.log(`==================================================\n`);
    await mongoose.disconnect();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
