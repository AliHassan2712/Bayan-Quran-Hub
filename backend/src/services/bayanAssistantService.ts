import { Types } from 'mongoose';
import { Student } from '../models/Student.js';
import { Halaqah } from '../models/Halaqah.js';
import { User } from '../models/User.js';
import { PerformanceAlert } from '../models/PerformanceAlert.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { FinancialTransaction } from '../models/FinancialTransaction.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { UserRole } from '../types/auth.js';
import { AlertStatus } from '../types/alert.js';
import { envConfig } from '../config/env.js';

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
 * Intelligent Conversational Assistant for Bayan Quran Hub
 * Grounded directly in center database context & Google Gemini API
 */
export const askBayanAssistant = async (
  params: AssistantChatParams
): Promise<AssistantChatResult> => {
  const { userId, userRole, userName, question } = params;

  // 1. Gather scoped real-time context from MongoDB based on role
  const contextSummary = await assembleRoleContext(userId, userRole, userName);

  // 2. Query Gemini AI with context grounding
  const apiKey = envConfig.geminiApiKey || process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const aiResponse = await callGeminiAssistant(
        question,
        userRole,
        userName,
        contextSummary,
        apiKey
      );
      if (aiResponse) {
        return {
          answer: aiResponse.answer,
          suggestedFollowUps: getRoleFollowUps(userRole),
          generatedByAI: true,
          timestamp: new Date().toISOString(),
        };
      }
    } catch (err) {
      console.warn('[Gemini Assistant Fallback to Heuristic]:', err);
    }
  }

  // 3. Fallback to heuristic conversational answers if offline or missing API key
  const fallbackAnswer = generateHeuristicAnswer(question, userRole, contextSummary);
  return {
    answer: fallbackAnswer,
    suggestedFollowUps: getRoleFollowUps(userRole),
    generatedByAI: false,
    timestamp: new Date().toISOString(),
  };
};

/**
 * Assembles role-scoped operational context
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
          .populate({ path: 'student', populate: { path: 'user', select: 'name' } }).populate('halaqah', 'name')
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

        // Fetch last recitation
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
    console.warn('[Assemble Context Warning]:', error);
  }

  return lines.join('\n');
}

/**
 * Direct Google Gemini API caller for Conversational Assistant
 */
async function callGeminiAssistant(
  question: string,
  userRole: UserRole,
  userName: string,
  contextData: string,
  apiKey: string
): Promise<{ answer: string } | null> {
  const systemPrompt = `
أنت «مُساعد بَيَان الذكي»، المساعد الرقمي الإداري والتربوي لمنصة «بَيَان لإدارة مراكز وحلقات القرآن الكريم».
أنت تتحدث بوقار وأدب رفيع ولغة عربية فصيحة وموجزة وواضحة.

مهمتك: الإجابة المباشرة والذكية عن سؤال المستخدم بناءً على بيانات وسياق النظام الحقيقية المرفقة أدناه فقط.

بيانات المستخدم الحالي:
- الاسم: ${userName}
- الدور في النظام: ${userRole}

سياق وبيانات المنصة المحدثة لحظياً:
${contextData || '(لا توجد بيانات إضافية متاحة)'}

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

  const modelsToTry = [envConfig.geminiModel || 'gemini-3.8-flash', 'gemini-flash-latest'];

  for (const model of modelsToTry) {
    let timeout: NodeJS.Timeout | undefined;
    try {
      const controller = new AbortController();
      timeout = setTimeout(() => controller.abort(), 7000);

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: systemPrompt }] }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 2500,
          },
        }),
        signal: controller.signal,
      });

      if (!res.ok) continue;

      const data = (await res.json()) as any;
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText && rawText.trim()) {
        return { answer: rawText.trim() };
      }
    } catch {
      // Continue to next model
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }

  return null;
}

/**
 * Fallback heuristic answer generator when AI API is unavailable
 */
function generateHeuristicAnswer(
  question: string,
  userRole: UserRole,
  contextData: string
): string {
  const q = question.toLowerCase();

  if (q.includes('انخفض') || q.includes('تعثر') || q.includes('تراجع') || q.includes('ضعيف') || q.includes('انقطاع')) {
    if (userRole === UserRole.ADMIN || userRole === UserRole.SUPERVISOR || userRole === UserRole.TEACHER) {
      return `بناءً على سجلات محرك الإنذار المبكر والبيانات التشغيلية المعتمدة في مجمع بَيَان:\n\n${contextData}\n\n📌 التوصية التربوية المكتملة:\n1. توجيه معلمي الحلقات للتركيز على معالجة نقاط الضعف التجويدي أو التأخر في الحفظ فوراً.\n2. التواصل المباشر مع أولياء أمور الطلاب المتعثرين لتنسيق المتابعة المنزلية.\n3. جدولة جلسة مراجعة استدراكية خاصة قبل موعد الاختبارات المرحلية.`;
    }
  }

  if (q.includes('مراجعة') || q.includes('تثبيت') || q.includes('ورد') || q.includes('أوراد') || q.includes('طريقة')) {
    return `وفقاً للبيانات المعتمدة في النظام وسجلات التحصيل القرآني:\n\n${contextData}\n\n💡 خطة التثبيت والمراجعة المقترحة:\n- تخصيص أول 15 دقيقة من كل حلقة للمراجعة الصغرى (آخر 5 أوجه تم حفظها).\n- تخصيص يوم محدد في نهاية الأسبوع للمراجعة الكبرى للمحفوظ القديم.\n- التسميع لزميل في الحلقة (المدارسة الثنائية) لتعزيز الثقة وعدم نسيان المتشابهات.`;
  }

  if (q.includes('ابن') || q.includes('طفل') || q.includes('تقدم') || q.includes('درجة') || q.includes('مستوى') || q.includes('أداء')) {
    return `أهلاً بك يا ولي الأمر الكريم في منصة بَيَان.\nإليك ملخص المسيرة القرآنية ومستوى الإنجاز الأخير المسجل في النظام:\n\n${contextData}\n\n🌟 توجيه ختامي لولي الأمر:\nالجهد المبذول مبارك بإذن الله، ونوصي باستمرار الاستماع للطالب بالمنزل لمدة 10 إلى 15 دقيقة يومياً؛ فالتسميع المنزلي يرفع نسبة الإتقان في الحلقة بمعدل 40% وفق دراسات المركز.`;
  }

  if (q.includes('جزء') || q.includes('أتقنت') || q.includes('مصحف') || q.includes('خطة') || q.includes('هدف')) {
    return `مرحباً بك يا بني وبطل القرآن الكريم!\nإليك بيانات إنجازك القرآني الموثقة في حلقتك:\n\n${contextData}\n\n🎯 همسة تشجيعية:\n«خيركم من تعلم القرآن وعلمه»، استمر في التسميع اليومي والمحافظة على صلاة الفجر ومراجعة وردك، وستصل لختم كتاب الله كاملاً بإذن الله.`;
  }

  // General default answer fully articulated
  return `مرحباً بك في «مساعد بَيَان الذكي».\nإليك ملخص البيانات التشغيلية ذات الصلة بسؤالك الكريم:\n\n${contextData}\n\nإذا كنت ترغب في استعراض تفاصيل إضافية حول طالب معين، أو تقارير مالية، أو كشوف الحضور، يمكنك كتابة سؤالك بدقة أو اختيار أحد الاستفسارات الجاهزة أدناه.`;
}

/**
 * Returns role-appropriate quick follow-up questions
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
