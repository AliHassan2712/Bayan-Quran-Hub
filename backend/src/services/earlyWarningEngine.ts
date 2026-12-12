import { Student } from '../models/Student.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { PerformanceAlert } from '../models/PerformanceAlert.js';
import {
  AlertSeverity,
  AlertType,
  AlertStatus,
  IPerformanceAlert,
} from '../types/alert.js';
import { AttendanceStatus } from '../types/attendance.js';
import { DailyTargetStatus, PlanStatus } from '../types/weeklyPlan.js';
import { dispatchNotification } from '../controllers/notificationController.js';
import { NotificationType } from '../types/notification.js';
import { UserRole } from '../types/auth.js';
import { callGeminiJSON } from './geminiClient.js';

interface ScanResult {
  studentId: string;
  studentName: string;
  alertsCreated: number;
  existingActiveAlerts: number;
}

/**
 * محرك الإنذار المبكر والتدخل العلاجي الذكي
 * يراقب مؤشرات الحضور والتسميع والخطة الأسبوعية ويرفع توصيات علاجية عبر الذكاء الاصطناعي.
 */
export const earlyWarningEngine = {
  /**
   * فحص سجل طالب واحد مقابل كافة قواعد الخطر الأكاديمي
   */
  async scanStudent(studentId: string): Promise<IPerformanceAlert[]> {
    const student = await Student.findById(studentId)
      .populate('user', 'name email phone')
      .populate('currentHalaqah', 'name level teacher');

    if (!student || !student.currentHalaqah) return [];

    const halaqahId = (student.currentHalaqah as any)._id;
    const teacherId = (student.currentHalaqah as any).teacher;
    const studentName = (student.user as any)?.name || 'الطالب';

    const newAlerts: IPerformanceAlert[] = [];

    // حفظ التنبيه بأمان مع تجاهل أخطاء التكرار المتزامن (Unique Partial Index)
    const saveAlertSafely = async (alert: any): Promise<boolean> => {
      try {
        await alert.save();
        newAlerts.push(alert);
        return true;
      } catch (err: any) {
        if (err.code === 11000) {
          console.log(`[إزالة تكرار الإنذار المبكر]: يوجد تنبيه نشط من نوع ${alert.type} للطالب بالفعل`);
          return false;
        }
        throw err;
      }
    };

    // 1. جلب آخر 10 سجلات حضور وحساب الغياب المتتالي
    const recentAttendance = await AttendanceRecord.find({ student: studentId })
      .sort({ date: -1 })
      .limit(10);

    let consecutiveAbsences = 0;
    for (const record of recentAttendance) {
      if (record.status === AttendanceStatus.ABSENT) {
        consecutiveAbsences++;
      } else {
        break;
      }
    }

    // القاعدة الأولى: تراجع الحضور (3 جلسات غياب متتالية فأكثر دون عذر)
    if (consecutiveAbsences >= 3) {
      const existingAlert = await PerformanceAlert.findOne({
        student: studentId,
        type: AlertType.ATTENDANCE_DROP,
        status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
      });

      if (!existingAlert) {
        const severity = consecutiveAbsences >= 4 ? AlertSeverity.CRITICAL : AlertSeverity.HIGH;
        const alert = new PerformanceAlert({
          student: studentId,
          halaqah: halaqahId,
          teacher: teacherId,
          severity,
          type: AlertType.ATTENDANCE_DROP,
          title: `انقطاع متكرر عن الحضور (${consecutiveAbsences} جلسات متتالية)`,
          description: `سجّل الطالب ${studentName} غياباً متواصلاً لـ ${consecutiveAbsences} جلسات تحفيظ دون عذر مقبول، مما يهدد استقرار محفوظه وتفلت الأوراد السابقة.`,
          triggerMetrics: {
            consecutiveAbsences,
            attendanceRate: Math.max(0, 100 - consecutiveAbsences * 15),
          },
          aiRecommendedAction: await generateRemedialIntervention({
            studentName,
            alertType: AlertType.ATTENDANCE_DROP,
            severity,
            metricText: `${consecutiveAbsences} جلسات غياب متتالية`,
          }),
        });
        await saveAlertSafely(alert);
      }
    } else if (consecutiveAbsences === 0) {
      // إغلاق تنبيه الحضور تلقائياً عند انتظام الطالب
      await PerformanceAlert.updateMany(
        {
          student: studentId,
          type: AlertType.ATTENDANCE_DROP,
          status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
        },
        {
          status: AlertStatus.RESOLVED,
          resolutionNotes: 'تم إغلاق التنبيه تلقائياً لانتظام الطالب في الحضور ومواظبته على جلسات الحلقة.',
          resolvedAt: new Date(),
        }
      );
    }

    // 2. جلب آخر 6 جلسات تسميع وفحص التعثر
    const recentRecitations = await RecitationSession.find({ student: studentId })
      .sort({ sessionDate: -1 })
      .limit(6);

    if (recentRecitations.length >= 2) {
      const lastTwo = recentRecitations.slice(0, 2);
      const failedCount = lastTwo.filter((s) => !s.passed).length;
      const lastTwoAvgScore = Math.round(
        lastTwo.reduce((acc, s) => acc + s.score, 0) / lastTwo.length
      );
      const totalMemMistakes = lastTwo.reduce((acc, s) => acc + s.memorizationMistakes, 0);
      const totalTajweedMistakes = lastTwo.reduce((acc, s) => acc + s.tajweedMistakes, 0);

      // القاعدة الثانية: تعثر التسميع (متوسط أقل من 75% أو رسوب جلستين متتاليتين)
      if (failedCount >= 2 || lastTwoAvgScore < 75) {
        const existingAlert = await PerformanceAlert.findOne({
          student: studentId,
          type: AlertType.RECITATION_FAILURE,
          status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
        });

        if (!existingAlert) {
          const severity = lastTwoAvgScore < 60 ? AlertSeverity.CRITICAL : AlertSeverity.HIGH;
          const alert = new PerformanceAlert({
            student: studentId,
            halaqah: halaqahId,
            teacher: teacherId,
            severity,
            type: AlertType.RECITATION_FAILURE,
            title: `تعثر في التسميع وتراجع مؤشرات الإتقان (${lastTwoAvgScore}%)`,
            description: `رُصد تراجع حاد في إتقان الطالب ${studentName} خلال آخر جلستي تسميع بمتوسط درجات ${lastTwoAvgScore}% مع رسوب متكرر (${failedCount} جلسات)، وتفلت في أواخر الآيات.`,
            triggerMetrics: {
              recentAverageScore: lastTwoAvgScore,
              failedSessionsCount: failedCount,
              totalMistakesCount: totalMemMistakes + totalTajweedMistakes,
            },
            aiRecommendedAction: await generateRemedialIntervention({
              studentName,
              alertType: AlertType.RECITATION_FAILURE,
              severity,
              metricText: `متوسط درجات ${lastTwoAvgScore}% ورسوب في ${failedCount} جلسات`,
            }),
          });
          await saveAlertSafely(alert);
        }
      } else if (failedCount === 0 && lastTwoAvgScore >= 80) {
        // إغلاق تنبيه التسميع تلقائياً عند تحسن الأداء
        await PerformanceAlert.updateMany(
          {
            student: studentId,
            type: AlertType.RECITATION_FAILURE,
            status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
          },
          {
            status: AlertStatus.RESOLVED,
            resolutionNotes: `تم إغلاق التنبيه تلقائياً لتجاوز التعثر وارتفاع متوسط التسميع إلى ${lastTwoAvgScore}%.`,
            resolvedAt: new Date(),
          }
        );
      }
    } else if (recentRecitations.length === 1 && recentRecitations[0].passed && recentRecitations[0].score >= 80) {
      // إغلاق تنبيه التسميع إذا أظهر الطالب تحسناً واضحاً في جلسته الجديدة
      await PerformanceAlert.updateMany(
        {
          student: studentId,
          type: AlertType.RECITATION_FAILURE,
          status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
        },
        {
          status: AlertStatus.RESOLVED,
          resolutionNotes: `تم إغلاق التنبيه تلقائياً لتحسن أداء الطالب وحصوله على ${recentRecitations[0].score}% في جلسة التسميع.`,
          resolvedAt: new Date(),
        }
      );
    }

    // 3. فحص الخطة الأسبوعية النشطة
    const activePlan = await WeeklyPlan.findOne({
      student: studentId,
      status: PlanStatus.ACTIVE,
    });

    if (activePlan && activePlan.dailyTargets && activePlan.dailyTargets.length > 0) {
      const missedCount = activePlan.dailyTargets.filter(
        (t) => t.status === DailyTargetStatus.MISSED
      ).length;

      // القاعدة الثالثة: تفويت يومين أو أكثر من أوراد الخطة الأسبوعية
      if (missedCount >= 2) {
        const existingAlert = await PerformanceAlert.findOne({
          student: studentId,
          type: AlertType.PLAN_TARGETS_MISSED,
          status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
        });

        if (!existingAlert) {
          const severity = missedCount >= 3 ? AlertSeverity.HIGH : AlertSeverity.MEDIUM;
          const alert = new PerformanceAlert({
            student: studentId,
            halaqah: halaqahId,
            teacher: teacherId,
            severity,
            type: AlertType.PLAN_TARGETS_MISSED,
            title: `تفويت أوراد الخطة الأسبوعية (${missedCount} أيام فائتة)`,
            description: `فات الطالب ${studentName} إنجاز ${missedCount} أوراد مقررة في خطة الحفظ الأسبوعية الحالية، مما يؤدي لتراكم المتأخرات وصعوبة التثبيت.`,
            triggerMetrics: {
              missedTargetsCount: missedCount,
            },
            aiRecommendedAction: await generateRemedialIntervention({
              studentName,
              alertType: AlertType.PLAN_TARGETS_MISSED,
              severity,
              metricText: `تفويت ${missedCount} أوراد في الخطة الأسبوعية`,
            }),
          });
          await saveAlertSafely(alert);
        }
      }
    }

    // 4. فحص الجمود والانقطاع التام عن التسميع (14 يوماً فأكثر)
    const latestRecitation = await RecitationSession.findOne({ student: studentId }).sort({
      sessionDate: -1,
    });

    if (latestRecitation) {
      const daysSince = Math.floor(
        (Date.now() - new Date(latestRecitation.sessionDate).getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSince >= 14) {
        const existingAlert = await PerformanceAlert.findOne({
          student: studentId,
          type: AlertType.RETENTION_STAGNATION,
          status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
        });

        if (!existingAlert) {
          const alert = new PerformanceAlert({
            student: studentId,
            halaqah: halaqahId,
            teacher: teacherId,
            severity: AlertSeverity.CRITICAL,
            type: AlertType.RETENTION_STAGNATION,
            title: `جمود وانقطاع تام عن التسميع (${daysSince} يوماً)`,
            description: `لم يُسجل للطالب ${studentName} أي جلسة تسميع أو مراجعة منذ ${daysSince} يوماً، مما يستدعي تدخلاً فورياً لإعادة إدماجه في مسار الحلقة.`,
            triggerMetrics: {
              daysSinceLastRecitation: daysSince,
            },
            aiRecommendedAction: await generateRemedialIntervention({
              studentName,
              alertType: AlertType.RETENTION_STAGNATION,
              severity: AlertSeverity.CRITICAL,
              metricText: `مرور ${daysSince} يوماً دون أي تسميع`,
            }),
          });
          await saveAlertSafely(alert);
        }
      } else {
        // إغلاق تنبيه الجمود تلقائياً عند عودة الطالب للتسميع
        await PerformanceAlert.updateMany(
          {
            student: studentId,
            type: AlertType.RETENTION_STAGNATION,
            status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
          },
          {
            status: AlertStatus.RESOLVED,
            resolutionNotes: `تم إغلاق تنبيه الجمود تلقائياً لاستئناف الطالب جلسات التسميع (آخر جلسة منذ ${daysSince} يوماً).`,
            resolvedAt: new Date(),
          }
        );
      }
    }

    // إرسال إشعارات فورية للمحفظ والإدارة عند رصد تنبيهات جديدة
    for (const a of newAlerts) {
      dispatchNotification({
        targetRole: UserRole.ADMIN,
        title: `إنذار تعثر: ${a.title}`,
        message: a.description,
        type: NotificationType.ALERT,
        link: '/dashboard/alerts',
        recipient: teacherId,
        metadata: { studentId, alertId: a._id },
      }).catch((e) => console.error('[خطأ إرسال إشعار الإنذار]:', e));
    }

    return newAlerts;
  },

  /**
   * فحص جميع الطلاب النشطين في حلقة معينة
   */
  async scanHalaqah(halaqahId: string): Promise<ScanResult[]> {
    const students = await Student.find({
      currentHalaqah: halaqahId,
      enrollmentStatus: 'ACTIVE',
    }).populate('user', 'name');

    const results: ScanResult[] = [];

    for (const student of students) {
      const studentId = student._id.toString();
      const existingActiveCount = await PerformanceAlert.countDocuments({
        student: studentId,
        status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
      });

      const created = await this.scanStudent(studentId);
      results.push({
        studentId,
        studentName: (student.user as any)?.name || 'طالب',
        alertsCreated: created.length,
        existingActiveAlerts: existingActiveCount,
      });
    }

    return results;
  },
};

/**
 * توليد خطة التدخل العلاجي والتوجيه التربوي باستخدام Google Gemini AI حصراً
 */
async function generateRemedialIntervention(params: {
  studentName: string;
  alertType: AlertType;
  severity: AlertSeverity;
  metricText: string;
}): Promise<{
  remedialFocus: string;
  pedagogicalAction: string;
  parentNotificationAdvice: string;
  suggestedPlanAdjustment: string;
}> {
  const prompt = `
أنت خبير تربوي في مراكز تحفيظ القرآن الكريم («منصة بَيَان»).
تم رصد إنذار تعثر أكاديمي للطالب (${params.studentName}) بمستوى خطورة (${params.severity}) بسبب (${params.metricText}).
نوع الإنذار: ${params.alertType}.

المطلوب: اقتراح خطة تدخل علاجي وتربوي فورية للمحفّظ والمشرف وولي الأمر.
أجب فقط بصيغة JSON صالحة بالشكل التالي:
{
  "remedialFocus": "عنوان موجز للإجراء العلاجي",
  "pedagogicalAction": "خطوات عملية محددة للشيخ المحفّظ داخل الحلقة لتدارك التعثر (2-3 أسطر باللغة العربية الفصحى)",
  "parentNotificationAdvice": "رسالة واضحة لولي الأمر لتنسيق المتابعة المنزلية دون إحباط الطالب",
  "suggestedPlanAdjustment": "اقتراح تعديل وتيرة الخطة الأسبوعية (مثل: خفض الحفظ لنصف وجه، تكثيف المراجعة الثنائية)"
}
`;

  const parsed = await callGeminiJSON<any>(prompt, {
    temperature: 0.2,
    maxOutputTokens: 1500,
    timeoutMs: 12000,
  });

  return {
    remedialFocus: parsed.remedialFocus || 'إجراء علاجي فوري لتدارك التعثر',
    pedagogicalAction: parsed.pedagogicalAction || 'تخصيص جلسة مراجعة فردية وتثبيت الآيات المتعثرة.',
    parentNotificationAdvice:
      parsed.parentNotificationAdvice || 'نرجو دعم الطالب وتشجيعه على المراجعة اليومية في المنزل.',
    suggestedPlanAdjustment: parsed.suggestedPlanAdjustment || 'تعديل وتيرة الخطة الأسبوعية بما يناسب الطالب.',
  };
}
