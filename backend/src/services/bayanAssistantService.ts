import { Student } from '../models/Student.js';
import { Halaqah } from '../models/Halaqah.js';
import { User } from '../models/User.js';
import { PerformanceAlert } from '../models/PerformanceAlert.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { FinancialTransaction } from '../models/FinancialTransaction.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { UserRole } from '../types/auth.js';
import { AlertStatus } from '../types/alert.js';
import { callGeminiText } from './geminiClient.js';

export interface AssistantChatParams {
  userId: string;
  userRole: UserRole;
  userName: string;
  question: string;
}

export interface AssistantChatResult {
  answer: string;
  suggestedFollowUps: string[];
  generatedByAI: boolean;
  timestamp: string;
}

/**
 * مساعد بَيَان التفاعلي الذكي
 * يعتمد كلياً على ربط بيانات قاعدة البيانات الحقيقية بنموذج Google Gemini AI دون ردود وهمية عند انقطاع الاتصال.
 */
export const askBayanAssistant = async (
  params: AssistantChatParams
): Promise<AssistantChatResult> => {
  const { userId, userRole, userName, question } = params;

  // 1. تجميع السياق اللحظي من قاعدة البيانات بما يتوافق مع صلاحيات الدور
  const contextSummary = await assembleRoleContext(userId, userRole, userName);

  // 2. توجيه السؤال إلى Gemini AI مع السياق التشغيلي الحقيقي
  const systemPrompt = `
أنت «مُساعد بَيَان الذكي»، المساعد الرقمي الإداري والتربوي لمنصة «بَيَان لإدارة مراكز وحلقات القرآن الكريم».
أنت تتحدث بوقار وأدب رفيع ولغة عربية فصيحة وموجزة وواضحة.

مهمتك: الإجابة المباشرة والذكية عن سؤال المستخدم بناءً على بيانات وسياق النظام الحقيقية المرفقة أدناه فقط.

بيانات المستخدم الحالي:
- الاسم: ${userName}
- الدور في النظام: ${userRole}

سياق وبيانات المنصة المحدثة لحظياً:
${contextSummary || '(لا توجد بيانات إضافية متاحة)'}

سؤال المستخدم:
"${question}"

إرشادات الصياغة:
1. أجب بأسلوب مباشر ومكتمل دون مقدمات حشو طويلة (فقرة مركزة أو نقاط واضحة).
2. إذا سأل المدير أو المعلم عن الطلاب المتعثرين أو من يحتاج مراجعة، اذكر الأسماء والبيانات الموجودة في السياق أعلاه ولا تختلق أسماء وهمية.
3. إذا سأل ولي الأمر عن ابنه، أعطه ملخصاً واقعياً دافئاً ومشجعاً عن إنجازه ودرجاته.
4. إذا سأل الطالب، شجعه بكلمات طيبة من روح القرآن الكريم مع تذكيره بورده.
5. استشهد بالقيم القرآنية النبيلة عند تقديم النصائح التربوية.
6. مهم جداً: احرص على أن تكون الإجابة كاملة وتامة لغوياً ومختومة بنقطة نهائية، وتجنب تماماً التوقف في منتصف الجملة أو الفكرة.
`;

  const answer = await callGeminiText(systemPrompt, {
    temperature: 0.3,
    maxOutputTokens: 2500,
    timeoutMs: 15000,
  });

  return {
    answer,
    suggestedFollowUps: getRoleFollowUps(userRole),
    generatedByAI: true,
    timestamp: new Date().toISOString(),
  };
};

/**
 * تجميع السياق التشغيلي من قاعدة البيانات حسب دور المستخدم لمنع تسرب بيانات غير مصرح بها
 */
