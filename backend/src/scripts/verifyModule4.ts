import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { UserRole } from '../types/auth.js';
import {
  PlanStatus,
  DailyTargetStatus,
  TargetPace,
  DayOfWeek,
} from '../types/weeklyPlan.js';
import {
  createWeeklyPlan,
  updateDailyTargetStatus,
  updateWeeklyPlan,
  deleteWeeklyPlan,
  getStudentActivePlan,
  getStudentPlansHistory,
} from '../controllers/weeklyPlanController.js';
import { generateAdaptiveWeeklyTargets } from '../services/adaptivePlanService.js';
import { consultAIForWeeklyPlan } from '../services/aiPlanAdvisorService.js';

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
  console.log('\n--- 🧪 STARTING MODULE 4 WEEKLY PLANS & AI ADVISOR VERIFICATION ---\n');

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
    // 1. جلب المستخدمين والحلقات التجريبية
    const [teacher1, teacher2] = await User.find({ role: UserRole.TEACHER }).limit(2);
    if (!teacher1 || !teacher2) {
      throw new Error('Need at least two seeded teachers');
    }

    const halaqah1 = await Halaqah.findOne({ teacher: teacher1._id });
    const halaqah2 = await Halaqah.findOne({ teacher: teacher2._id });
    if (!halaqah1 || !halaqah2) {
      throw new Error('Need at least two halaqat assigned to different teachers');
    }

    const studentInHalaqah1 = await Student.findOne({ currentHalaqah: halaqah1._id });
    const studentInHalaqah2 = await Student.findOne({ currentHalaqah: halaqah2._id });
    if (!studentInHalaqah1 || !studentInHalaqah2) {
      throw new Error('Need students enrolled in both halaqat');
    }

    const student1User = await User.findById(studentInHalaqah1.user);
    const parent1User = studentInHalaqah1.parent
      ? await User.findById(studentInHalaqah1.parent)
      : null;

    // --- اختبار 1: رفض createWeeklyPlan عند عدم تطابق التسجيل في الحلقة ---
    {
      const mock = createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        {},
        {
          studentId: studentInHalaqah2._id.toString(), // belongs to halaqah 2
          halaqahId: halaqah1._id.toString(),         // but halaqah 1 passed
          weekStartDate: new Date().toISOString(),
          targetPace: TargetPace.ONE_PAGE,
        }
      );
      await createWeeklyPlan(mock.req, mock.res);
      assert(
        'T1: createWeeklyPlan rejects student not enrolled in halaqah with 400',
        mock.getStatusCode() === 400,
        mock.getData()
      );
    }

    // --- اختبار 2: رفض createWeeklyPlan لمعلم من خارج الحلقة برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.TEACHER },
        {},
        {
          studentId: studentInHalaqah1._id.toString(),
          halaqahId: halaqah1._id.toString(),
          weekStartDate: new Date().toISOString(),
          targetPace: TargetPace.ONE_PAGE,
        }
      );
      await createWeeklyPlan(mock.req, mock.res);
      assert(
        'T2: createWeeklyPlan rejects outsider teacher with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- إنشاء خطة تجريبية فعلية للحلقة 1 ---
    const testWeekStart = new Date();
    testWeekStart.setUTCHours(0, 0, 0, 0);
    const testWeekEnd = new Date(testWeekStart);
    testWeekEnd.setDate(testWeekStart.getDate() + 6);

    const testPlan = await WeeklyPlan.create({
      student: studentInHalaqah1._id,
      halaqah: halaqah1._id,
      teacher: teacher1._id,
      weekStartDate: testWeekStart,
      weekEndDate: testWeekEnd,
      title: 'خطة التحقق الأسبوعية',
      targetPace: TargetPace.ONE_PAGE,
      status: PlanStatus.ACTIVE,
      dailyTargets: [
        {
          dayOfWeek: DayOfWeek.SUNDAY,
          date: testWeekStart,
          newMemorization: {
            surahNumber: 1,
            surahName: 'الفاتحة',
            fromAyah: 1,
            toAyah: 7,
            description: 'سورة الفاتحة كاملة',
          },
          status: DailyTargetStatus.PENDING,
        },
      ],
      createdBy: teacher1._id,
    });

    // --- اختبار 3: رفض updateDailyTargetStatus لمعلم من خارج الحلقة برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.TEACHER },
        { id: testPlan._id.toString() },
        { dayOfWeek: DayOfWeek.SUNDAY, status: DailyTargetStatus.COMPLETED }
      );
      await updateDailyTargetStatus(mock.req, mock.res);
      assert(
        'T3: updateDailyTargetStatus rejects outsider teacher with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- اختبار 4: تحديد الهدف كـ COMPLETED وضبط verifiedBy/At عبر updateDailyTargetStatus ---
    {
      const mock = createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        { id: testPlan._id.toString() },
        { dayOfWeek: DayOfWeek.SUNDAY, status: DailyTargetStatus.COMPLETED }
      );
      await updateDailyTargetStatus(mock.req, mock.res);
      const updated = await WeeklyPlan.findById(testPlan._id);
      const sundayTarget = updated?.dailyTargets.find((t) => t.dayOfWeek === DayOfWeek.SUNDAY);
      assert(
        'T4: updateDailyTargetStatus sets COMPLETED and verifiedAt/verifiedBy',
        mock.getStatusCode() === 200 &&
          sundayTarget?.status === DailyTargetStatus.COMPLETED &&
          sundayTarget?.verifiedBy?.toString() === teacher1._id.toString() &&
          sundayTarget?.verifiedAt != null,
        sundayTarget
      );
    }

    // --- اختبار 5: إعادة تعيين verifiedAt/verifiedBy عند التغيير إلى PENDING عبر updateDailyTargetStatus ---
    {
      const mock = createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        { id: testPlan._id.toString() },
        { dayOfWeek: DayOfWeek.SUNDAY, status: DailyTargetStatus.PENDING }
      );
      await updateDailyTargetStatus(mock.req, mock.res);
      const updated = await WeeklyPlan.findById(testPlan._id);
      const sundayTarget = updated?.dailyTargets.find((t) => t.dayOfWeek === DayOfWeek.SUNDAY);
      assert(
        'T5: updateDailyTargetStatus resets verifiedAt/verifiedBy to null on unmarking',
        mock.getStatusCode() === 200 &&
          sundayTarget?.status === DailyTargetStatus.PENDING &&
          sundayTarget?.verifiedBy == null &&
          sundayTarget?.verifiedAt == null,
        sundayTarget
      );
    }

    // --- اختبار 6: رفض updateWeeklyPlan لمعلم من خارج الحلقة برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.TEACHER },
        { id: testPlan._id.toString() },
        { title: 'خطة تم اختراقها' }
      );
      await updateWeeklyPlan(mock.req, mock.res);
      assert(
        'T6: updateWeeklyPlan rejects outsider teacher with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- اختبار 7: رفض deleteWeeklyPlan لمعلم من خارج الحلقة برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.TEACHER },
        { id: testPlan._id.toString() }
      );
      await deleteWeeklyPlan(mock.req, mock.res);
      assert(
        'T7: deleteWeeklyPlan rejects outsider teacher with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- اختبار 8: رفض getStudentActivePlan لطالب غير معني برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: studentInHalaqah2.user?.toString(), role: UserRole.STUDENT },
        { studentId: studentInHalaqah1._id.toString() }
      );
      await getStudentActivePlan(mock.req, mock.res);
      assert(
        'T8: getStudentActivePlan rejects unrelated student with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- اختبار 9: السماح عبر getStudentActivePlan للطالب المخوّل برمز 200 ---
    {
      const mock = createMockReqRes(
        { id: studentInHalaqah1.user?.toString(), role: UserRole.STUDENT },
        { studentId: studentInHalaqah1._id.toString() }
      );
      await getStudentActivePlan(mock.req, mock.res);
      assert(
        'T9: getStudentActivePlan allows legitimate student with 200',
        mock.getStatusCode() === 200 && mock.getData()?.success === true,
        mock.getData()
      );
    }

    // --- اختبار 10: رفض getStudentPlansHistory لولي أمر غير مرتبط بالطالب برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.PARENT }, // random parent ID
        { studentId: studentInHalaqah1._id.toString() }
      );
      await getStudentPlansHistory(mock.req, mock.res);
      assert(
        'T10: getStudentPlansHistory rejects unrelated parent with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- اختبار 11: السماح عبر getStudentPlansHistory للطالب المخوّل برمز 200 ---
    {
      const mock = createMockReqRes(
        { id: studentInHalaqah1.user?.toString(), role: UserRole.STUDENT },
        { studentId: studentInHalaqah1._id.toString() }
      );
      await getStudentPlansHistory(mock.req, mock.res);
      assert(
        'T11: getStudentPlansHistory allows legitimate student with 200',
        mock.getStatusCode() === 200 && mock.getData()?.success === true,
        mock.getData()
      );
    }

    // --- اختبار 12: الحفاظ على الترتيب الزمني للأيام في generateAdaptiveWeeklyTargets ---
    {
      const outOfOrderDays = [DayOfWeek.THURSDAY, DayOfWeek.SUNDAY, DayOfWeek.TUESDAY];
      const { dailyTargets } = generateAdaptiveWeeklyTargets({
        weekStartDate: new Date('2026-11-01'),
        targetPace: TargetPace.ONE_PAGE,
        daysToInclude: outOfOrderDays,
        startSurahNumber: 1,
        startAyahNumber: 1,
      });

      const daySequence = dailyTargets.map((d) => d.dayOfWeek);
      const isSorted =
        daySequence[0] === DayOfWeek.SUNDAY &&
        daySequence[1] === DayOfWeek.TUESDAY &&
        daySequence[2] === DayOfWeek.THURSDAY;

      assert(
        'T12: generateAdaptiveWeeklyTargets automatically sorts study days chronologically',
        isSorted,
        daySequence
      );
    }

    // --- اختبار 13: تقييد قيمة startAyahNumber الخارجة عن النطاق في generateAdaptiveWeeklyTargets ---
    {
      const { dailyTargets } = generateAdaptiveWeeklyTargets({
        weekStartDate: new Date('2026-11-01'),
        targetPace: TargetPace.ONE_PAGE,
        startSurahNumber: 1, // Al-Fatihah has 7 ayahs
        startAyahNumber: 999, // out of bounds
      });

      const firstTarget = dailyTargets[0];
      assert(
        'T13: generateAdaptiveWeeklyTargets clamps excessive startAyahNumber to max totalAyahs',
        firstTarget?.newMemorization?.fromAyah === 7,
        firstTarget?.newMemorization
      );
    }

    // --- الاختبار 14: التحقق من اعتماد consultAIForWeeklyPlan على الذكاء الاصطناعي الفعلي ورفض العمل دون اتصال ---
    {
      let threwUnavailable = false;
      let aiResult: any = null;
      try {
        aiResult = await consultAIForWeeklyPlan({
          studentName: 'أحمد علي',
          currentLevel: 'JUZ_AMMA_TABARAK',
          memorizedJuzCount: 2,
          currentSurah: 'النبأ',
          currentAyah: 1,
          weekStartDate: new Date('2026-11-01'),
          recentSessions: [
            {
              score: 95,
              memorizationMistakes: 0,
              tajweedMistakes: 1,
              passed: true,
              sessionType: 'MEMORIZATION',
            },
          ],
          attendanceRate: 95,
        });
      } catch (err: any) {
        threwUnavailable = err?.name === 'AIServiceUnavailableError';
      }

      assert(
        'T14: consultAIForWeeklyPlan يتطلب الذكاء الاصطناعي الحقيقي أو يطلق خطأ عدم التوفر',
        threwUnavailable || (aiResult?.advice?.generatedByAI === true && Array.isArray(aiResult?.dailyTargets)),
        aiResult || { threwUnavailable }
      );
    }

    // تنظيف الخطة التجريبية
    await WeeklyPlan.findByIdAndDelete(testPlan._id);
  } catch (err: any) {
    console.error('Test execution error:', err);
    failed++;
  }

  console.log(`\n========================================`);
  console.log(`Total tests: ${passed + failed}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`========================================\n`);

  process.exit(failed > 0 ? 1 : 0);
}

runTests();
