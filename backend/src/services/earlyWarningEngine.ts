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
import { envConfig } from '../config/env.js';

interface ScanResult {
  studentId: string;
  studentName: string;
  alertsCreated: number;
  existingActiveAlerts: number;
}

/**
 * Intelligent Academic Early Warning & Remedial Intervention Engine
 */
export const earlyWarningEngine = {
  /**
   * Scan a single student against all academic risk rules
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

    const saveAlertSafely = async (alert: any): Promise<boolean> => {
      try {
        await alert.save();
        newAlerts.push(alert);
        return true;
      } catch (err: any) {
        if (err.code === 11000) {
          console.log(`[EarlyWarning Deduplicated]: Active alert of type ${alert.type} already exists for student`);
          return false;
        }
        throw err;
      }
    };

    // 1. Fetch recent attendance records (last 10)
    const recentAttendance = await AttendanceRecord.find({ student: studentId })
      .sort({ date: -1 })
      .limit(10);

    // Calculate consecutive absences
    let consecutiveAbsences = 0;
    for (const record of recentAttendance) {
      if (record.status === AttendanceStatus.ABSENT) {
        consecutiveAbsences++;
      } else {
        break;
      }
    }

    // Rule 1: Attendance Drop (3+ consecutive unexcused absences)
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
      // Auto-resolve any active attendance alerts if student is attending regularly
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

    // 2. Fetch recent recitation sessions (last 6)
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

      // Rule 2: Recitation Failure / Sharp Score Drop (< 75% or 2 consecutive failures)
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
        // Auto-resolve any recitation failure alert if performance recovered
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
      // Auto-resolve recitation failure alert if single new recitation demonstrates solid recovery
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

    // 3. Fetch active weekly plan
    const activePlan = await WeeklyPlan.findOne({
      student: studentId,
      status: PlanStatus.ACTIVE,
    });

    if (activePlan && activePlan.dailyTargets && activePlan.dailyTargets.length > 0) {
      const missedCount = activePlan.dailyTargets.filter(
        (t) => t.status === DailyTargetStatus.MISSED
      ).length;

      // Rule 3: Plan Targets Missed (>= 2 missed daily targets in current week)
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

    // 4. Stagnation Check (No recitation in 14+ days)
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
        // Auto-resolve stagnation alert if student resumed reciting recently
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

    // Reactive Notification Dispatch: Alert teachers and admins immediately
    for (const a of newAlerts) {
      dispatchNotification({
        targetRole: UserRole.ADMIN,
        title: `إنذار تعثر: ${a.title}`,
        message: a.description,
        type: NotificationType.ALERT,
        link: '/dashboard/alerts',
        recipient: teacherId,
        metadata: { studentId, alertId: a._id },
      }).catch((e) => console.error('[Alert Notification Dispatch Error]:', e));
    }

    return newAlerts;
  },

  /**
   * Scan all active students in a halaqah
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
 * Generate AI Pedagogical Remedial Intervention Action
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
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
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
      const modelsToTry = Array.from(
        new Set([envConfig.geminiModel || 'gemini-3.6-flash', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-flash-latest'])
      );
      for (const model of modelsToTry) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);

        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.2,
              },
            }),
          });

          if (res.ok) {
            const json: any = await res.json();
            const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
            if (rawText) {
              let cleaned = rawText.trim();
              if (cleaned.startsWith('```json')) {
                cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
              } else if (cleaned.startsWith('```')) {
                cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
              }
              const parsed = JSON.parse(cleaned);
              return {
                remedialFocus: parsed.remedialFocus || 'إجراء علاجي فوري لتدارك التعثر',
                pedagogicalAction: parsed.pedagogicalAction || '',
                parentNotificationAdvice: parsed.parentNotificationAdvice || '',
                suggestedPlanAdjustment: parsed.suggestedPlanAdjustment || 'تعديل وتيرة الخطة الأسبوعية',
              };
            }
          }
        } catch (fetchErr) {
          console.warn(`[Gemini Early Warning] ${model} request failed or timed out:`, fetchErr);
        } finally {
          clearTimeout(timeoutId);
        }
      }
    } catch (err) {
      console.warn('[Gemini Early Warning Fallback]:', err);
    }
  }

  // Heuristic Template Fallback
  switch (params.alertType) {
    case AlertType.ATTENDANCE_DROP:
      return {
        remedialFocus: 'إعادة الاتصال والتنسيق المباشر مع ولي الأمر',
        pedagogicalAction: `التواصل الهاتفي مع ولي أمر الطالب ${params.studentName} لتفقد ظروفه وحثه على الحضور، واستقبال الطالب بترحيب وترغيب في الجلسة القادمة.`,
        parentNotificationAdvice: `السلام عليكم، نود الاطمئنان على الابن نظراً لتغيبه عن حلقته القرآنية مؤخراً، ونأمل تعاونه في الانتظام للحفاظ على مكتسباته القرآنية.`,
        suggestedPlanAdjustment: 'تثبيت ما سبق حفظه دون إثقاله بورد جديد في أول جلسة بعد العودة.',
      };
    case AlertType.RECITATION_FAILURE:
      return {
        remedialFocus: 'وقف الحفظ الجديد مؤقتاً والتركيز على المراجعة المركزة',
        pedagogicalAction: `تخصيص 15 دقيقة في بداية الحلقة للتسميع الفردي للآيات المتعثرة، وإشراكه في حلقة مراجعة ثنائية (قرين متميز).`,
        parentNotificationAdvice: `يرجى تخصيص 10 دقائق بعد صلاة العصر للاستماع لورد التسميع وتكرار الآيات الصعبة بالمنزل مع تشغيل المصحف المرتل.`,
        suggestedPlanAdjustment: 'خفض وتيرة الحفظ الجديد إلى نصف وجه مع مضاعفة مقدار المراجعة الصغرى.',
      };
    case AlertType.PLAN_TARGETS_MISSED:
      return {
        remedialFocus: 'إعادة مواءمة الورد الأسبوعي وجدولة التعويض',
        pedagogicalAction: `مراجعة أسباب تفويت الورد مع الطالب وتقسيم الأوراد المتراكمة على يومين بدلاً من التراكم في يوم واحد.`,
        parentNotificationAdvice: `نأمل متابعة ورقة الورد اليومي مع الابن والتأكد من إتمام المقدار المخصص لكل يوم قبل النوم.`,
        suggestedPlanAdjustment: 'إعادة توليد خطة أسبوعية بوتيرة مخففة تناسب ظروف الطالب الحالية.',
      };
    case AlertType.RETENTION_STAGNATION:
    default:
      return {
        remedialFocus: 'جلسة تقييم وتدارك شاملة لإعادة التشغيل',
        pedagogicalAction: `عقد جلسة تشخيصية مباشرة لقياس ما تبقّى في ذاكرة الطالب وتحديد نقطة الانطلاق الأنسب دون إحباطه.`,
        parentNotificationAdvice: `نرحب بعودة الابن للحلقة القرآنية ونتطلع لتكاتف الجهود لإعادة انطلاقه المتقن.`,
        suggestedPlanAdjustment: 'إعادة تقييم شاملة وتوليد خطة انطلاق جديدة بالذكاء الاصطناعي.',
      };
  }
}
