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
import { generateAdaptiveWeeklyTargets } from '../services/adaptivePlanService.js';
import { consultAIForWeeklyPlan } from '../services/aiPlanAdvisorService.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { AttendanceStatus } from '../types/attendance.js';
import { getSurahByNameOrNumber } from '../constants/quranData.js';

const normalizeToStartOfDay = (dateInput?: string | Date): Date => {
  const d = dateInput ? new Date(dateInput) : new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

/**
 * 1. POST /api/plans
 * Manually create a weekly plan for a student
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

    // Verify student belongs to this halaqah
    if (student.currentHalaqah?.toString() !== payload.halaqahId) {
      res.status(400).json({ success: false, message: 'الطالب غير مسجل في هذه الحلقة' });
      return;
    }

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

    // Deactivate previous active plans for the same student on this start date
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
    console.error('[Create Weekly Plan Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في إنشاء الخطة الأسبوعية',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2. POST /api/plans/adaptive/generate
 * Auto-generate an adaptive weekly plan based on student current progress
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
        message: 'بيانات التوليد التكيفي غير مكتملة (معرف الطالب وتاريخ البداية مطلوبان)',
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

    // Resolve starting point: override or student currentProgress
    let startSurah = payload.startSurahNumber;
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
      payload.startAyahNumber ||
      Number(student.currentProgress?.ayah) ||
      1;

    const { dailyTargets, weekEndDate } = generateAdaptiveWeeklyTargets({
      weekStartDate,
      targetPace: payload.targetPace || TargetPace.ONE_PAGE,
      daysToInclude: payload.daysToInclude,
      startSurahNumber: startSurah,
      startAyahNumber: startAyah,
      currentLevel: student.currentLevel,
      memorizedJuzCount: student.memorizedJuzCount || 0,
    });

    const planData: any = {
      student: student._id,
      halaqah: halaqah._id,
      teacher: halaqah.teacher || currentUserId,
      weekStartDate,
      weekEndDate,
      title: payload.aiRecommendation
        ? `خطة الحفظ الذكية بالـ AI - ${payload.aiRecommendation.primaryFocus}`
        : `خطة الحفظ التكيفية (${payload.targetPace || TargetPace.ONE_PAGE})`,
      targetPace: payload.targetPace || TargetPace.ONE_PAGE,
      dailyTargets,
      status: PlanStatus.ACTIVE,
      notes: payload.notes || payload.aiRecommendation?.pedagogicalAdvice || '',
      aiRecommendation: payload.aiRecommendation,
      createdBy: currentUserId,
    };

    // If caller wants to save immediately to DB
    if (payload.saveImmediately) {
      // Cancel previous active plan for same week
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
        message: 'تم توليد واعتماد الخطة الأسبوعية التكيفية بنجاح',
        data: populated,
      });
      return;
    }

    // Otherwise return preview for teacher inspection
    res.json({
      success: true,
      message: 'تم توليد مسودة الخطة التكيفية بنجاح للمراجعة والاعتماد',
      data: {
        ...planData,
        studentInfo: {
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
    console.error('[Generate Adaptive Plan Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في توليد الخطة الأسبوعية التكيفية',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2.b POST /api/plans/adaptive/ai-recommendation
 * Consult AI Pedagogical Advisor to diagnose student and recommend personalized plan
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

    // 1. Fetch recent recitation sessions (up to 8)
    const recentSessions = await RecitationSession.find({ student: studentId })
      .sort({ sessionDate: -1 })
      .limit(8)
      .select('score memorizationMistakes tajweedMistakes passed sessionType');

    // 2. Fetch attendance history to calculate attendance rate
    const attendanceRecords = await AttendanceRecord.find({ student: studentId });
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

    const targetStartDate = normalizeToStartOfDay(weekStartDate);

    // 3. Resolve starting surah/ayah from explicit payload, or student's currentProgress
    let startSurah = startSurahNumber;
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
      startAyahNumber ||
      Number(student.currentProgress?.ayah) ||
      1;

    const startSurahMeta = getSurahByNameOrNumber(startSurah);
    const startSurahName = startSurahMeta ? `سورة ${startSurahMeta.name}` : `سورة ${startSurah}`;

    // 4. Consult AI Advisor with real Quran position context
    const studentName = (student.user as any)?.name || 'طالب';
    const aiAdvice = await consultAIForWeeklyPlan({
      studentName,
      currentLevel: student.currentLevel,
      memorizedJuzCount: student.memorizedJuzCount || 0,
      currentSurah: student.currentProgress?.surah || startSurahName,
      currentAyah: startAyah,
      startSurahName,
      recentSessions: recentSessions.map((s) => ({
        score: s.score,
        memorizationMistakes: s.memorizationMistakes,
        tajweedMistakes: s.tajweedMistakes,
        passed: s.passed,
        sessionType: s.sessionType,
      })),
      attendanceRate,
    });

    // 5. Generate verified Quran targets matching AI recommended pace
    const { dailyTargets, weekEndDate } = generateAdaptiveWeeklyTargets({
      weekStartDate: targetStartDate,
      targetPace: aiAdvice.recommendedPace,
      daysToInclude,
      startSurahNumber: startSurah,
      startAyahNumber: startAyah,
      currentLevel: student.currentLevel,
      memorizedJuzCount: student.memorizedJuzCount || 0,
    });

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
      message: 'تم توليد الخطة الذكية وتشخيص مستوى الطالب بنجاح',
      data: {
        ...planData,
        aiAdvice,
        studentInfo: {
          id: student._id.toString(),
          name: studentName,
          currentLevel: student.currentLevel,
          memorizedJuzCount: student.memorizedJuzCount,
          currentProgress: student.currentProgress,
          startSurah,
          startSurahName,
          startAyah,
          attendanceRate,
          recentSessionsCount: recentSessions.length,
        },
        halaqahInfo: {
          id: halaqahObj._id.toString(),
          name: halaqahObj.name,
          level: halaqahObj.level,
        },
      },
    });
  } catch (error: any) {
    console.error('[AI Plan Recommendation Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استشارة وتوليد خطة الذكاء الاصطناعي',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 3. GET /api/plans/student/:studentId/active
 * Get currently active weekly plan for a student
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

    // Try finding an ACTIVE plan first, or the most recent one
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
    console.error('[Get Student Active Plan Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع الخطة الأسبوعية للطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 4. GET /api/plans/student/:studentId/history
 * Get paginated history of weekly plans for a student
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
    console.error('[Get Student Plans History Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع سجل خطط الطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 5. GET /api/plans/halaqah/:halaqahId
 * Get weekly plans of all students in a halaqah for a specific week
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
    console.error('[Get Halaqah Weekly Plans Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع خطط الحلقة الأسبوعية',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 6. PATCH /api/plans/:id/daily-target
 * Sheikh marks a specific daily target as completed, partial, or missed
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
    console.error('[Update Daily Target Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث حالة الورد اليومي',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 7. PATCH /api/plans/:id
 * Update title, status, or notes of a weekly plan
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
    console.error('[Update Weekly Plan Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث بيانات الخطة الأسبوعية',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 8. DELETE /api/plans/:id
 * Delete a weekly plan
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
    console.error('[Delete Weekly Plan Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في حذف الخطة الأسبوعية',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