async function assembleRoleContext(
  userId: string,
  userRole: UserRole,
  userName: string
): Promise<string> {
  const lines: string[] = [];

  try {
    if (userRole === UserRole.ADMIN || userRole === UserRole.SUPERVISOR) {
      const [
        totalStudents,
        totalHalaqat,
        totalTeachers,
        activeAlerts,
        recentSessionsCount,
      ] = await Promise.all([
        Student.countDocuments({ enrollmentStatus: 'ACTIVE' }),
        Halaqah.countDocuments({ status: 'ACTIVE' }),
        User.countDocuments({ role: UserRole.TEACHER, isActive: true }),
        PerformanceAlert.find({
          status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
        })
          .populate({ path: 'student', populate: { path: 'user', select: 'name' } })
          .populate('halaqah', 'name')
          .limit(10)
          .lean(),
        RecitationSession.countDocuments(),
      ]);

      lines.push(`إجمالي الطلاب المسجلين بالمركز: ${totalStudents} طالب`);
      lines.push(`إجمالي الحلقات القرآنية النشطة: ${totalHalaqat} حلقة`);
      lines.push(`إجمالي الكادر والمحفظين: ${totalTeachers} محفّظ`);
      lines.push(`إجمالي جلسات التسميع الموثقة: ${recentSessionsCount} جلسة`);
      lines.push(`عدد التنبيهات الأكاديمية والتعثر النشطة حالياً: ${activeAlerts.length} تنبيه`);

      if (activeAlerts.length > 0) {
        lines.push('قائمة الطلاب المتعثرين الذين يحتاجون متابعة وتدخل:');
        for (const al of activeAlerts) {
          const studentDoc = al.student as any;
          const stName = studentDoc?.user?.name || studentDoc?.studentIdNumber || 'طالب مسجل';
          const halaqahName = (al.halaqah as any)?.name || 'حلقة عامة';
          lines.push(`- الطالب: ${stName} | الحلقة: ${halaqahName} | نوع التعثر: ${al.title} | الخطورة: ${al.severity}`);
        }
      } else {
        lines.push('لا توجد حالات تعثر حرجة مسجلة حالياً، الأداء العام مستقر.');
      }
    } else if (userRole === UserRole.TEACHER) {
      const myHalaqat = await Halaqah.find({ teacher: userId, status: 'ACTIVE' }).lean();
      const myHalaqahIds = myHalaqat.map((h) => h._id);

      const [myStudentsCount, myAlerts, recentSessions] = await Promise.all([
        Student.countDocuments({ currentHalaqah: { $in: myHalaqahIds } }),
        PerformanceAlert.find({
          halaqah: { $in: myHalaqahIds },
          status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
        })
          .populate({ path: 'student', populate: { path: 'user', select: 'name' } })
          .limit(8)
          .lean(),
        RecitationSession.find({ teacher: userId })
          .sort({ sessionDate: -1 })
          .limit(5)
          .lean(),
      ]);

      const halaqatNames = myHalaqat.map((h) => h.name).join('، ') || 'الحلقة المعتمدة';
      lines.push(`حلقات الشيخ ${userName}: ${halaqatNames}`);
      lines.push(`إجمالي الطلاب المقيدين في حلقاتك: ${myStudentsCount} طالب`);
      lines.push(`عدد تنبيهات التعثر النشطة في حلقتك: ${myAlerts.length} تنبيه`);

      if (myAlerts.length > 0) {
        lines.push('الطلاب الذين يحتاجون إلى تعزيز ومراجعة في حلقتك:');
        for (const al of myAlerts) {
          lines.push(`- ${al.title} | مستوى الخطورة: ${al.severity} | الإجراء المقترح: ${(al.aiRecommendedAction as any)?.remedialFocus || (al.aiRecommendedAction as any)?.pedagogicalAction || 'مراجعة وتثبيت'}`);
        }
      }

      if (recentSessions.length > 0) {
        const avgScore = Math.round(
          recentSessions.reduce((acc, s) => acc + (s.score || 0), 0) / recentSessions.length
        );
        lines.push(`متوسط إتقان آخر جلسات تسميع: ${avgScore}%`);
      }
    } else if (userRole === UserRole.PARENT) {
      const children = await Student.find({ parent: userId })
        .populate('user', 'name')
        .populate('currentHalaqah', 'name')
        .lean();

      lines.push(`عدد الأبناء المسجلين في المركز القرآني: ${children.length}`);
      for (const ch of children) {
        const chName = (ch.user as any)?.name || 'ابنك';
        const halaqahName = (ch.currentHalaqah as any)?.name || 'حلقة القرآن';
        const currentSurah = ch.currentProgress?.surah || 'الفاتحة';
        const currentAyah = ch.currentProgress?.ayah || 1;
        const memorizedJuz = ch.memorizedJuzCount || 0;

        // جلب آخر جلسة تسميع مسجلة للابن
        const lastRec = await RecitationSession.findOne({ student: ch._id })
          .sort({ sessionDate: -1 })
          .lean();

        lines.push(`--- الابن: ${chName} ---`);
        lines.push(`- الحلقة: ${halaqahName}`);
        lines.push(`- المحفوظ الحالي: ${memorizedJuz} أجزاء من 30`);
        lines.push(`- المحطة الحالية في المصحف: سورة ${currentSurah} (آية ${currentAyah})`);
        if (lastRec) {
          lines.push(`- آخر جلسة تسميع: سورة ${lastRec.toSurah || lastRec.fromSurah}، الدرجة: ${lastRec.score}% (${lastRec.rating})، النتيجة: ${lastRec.passed ? 'ناجح ومتقن' : 'يحتاج إعادة وتثبيت'}`);
          if (lastRec.notes) lines.push(`- ملاحظات المحفّظ الأخيرة: "${lastRec.notes}"`);
        }
      }
    } else if (userRole === UserRole.STUDENT) {
      const student = await Student.findOne({ user: userId })
        .populate('currentHalaqah', 'name schedule room')
        .lean();

      if (student) {
        lines.push(`الطالب: ${userName}`);
        lines.push(`الحلقة: ${(student.currentHalaqah as any)?.name || 'الحلقة القرآنية'}`);
        lines.push(`عدد الأجزاء المتقنة: ${student.memorizedJuzCount || 0} أجزاء`);
        lines.push(`السورة الحالية: ${student.currentProgress?.surah || 'جزء عم'}`);

        const lastRec = await RecitationSession.findOne({ student: student._id })
          .sort({ sessionDate: -1 })
          .lean();

        if (lastRec) {
          lines.push(`آخر درجة تسميع حصلت عليها: ${lastRec.score}% في سورة ${lastRec.toSurah || lastRec.fromSurah}`);
        }

        const activePlan = await WeeklyPlan.findOne({ student: student._id, status: 'ACTIVE' }).lean();
        if (activePlan) {
          lines.push(`الخطة الأسبوعية النشطة: ${activePlan.title} (نسبة الإنجاز: ${activePlan.overallCompletionRate || 0}%)`);
        }
      }
    } else if (userRole === UserRole.ACCOUNTANT) {
      const [income, expense] = await Promise.all([
        FinancialTransaction.aggregate([
          { $match: { type: 'INCOME' } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ]),
        FinancialTransaction.aggregate([
          { $match: { type: 'EXPENSE' } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ]),
      ]);

      const totalIncome = income[0]?.total || 0;
      const totalExpense = expense[0]?.total || 0;
      lines.push(`إجمالي التبرعات والواردات: ${totalIncome} شيكل`);
      lines.push(`إجمالي المصروفات وكفالات الحلقات: ${totalExpense} شيكل`);
      lines.push(`صافي الرصيد المالي في خزينة المركز: ${totalIncome - totalExpense} شيكل`);
    }
  } catch (error) {
    console.warn('[تحذير تجميع سياق المساعد الذكي]:', error);
  }

  return lines.join('\n');
}

/**
 * إرجاع أسئلة المتابعة السريعة المناسبة لدور المستخدم
 */
function getRoleFollowUps(role: UserRole): string[] {
  switch (role) {
    case UserRole.ADMIN:
    case UserRole.SUPERVISOR:
      return [
        'كم عدد الطلاب الذين انخفض أداؤهم هذا الشهر؟',
        'ما هو ملخص الأداء العام للحلقات القرآنية؟',
        'هل توجد حالات انقطاع متكرر عن الحضور؟',
      ];
    case UserRole.TEACHER:
      return [
        'من هم الطلاب الذين يحتاجون مراجعة وتثبيت في حلقتي؟',
        'ما هو متوسط درجات آخر جلسات تسميع؟',
        'كيف أحسن التزام الطلاب بالأوراد اليومية؟',
      ];
    case UserRole.PARENT:
      return [
        'كيف كان أداء ابني في آخر جلسة تسميع؟',
        'ما هو الورد القرآني المطلوب هذا الأسبوع؟',
        'كيف أساعد ابني في تثبيت الحفظ بالمنزل؟',
      ];
    case UserRole.STUDENT:
      return [
        'كم جزءاً أتقنت حتى الآن في المصحف الشريف؟',
        'ما هي أفضل طريقة لتثبيت المحفوظ وعدم النسيان؟',
        'ما هو ورودي المقرر لليوم؟',
      ];
    case UserRole.ACCOUNTANT:
      return [
        'ما هو صافي الرصيد المالي المتاح في الخزينة؟',
        'ملخص واردات التبرعات وكفالات الحلقات هذا الشهر',
      ];
    default:
      return [
        'ما هي أهداف منصة بَيَان لإدارة الحلقات؟',
        'كيف يعمل محرك الإنذار المبكر بالذكاء الاصطناعي؟',
      ];
  }
}
