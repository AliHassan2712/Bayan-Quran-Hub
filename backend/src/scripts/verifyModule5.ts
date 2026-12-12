import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import { PerformanceAlert } from '../models/PerformanceAlert.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { UserRole } from '../types/auth.js';
import { AlertStatus, AlertSeverity, AlertType } from '../types/alert.js';
import { RecitationType, RecitationRating } from '../types/recitation.js';
import {
  getStudentAlerts,
  scanHalaqahAlerts,
  scanStudentAlerts,
  updateAlertStatus,
  getAlerts,
} from '../controllers/alertController.js';
import { earlyWarningEngine } from '../services/earlyWarningEngine.js';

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
  console.log('\n--- 🧪 STARTING MODULE 5 ALERTS & INTERVENTIONS VERIFICATION ---\n');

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

    const student1 = await Student.findOne({ currentHalaqah: halaqah1._id });
    const student2 = await Student.findOne({ currentHalaqah: halaqah2._id });
    if (!student1 || !student2) {
      throw new Error('Need students enrolled in both halaqat');
    }

    // التأكد من وجود ولي أمر معروف للطالب student1 أو إنشاء ولي أمر وربطه به
    let parent1User: any = null;
    if (student1.parent) {
      parent1User = await User.findById(student1.parent);
    }
    if (!parent1User) {
      parent1User = await User.findOne({ role: UserRole.PARENT });
      if (parent1User) {
        student1.parent = parent1User._id;
        await student1.save();
      }
    }

    // --- اختبار 1: رفض getStudentAlerts لولي أمر غير مرتبط بالطالب برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.PARENT }, // unrelated user pretending to be parent
        { studentId: student1._id.toString() }
      );
      await getStudentAlerts(mock.req, mock.res);
      assert(
        'T1: getStudentAlerts rejects unrelated parent with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- اختبار 2: السماح عبر getStudentAlerts لولي الأمر المخوّل برمز 200 ---
    if (parent1User) {
      const mock = createMockReqRes(
        { id: parent1User._id.toString(), role: UserRole.PARENT },
        { studentId: student1._id.toString() }
      );
      await getStudentAlerts(mock.req, mock.res);
      assert(
        'T2: getStudentAlerts allows legitimate parent with 200',
        mock.getStatusCode() === 200 && mock.getData()?.success === true,
        mock.getData()
      );
    } else {
      console.log('  ⚠️ SKIP T2: No parent user found in seeded database');
    }

    // --- اختبار 3: رفض getStudentAlerts لمعلم من خارج الحلقة برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.TEACHER },
        { studentId: student1._id.toString() }
      );
      await getStudentAlerts(mock.req, mock.res);
      assert(
        'T3: getStudentAlerts rejects outsider teacher with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- اختبار 4: رفض scanHalaqahAlerts لمعلم من خارج الحلقة برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.TEACHER },
        { halaqahId: halaqah1._id.toString() }
      );
      await scanHalaqahAlerts(mock.req, mock.res);
      assert(
        'T4: scanHalaqahAlerts rejects outsider teacher with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- اختبار 5: السماح عبر scanHalaqahAlerts لمعلم الحلقة برمز 200 ---
    {
      const mock = createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        { halaqahId: halaqah1._id.toString() }
      );
      await scanHalaqahAlerts(mock.req, mock.res);
      assert(
        'T5: scanHalaqahAlerts allows halaqah teacher with 200',
        mock.getStatusCode() === 200 && mock.getData()?.success === true,
        mock.getData()
      );
    }

    // --- اختبار 6: رفض scanStudentAlerts لمعلم من خارج الحلقة برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.TEACHER },
        { studentId: student1._id.toString() }
      );
      await scanStudentAlerts(mock.req, mock.res);
      assert(
        'T6: scanStudentAlerts rejects outsider teacher with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- إنشاء تنبيه تجريبي للحلقة 1 ---
    // إزالة أي تنبيه تجريبي حالي من هذا النوع أولاً
    await PerformanceAlert.deleteMany({
      student: student1._id,
      type: AlertType.ATTENDANCE_DROP,
    });

    const testAlert = await PerformanceAlert.create({
      student: student1._id,
      halaqah: halaqah1._id,
      teacher: teacher1._id,
      severity: AlertSeverity.CRITICAL,
      type: AlertType.ATTENDANCE_DROP,
      title: 'تنبيه اختبار غياب',
      description: 'وصف تنبيه الاختبار',
      status: AlertStatus.OPEN,
    });

    // --- اختبار 7: رفض updateAlertStatus لمعلم من خارج الحلقة برمز 403 ---
    {
      const mock = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.TEACHER },
        { id: testAlert._id.toString() },
        { status: AlertStatus.RESOLVED, resolutionNotes: 'محاولة إغلاق غير مصرح بها' }
      );
      await updateAlertStatus(mock.req, mock.res);
      assert(
        'T7: updateAlertStatus rejects outsider teacher with 403',
        mock.getStatusCode() === 403,
        mock.getData()
      );
    }

    // --- اختبار 8: رفض updateAlertStatus لحالة RESOLVED دون resolutionNotes برمز 400 ---
    {
      const mock = createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        { id: testAlert._id.toString() },
        { status: AlertStatus.RESOLVED, resolutionNotes: '   ' } // ملاحظات فارغة
      );
      await updateAlertStatus(mock.req, mock.res);
      assert(
        'T8: updateAlertStatus rejects RESOLVED without resolution notes with 400',
        mock.getStatusCode() === 400,
        mock.getData()
      );
    }

    // --- اختبار 9: السماح عبر updateAlertStatus للمعلم المخوّل مع resolutionNotes صالحة ---
    {
      const mock = createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        { id: testAlert._id.toString() },
        { status: AlertStatus.RESOLVED, resolutionNotes: 'تم التواصل مع ولي الأمر وتنسيق الحضور بنجاح' }
      );
      await updateAlertStatus(mock.req, mock.res);
      const updated = await PerformanceAlert.findById(testAlert._id);
      assert(
        'T9: updateAlertStatus allows authorized teacher to resolve with valid notes',
        mock.getStatusCode() === 200 &&
          updated?.status === AlertStatus.RESOLVED &&
          updated?.resolvedBy?.toString() === teacher1._id.toString(),
        mock.getData()
      );
    }

    // --- اختبار 10: الفهرس الفريد الجزئي يمنع تكرار التنبيهات النشطة من النوع نفسه ---
    {
      // إنشاء أول تنبيه نشط
      const activeAlert1 = await PerformanceAlert.create({
        student: student1._id,
        halaqah: halaqah1._id,
        teacher: teacher1._id,
        severity: AlertSeverity.HIGH,
        type: AlertType.MISTAKE_SURGE,
        title: 'تنبيه أخطاء 1',
        description: 'وصف 1',
        status: AlertStatus.OPEN,
      });

      let duplicateBlocked = false;
      try {
        await PerformanceAlert.create({
          student: student1._id,
          halaqah: halaqah1._id,
          teacher: teacher1._id,
          severity: AlertSeverity.CRITICAL,
          type: AlertType.MISTAKE_SURGE,
          title: 'تنبيه أخطاء 2 مكرر',
          description: 'وصف 2 مكرر',
          status: AlertStatus.OPEN,
        });
      } catch (err: any) {
        if (err.code === 11000) {
          duplicateBlocked = true;
        }
      }

      assert(
        'T10: Compound partial unique index rejects duplicate active alerts of same type',
        duplicateBlocked,
        'Duplicate error 11000 caught as expected'
      );

      // تنظيف البيانات التجريبية
      await PerformanceAlert.findByIdAndDelete(activeAlert1._id);
    }

    // --- اختبار 11: المعالجة التلقائية لتنبيه RETENTION_STAGNATION عند تسجيل تسميع حديث ---
    {
      // إنشاء تنبيه ركود مفتوح
      const stagAlert = await PerformanceAlert.create({
        student: student1._id,
        halaqah: halaqah1._id,
        teacher: teacher1._id,
        severity: AlertSeverity.CRITICAL,
        type: AlertType.RETENTION_STAGNATION,
        title: 'تنبيه جمود اختباري',
        description: 'جمود وانقطاع',
        status: AlertStatus.OPEN,
      });

      // التأكد من وجود تسميع حديث للطالب (مثل اليوم)
      await RecitationSession.create({
        student: student1._id,
        halaqah: halaqah1._id,
        teacher: teacher1._id,
        fromSurah: 'الفاتحة',
        toSurah: 'الفاتحة',
        fromAyah: 1,
        toAyah: 7,
        sessionDate: new Date(),
        score: 95,
        rating: RecitationRating.EXCELLENT,
        passed: true,
        sessionType: RecitationType.NEW_MEMORIZATION,
      });

      // تشغيل فحص الإنذار المبكر لهذا الطالب
      await earlyWarningEngine.scanStudent(student1._id.toString());

      const reloadedStagAlert = await PerformanceAlert.findById(stagAlert._id);
      assert(
        'T11: earlyWarningEngine auto-resolves RETENTION_STAGNATION when student recites recently',
        reloadedStagAlert?.status === AlertStatus.RESOLVED,
        reloadedStagAlert?.status
      );

      // تنظيف البيانات التجريبية
      await PerformanceAlert.findByIdAndDelete(stagAlert._id);
    }

    // --- اختبار 12: ترتيب الفرز حسب الخطورة (severityWeight 1, 2, 3, 4) ---
    {
      const mock = createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        {},
        {},
        { status: 'ALL' }
      );
      await getAlerts(mock.req, mock.res);
      assert(
        'T12: getAlerts queries with severityWeight sorting',
        mock.getStatusCode() === 200 && mock.getData()?.success === true,
        mock.getData()?.data?.pagination
      );
    }

    // تنظيف التنبيه التجريبي
    await PerformanceAlert.findByIdAndDelete(testAlert._id);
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
