import { Request, Response } from 'express';
import mongoosePackage from 'mongoose';
const { Types } = mongoosePackage;
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { Student } from '../models/Student.js';
import { Halaqah } from '../models/Halaqah.js';
import {
  PlanStatus,
  DailyTargetStatus,
  TargetPace,
  CreateWeeklyPlanPayload,
  GenerateAdaptivePlanPayload,
  UpdateDailyTargetStatusPayload,
  UpdateWeeklyPlanPayload,
} from '../types/weeklyPlan.js';
import { consultAIForWeeklyPlan } from '../services/aiPlanAdvisorService.js';
import { AIServiceUnavailableError } from '../services/geminiClient.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { AttendanceStatus } from '../types/attendance.js';
import { getSurahByNameOrNumber } from '../constants/quranData.js';

// توحيد التاريخ إلى بداية اليوم بتوقيت UTC لتفادي فروق المناطق الزمنية عند المقارنة
const normalizeToStartOfDay = (dateInput?: string | Date): Date => {
  const d = dateInput ? new Date(dateInput) : new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

/**
 * تجميع السياق الأكاديمي الحقيقي للطالب (التسميع، الحضور، ونقطة الانطلاق القرآنية) لتمريره إلى الذكاء الاصطناعي
 */
async function buildStudentAIContext(
  student: any,
  weekStartDate: Date,
  options: {
    startSurahNumber?: number;
    startAyahNumber?: number;
    daysToInclude?: any[];
    requestedPace?: TargetPace;
  }
) {
  const studentId = student._id.toString();

  // جلب آخر 8 جلسات تسميع وسجلات الحضور لحساب الالتزام والأداء الفعلي
  const [recentSessions, attendanceRecords] = await Promise.all([
    RecitationSession.find({ student: studentId })
      .sort({ sessionDate: -1 })
      .limit(8)
      .select('score memorizationMistakes tajweedMistakes passed sessionType'),
    AttendanceRecord.find({ student: studentId }),
  ]);

  let presentOrLate = 0;
  attendanceRecords.forEach((r) => {
    if (
      r.status === AttendanceStatus.PRESENT ||
      r.status === AttendanceStatus.LATE
    ) {
      presentOrLate++;
    }
  });

  const attendanceRate =
    attendanceRecords.length > 0
      ? Math.round((presentOrLate / attendanceRecords.length) * 100)
      : 100;

  // تحديد سورة وآية الانطلاق من الطلب الصريح أو من تقدم الطالب المسجل
  let startSurah = options.startSurahNumber;
  if (!startSurah && student.currentProgress?.surah) {
    const meta = getSurahByNameOrNumber(student.currentProgress.surah);
    if (meta) startSurah = meta.number;
  }
  if (!startSurah) {
    if (
      student.currentLevel === 'TALQEEN_BEGINNER' ||
      student.currentLevel === 'JUZ_AMMA_TABARAK'
    ) {
      startSurah = 78; // سورة النبأ (بداية جزء عم)
    } else {
      startSurah = 1;
    }
  }

  const startAyah =
    options.startAyahNumber ||
    Number(student.currentProgress?.ayah) ||
    1;

  const startSurahMeta = getSurahByNameOrNumber(startSurah);
  const startSurahName = startSurahMeta ? `سورة ${startSurahMeta.name}` : `سورة ${startSurah}`;
  const studentName = (student.user as any)?.name || 'طالب';

  return {
    studentName,
    startSurah,
    startAyah,
    startSurahName,
    attendanceRate,
    recentSessionsCount: recentSessions.length,
    aiInput: {
      studentName,
      currentLevel: student.currentLevel,
      memorizedJuzCount: student.memorizedJuzCount || 0,
      currentSurah: student.currentProgress?.surah || startSurahName,
      currentAyah: startAyah,
      startSurahNumber: startSurah,
      startAyahNumber: startAyah,
      startSurahName,
      weekStartDate,
      daysToInclude: options.daysToInclude,
      requestedPace: options.requestedPace,
      recentSessions: recentSessions.map((s) => ({
        score: s.score,
        memorizationMistakes: s.memorizationMistakes,
        tajweedMistakes: s.tajweedMistakes,
        passed: s.passed,
        sessionType: s.sessionType,
      })),
      attendanceRate,
    },
  };
}

/**
 * 1. POST /api/plans
 * إنشاء خطة أسبوعية يدوياً لطالب محدد
 */
export const createWeeklyPlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    const payload: CreateWeeklyPlanPayload = req.body;

    if (!payload.studentId || !payload.halaqahId || !payload.weekStartDate) {
      res.status(400).json({
        success: false,
        message: 'بيانات الخطة غير مكتملة (معرف الطالب، الحلقة، وتاريخ البداية مطلوبة)',
      });
      return;
    }

    if (
      !Types.ObjectId.isValid(payload.studentId) ||
      !Types.ObjectId.isValid(payload.halaqahId)
    ) {
      res.status(400).json({ success: false, message: 'معرف الطالب أو الحلقة غير صالح' });
      return;
    }

    const [student, halaqah] = await Promise.all([
      Student.findById(payload.studentId),
      Halaqah.findById(payload.halaqahId),
    ]);

    if (!student) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على سجل الطالب' });
      return;
    }

    if (!halaqah) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على الحلقة القرآنية' });
      return;
    }

    // التحقق من انتماء الطالب للحلقة المحددة
    if (student.currentHalaqah?.toString() !== payload.halaqahId) {
      res.status(400).json({ success: false, message: 'الطالب غير مسجل في هذه الحلقة' });
      return;
    }

    // التحقق من صلاحية المحفّظ على الحلقة
    const currentUserRole = (req as any).user?.role;
    if (currentUserRole === 'TEACHER') {
      if (halaqah.teacher?.toString() !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بإنشاء خطة لحلقة معلم آخر' });
        return;
      }
    }

    const startDate = normalizeToStartOfDay(payload.weekStartDate);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);
    endDate.setUTCHours(23, 59, 59, 999);

    // إلغاء تفعيل أي خطة نشطة سابقة لنفس الطالب في نفس بداية الأسبوع
    await WeeklyPlan.updateMany(
      {
        student: payload.studentId,
        weekStartDate: startDate,
        status: PlanStatus.ACTIVE,
      },
      { status: PlanStatus.CANCELLED }
    );

    const newPlan = new WeeklyPlan({
      student: payload.studentId,
      halaqah: payload.halaqahId,
      teacher: halaqah.teacher || currentUserId,
      weekStartDate: startDate,
      weekEndDate: endDate,
      title: payload.title || 'خطة الحفظ والمراجعة الأسبوعية',
      targetPace: payload.targetPace || TargetPace.ONE_PAGE,
      dailyTargets: (payload.dailyTargets || []).map((t) => ({
        ...t,
        date: normalizeToStartOfDay(t.date),
        status: DailyTargetStatus.PENDING,
      })),
      status: PlanStatus.ACTIVE,
      notes: (payload.notes || '').trim(),
      createdBy: currentUserId,
    });

    await newPlan.save();

    const populated = await WeeklyPlan.findById(newPlan._id)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('halaqah', 'name level')
      .populate('teacher', 'name email');

    res.status(201).json({
      success: true,
      message: 'تم إنشاء واعتماد الخطة الأسبوعية بنجاح',
      data: populated,
    });
  } catch (error: any) {
    console.error('[خطأ إنشاء الخطة الأسبوعية]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في إنشاء الخطة الأسبوعية',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2. POST /api/plans/adaptive/generate
 * اعتماد وحفظ خطة الذكاء الاصطناعي الأسبوعية (أو توليدها عبر Gemini AI إذا لم تُرسل أهداف مولدة مسبقاً)
 */
export const generateAdaptivePlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    const payload: GenerateAdaptivePlanPayload & { saveImmediately?: boolean } =
      req.body;

    if (!payload.studentId || !payload.weekStartDate) {
      res.status(400).json({
        success: false,
        message: 'بيانات الخطة غير مكتملة (معرف الطالب وتاريخ البداية مطلوبان)',
      });
      return;
    }

    if (!Types.ObjectId.isValid(payload.studentId)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    const student = await Student.findById(payload.studentId)
      .populate('user', 'name email')
      .populate('currentHalaqah', 'name level teacher');

    if (!student) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على سجل الطالب' });
      return;
    }

    const currentUserRole = (req as any).user?.role;
    if (currentUserRole === 'TEACHER') {
      const teacherId = (student.currentHalaqah as any)?.teacher?.toString();
      if (teacherId !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بتوليد خطة لطالب خارج حلقتك' });
        return;
      }
    }

    const halaqahId =
      payload.halaqahId ||
      student.currentHalaqah?._id?.toString() ||
      student.currentHalaqah?.toString();

    if (!halaqahId) {
      res.status(400).json({
        success: false,
        message: 'الطالب غير مسكن في أي حلقة قرآنية حالياً',
      });
      return;
    }

    const halaqah = await Halaqah.findById(halaqahId);
    if (!halaqah) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على الحلقة' });
      return;
    }

    const weekStartDate = normalizeToStartOfDay(payload.weekStartDate);

    // إذا كانت الأهداف اليومية المولدة بالذكاء الاصطناعي مرفقة وموثقة نعتمدها مباشرة، وإلا نستدعي الذكاء الاصطناعي الحقيقي
    const hasVerifiedAiDraft =
      Array.isArray(payload.dailyTargets) &&
      payload.dailyTargets.length > 0 &&
      payload.aiRecommendation?.generatedByAI === true;

    let dailyTargets: any[];
    let weekEndDate: Date;
    let aiAdvice = payload.aiRecommendation;
    let studentMetaForPreview: any = null;

    if (hasVerifiedAiDraft) {
      dailyTargets = payload.dailyTargets!.map((t) => ({
        ...t,
        date: normalizeToStartOfDay(t.date),
        status: DailyTargetStatus.PENDING,
      }));
      const maxTime = Math.max(...dailyTargets.map((t) => new Date(t.date).getTime()));
      weekEndDate = new Date(maxTime);
      weekEndDate.setUTCHours(23, 59, 59, 999);
    } else {
      const ctx = await buildStudentAIContext(student, weekStartDate, {
        startSurahNumber: payload.startSurahNumber,
        startAyahNumber: payload.startAyahNumber,
        daysToInclude: payload.daysToInclude,
        requestedPace: payload.targetPace,
      });
      const aiResult = await consultAIForWeeklyPlan(ctx.aiInput);
      dailyTargets = aiResult.dailyTargets;
      weekEndDate = aiResult.weekEndDate;
      aiAdvice = aiResult.advice;
      studentMetaForPreview = {
        id: student._id.toString(),
        name: ctx.studentName,
        currentLevel: student.currentLevel,
        memorizedJuzCount: student.memorizedJuzCount,
      };
    }

    const resolvedPace = payload.targetPace || aiAdvice?.recommendedPace || TargetPace.ONE_PAGE;

    const planData: any = {
      student: student._id,
      halaqah: halaqah._id,
      teacher: halaqah.teacher || currentUserId,
      weekStartDate,
      weekEndDate,
      title: `خطة الحفظ الذكية بالـ AI - ${aiAdvice?.primaryFocus || 'خطة أسبوعية متكيفة'}`,
      targetPace: resolvedPace,
      dailyTargets,
      status: PlanStatus.ACTIVE,
      notes: payload.notes || aiAdvice?.pedagogicalAdvice || '',
      aiRecommendation: aiAdvice,
      createdBy: currentUserId,
    };

    // حفظ الخطة واعتمادها مباشرة في قاعدة البيانات
    if (payload.saveImmediately) {
      await WeeklyPlan.updateMany(
        {
          student: student._id,
          weekStartDate,
          status: PlanStatus.ACTIVE,
        },
        { status: PlanStatus.CANCELLED }
      );

      const createdPlan = await WeeklyPlan.create(planData);
      const populated = await WeeklyPlan.findById(createdPlan._id)
        .populate({
          path: 'student',
          populate: { path: 'user', select: 'name email' },
        })
        .populate('halaqah', 'name level')
        .populate('teacher', 'name email');

      res.status(201).json({
        success: true,
        message: 'تم توليد واعتماد خطة الذكاء الاصطناعي الأسبوعية بنجاح',
        data: populated,
      });
      return;
    }

    // إرجاع معاينة الخطة للمحفّظ قبل الاعتماد النهائي
    res.json({
      success: true,
      message: 'تم توليد مسودة الخطة الذكية بنجاح للمراجعة والاعتماد',
      data: {
        ...planData,
        aiAdvice,
        studentInfo: studentMetaForPreview || {
          id: student._id.toString(),
          name: (student.user as any)?.name || 'طالب',
          currentLevel: student.currentLevel,
          memorizedJuzCount: student.memorizedJuzCount,
        },
        halaqahInfo: {
          id: halaqah._id.toString(),
          name: halaqah.name,
          level: halaqah.level,
        },
      },
    });
  } catch (error: any) {
    if (error instanceof AIServiceUnavailableError) {
      res.status(error.statusCode).json({
        success: false,
        code: error.code,
        message: error.message,
      });
      return;
    }
    console.error('[خطأ توليد الخطة التكيفية]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في توليد الخطة الأسبوعية بالذكاء الاصطناعي',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2.b POST /api/plans/adaptive/ai-recommendation
 * استشارة المستشار التربوي (Gemini AI) لتشخيص الطالب وإنشاء خطته الأسبوعية كاملةً
 */
export const generateAIPlanRecommendation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const currentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    const {
      studentId,
      weekStartDate,
      daysToInclude,
      startSurahNumber,
      startAyahNumber,
      targetPace,
      saveImmediately,
    } = req.body;

    if (!studentId || !Types.ObjectId.isValid(studentId)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    const student = await Student.findById(studentId)
      .populate('user', 'name email')
      .populate('currentHalaqah', 'name level teacher');

    if (!student) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على سجل الطالب' });
      return;
    }

    const halaqahObj = student.currentHalaqah as any;
    if (!halaqahObj) {
      res.status(400).json({
        success: false,
        message: 'الطالب غير مسكن في أي حلقة قرآنية حالياً',
      });
      return;
    }

    const currentUserRole = (req as any).user?.role;
    if (currentUserRole === 'TEACHER') {
      const teacherId = halaqahObj.teacher?.toString();
      if (teacherId !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك باستشارة الذكاء الاصطناعي لطالب خارج حلقتك' });
        return;
      }
    }

    const targetStartDate = normalizeToStartOfDay(weekStartDate);
    const ctx = await buildStudentAIContext(student, targetStartDate, {
      startSurahNumber,
      startAyahNumber,
      daysToInclude,
      requestedPace: targetPace,
    });

    // استدعاء Gemini AI لتشخيص مستوى الطالب وبناء جدول الأوراد اليومية كاملاً
    const aiResult = await consultAIForWeeklyPlan(ctx.aiInput);
    const { advice: aiAdvice, dailyTargets, weekEndDate } = aiResult;

    const planData = {
      student: student._id,
      halaqah: halaqahObj._id,
      teacher: halaqahObj.teacher || currentUserId,
      weekStartDate: targetStartDate,
      weekEndDate,
      title: `خطة الحفظ الذكية بالـ AI - ${aiAdvice.primaryFocus}`,
      targetPace: aiAdvice.recommendedPace,
      dailyTargets,
      status: PlanStatus.ACTIVE,
      notes: aiAdvice.pedagogicalAdvice,
      aiRecommendation: aiAdvice,
      createdBy: currentUserId,
    };

    if (saveImmediately) {
      await WeeklyPlan.updateMany(
        {
          student: student._id,
          weekStartDate: targetStartDate,
          status: PlanStatus.ACTIVE,
        },
        { status: PlanStatus.CANCELLED }
      );

      const createdPlan = await WeeklyPlan.create(planData);
      const populated = await WeeklyPlan.findById(createdPlan._id)
        .populate({
          path: 'student',
          populate: { path: 'user', select: 'name email' },
        })
        .populate('halaqah', 'name level')
        .populate('teacher', 'name email');

      res.status(201).json({
        success: true,
        message: 'تم اعتماد وتفعيل خطة الذكاء الاصطناعي الأسبوعية بنجاح',
        data: populated,
      });
      return;
    }

    res.json({
      success: true,
      message: 'تم توليد الخطة الذكية وتشخيص مستوى الطالب بالذكاء الاصطناعي بنجاح',
      data: {
        ...planData,
        aiAdvice,
        studentInfo: {
          id: student._id.toString(),
          name: ctx.studentName,
          currentLevel: student.currentLevel,
          memorizedJuzCount: student.memorizedJuzCount,
          currentProgress: student.currentProgress,
          startSurah: ctx.startSurah,
          startSurahName: ctx.startSurahName,
          startAyah: ctx.startAyah,
          attendanceRate: ctx.attendanceRate,
          recentSessionsCount: ctx.recentSessionsCount,
        },
        halaqahInfo: {
          id: halaqahObj._id.toString(),
          name: halaqahObj.name,
          level: halaqahObj.level,
        },
      },
    });
  } catch (error: any) {
    if (error instanceof AIServiceUnavailableError) {
      res.status(error.statusCode).json({
        success: false,
        code: error.code,
        message: error.message,
      });
      return;
    }
    console.error('[خطأ توصية خطة الذكاء الاصطناعي]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استشارة وتوليد خطة الذكاء الاصطناعي',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 3. GET /api/plans/student/:studentId/active
 * جلب الخطة الأسبوعية النشطة الحالية للطالب (أو أحدث خطة مسجلة)
 */
export const getStudentActivePlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.params.studentId as string;

    if (!Types.ObjectId.isValid(studentId)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    const studentDoc = await Student.findById(studentId);
    if (!studentDoc) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على سجل الطالب' });
      return;
    }

    // حماية الوصول والتحقق من الصلاحيات لمنع الوصول غير المصرح به (IDOR)
    if (currentUserRole === 'STUDENT') {
      if (studentDoc.user?.toString() !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على خطة طالب آخر' });
        return;
      }
    } else if (currentUserRole === 'PARENT') {
      if (studentDoc.parent?.toString() !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على خطة طالب ليس تحت ولايتك' });
        return;
      }
    } else if (currentUserRole === 'TEACHER') {
      const teacherHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const teacherHalaqahIds = teacherHalaqat.map((h) => h._id.toString());
      if (!studentDoc.currentHalaqah || !teacherHalaqahIds.includes(studentDoc.currentHalaqah.toString())) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على خطة طالب خارج حلقتك' });
        return;
      }
    }

    // البحث عن خطة نشطة أولاً، وإلا جلب أحدث خطة محفوظة
    let plan = await WeeklyPlan.findOne({
      student: studentId,
      status: PlanStatus.ACTIVE,
    })
      .sort({ weekStartDate: -1 })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email phone' },
      })
      .populate('halaqah', 'name level')
      .populate('teacher', 'name email phone');

    if (!plan) {
      plan = await WeeklyPlan.findOne({ student: studentId })
        .sort({ weekStartDate: -1 })
        .populate({
          path: 'student',
          populate: { path: 'user', select: 'name email phone' },
        })
        .populate('halaqah', 'name level')
        .populate('teacher', 'name email phone');
    }

    res.json({
      success: true,
      data: plan,
    });
  } catch (error: any) {
    console.error('[خطأ جلب الخطة النشطة للطالب]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع الخطة الأسبوعية للطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 4. GET /api/plans/student/:studentId/history
 * استرجاع سجل الخطط الأسبوعية للطالب مع التقسيم لصفحات
 */
export const getStudentPlansHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.params.studentId as string;
    const { page = 1, limit = 10 } = req.query;

    if (!Types.ObjectId.isValid(studentId)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    const studentDoc = await Student.findById(studentId);
    if (!studentDoc) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على سجل الطالب' });
      return;
    }

    if (currentUserRole === 'STUDENT') {
      if (studentDoc.user?.toString() !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على سجل خطط طالب آخر' });
        return;
      }
    } else if (currentUserRole === 'PARENT') {
      if (studentDoc.parent?.toString() !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على سجل خطط طالب ليس تحت ولايتك' });
        return;
      }
    } else if (currentUserRole === 'TEACHER') {
      const teacherHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const teacherHalaqahIds = teacherHalaqat.map((h) => h._id.toString());
      if (!studentDoc.currentHalaqah || !teacherHalaqahIds.includes(studentDoc.currentHalaqah.toString())) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على سجل خطط طالب خارج حلقتك' });
        return;
      }
    }

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [plans, total] = await Promise.all([
      WeeklyPlan.find({ student: studentId })
        .sort({ weekStartDate: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('halaqah', 'name level')
        .populate('teacher', 'name'),
      WeeklyPlan.countDocuments({ student: studentId }),
    ]);

    res.json({
      success: true,
      data: {
        plans,
        pagination: {
          totalItems: total,
          currentPage: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1,
          hasNextPage: pageNum < (Math.ceil(total / limitNum) || 1),
          hasPrevPage: pageNum > 1,
        },
      },
    });
  } catch (error: any) {
    console.error('[خطأ جلب سجل خطط الطالب]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع سجل خطط الطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 5. GET /api/plans/halaqah/:halaqahId
 * استرجاع خطط جميع طلاب حلقة محددة لأسبوع أو حالة معينة
 */
export const getHalaqahWeeklyPlans = async (req: Request, res: Response): Promise<void> => {
  try {
    const halaqahId = req.params.halaqahId as string;
    const { weekDate, status } = req.query;

    if (!Types.ObjectId.isValid(halaqahId)) {
      res.status(400).json({ success: false, message: 'معرف الحلقة غير صالح' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === 'TEACHER') {
      const halaqah = await Halaqah.findById(halaqahId);
      if (!halaqah || halaqah.teacher?.toString() !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك باستعراض خطط حلقة تتبع معلماً آخر' });
        return;
      }
    }

    const query: any = { halaqah: halaqahId };

    if (weekDate) {
      const targetDate = normalizeToStartOfDay(weekDate as string);
      query.weekStartDate = targetDate;
    }

    if (status && Object.values(PlanStatus).includes(status as PlanStatus)) {
      query.status = status;
    }

    const plans = await WeeklyPlan.find(query)
      .sort({ createdAt: -1 })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('teacher', 'name');

    res.json({
      success: true,
      data: plans,
    });
  } catch (error: any) {
    console.error('[خطأ جلب خطط الحلقة الأسبوعية]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع خطط الحلقة الأسبوعية',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 6. PATCH /api/plans/:id/daily-target
 * تحديث حالة إنجاز ورد يوم محدد (مُنجز، جزئي، فائت) من قبل المحفّظ
 */
export const updateDailyTargetStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    const planId = req.params.id as string;
    const { dayOfWeek, status, notes }: UpdateDailyTargetStatusPayload = req.body;

    if (!Types.ObjectId.isValid(planId)) {
      res.status(400).json({ success: false, message: 'معرف الخطة غير صالح' });
      return;
    }

    if (!dayOfWeek || !status) {
      res.status(400).json({
        success: false,
        message: 'اليوم المستهدف والحالة مطلوبان للتحديث',
      });
      return;
    }

    const plan = await WeeklyPlan.findById(planId);
    if (!plan) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على الخطة المطلوبة' });
      return;
    }

    const currentUserRole = (req as any).user?.role;
    if (currentUserRole === 'TEACHER') {
      const isPlanTeacher = plan.teacher?.toString() === currentUserId;
      if (!isPlanTeacher) {
        const halaqah = await Halaqah.findById(plan.halaqah).select('teacher');
        if (!halaqah || halaqah.teacher?.toString() !== currentUserId) {
          res.status(403).json({ success: false, message: 'غير مصرح لك بتحديث ورد طالب في حلقة أخرى' });
          return;
        }
      }
    }

    const targetIndex = plan.dailyTargets.findIndex((t) => t.dayOfWeek === dayOfWeek);
    if (targetIndex === -1) {
      res.status(404).json({
        success: false,
        message: `لم يتم العثور على هدف يوم ${dayOfWeek} في هذه الخطة`,
      });
      return;
    }

    plan.dailyTargets[targetIndex].status = status;
    if (notes !== undefined) {
      plan.dailyTargets[targetIndex].notes = notes.trim();
    }

    if (status === DailyTargetStatus.COMPLETED) {
      plan.dailyTargets[targetIndex].verifiedAt = new Date();
      plan.dailyTargets[targetIndex].verifiedBy = new Types.ObjectId(currentUserId);
    } else {
      plan.dailyTargets[targetIndex].verifiedAt = null as any;
      plan.dailyTargets[targetIndex].verifiedBy = null as any;
    }

    await plan.save();

    res.json({
      success: true,
      message: 'تم تحديث حالة إنجاز الورد اليومي بنجاح',
      data: plan,
    });
  } catch (error: any) {
    console.error('[خطأ تحديث حالة الورد اليومي]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث حالة الورد اليومي',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 7. PATCH /api/plans/:id
 * تعديل عنوان أو حالة أو ملاحظات الخطة الأسبوعية
 */
export const updateWeeklyPlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const planId = req.params.id as string;
    const payload: UpdateWeeklyPlanPayload = req.body;

    if (!Types.ObjectId.isValid(planId)) {
      res.status(400).json({ success: false, message: 'معرف الخطة غير صالح' });
      return;
    }

    const plan = await WeeklyPlan.findById(planId);
    if (!plan) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على الخطة المطلوبة' });
      return;
    }

    const currentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === 'TEACHER') {
      const isPlanTeacher = plan.teacher?.toString() === currentUserId;
      if (!isPlanTeacher) {
        const halaqah = await Halaqah.findById(plan.halaqah).select('teacher');
        if (!halaqah || halaqah.teacher?.toString() !== currentUserId) {
          res.status(403).json({ success: false, message: 'غير مصرح لك بتعديل خطة حلقة أخرى' });
          return;
        }
      }
    }

    if (payload.title) plan.title = payload.title.trim();
    if (payload.status && Object.values(PlanStatus).includes(payload.status)) {
      plan.status = payload.status;
    }
    if (payload.notes !== undefined) plan.notes = payload.notes.trim();
    if (payload.dailyTargets && Array.isArray(payload.dailyTargets)) {
      plan.dailyTargets = payload.dailyTargets;
    }

    await plan.save();

    res.json({
      success: true,
      message: 'تم تحديث الخطة الأسبوعية بنجاح',
      data: plan,
    });
  } catch (error: any) {
    console.error('[خطأ تحديث الخطة الأسبوعية]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث بيانات الخطة الأسبوعية',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 8. DELETE /api/plans/:id
 * حذف خطة أسبوعية من النظام
 */
export const deleteWeeklyPlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const planId = req.params.id as string;

    if (!Types.ObjectId.isValid(planId)) {
      res.status(400).json({ success: false, message: 'معرف الخطة غير صالح' });
      return;
    }

    const plan = await WeeklyPlan.findById(planId);
    if (!plan) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على الخطة' });
      return;
    }

    const currentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === 'TEACHER') {
      const isPlanTeacher = plan.teacher?.toString() === currentUserId;
      if (!isPlanTeacher) {
        const halaqah = await Halaqah.findById(plan.halaqah).select('teacher');
        if (!halaqah || halaqah.teacher?.toString() !== currentUserId) {
          res.status(403).json({ success: false, message: 'غير مصرح لك بحذف خطة حلقة أخرى' });
          return;
        }
      }
    }

    await WeeklyPlan.findByIdAndDelete(planId);

    res.json({
      success: true,
      message: 'تم حذف الخطة الأسبوعية بنجاح',
    });
  } catch (error: any) {
    console.error('[خطأ حذف الخطة الأسبوعية]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في حذف الخطة الأسبوعية',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
