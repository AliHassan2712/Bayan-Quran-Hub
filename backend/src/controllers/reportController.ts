import { Request, Response } from 'express';
import mongoose, { Types } from 'mongoose';
import { Student } from '../models/Student.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { PerformanceAlert } from '../models/PerformanceAlert.js';
import { Halaqah } from '../models/Halaqah.js';
import { AttendanceStatus } from '../types/attendance.js';
import { AlertStatus } from '../types/alert.js';
import { PlanStatus } from '../types/weeklyPlan.js';
import {
  generateInstitutionalAnalyticsAIInsights,
  generateStudentAIReport,
  StudentReportContext,
} from '../services/aiReportService.js';
import { AIServiceUnavailableError } from '../services/geminiClient.js';

// ذاكرة تخزين مؤقتة لتقارير الذكاء الاصطناعي لتقليل تكرار الاستدعاءات لنفس الطالب والشهر
interface CachedReport {
  data: any;
  expiresAt: number;
}
const reportCache = new Map<string, CachedReport>();

function getCachedReport(key: string): any | null {
  const cached = reportCache.get(key);
  if (!cached) return null;
  if (Date.now() > cached.expiresAt) {
    reportCache.delete(key);
    return null;
  }
  return cached.data;
}

function setCachedReport(key: string, data: any, ttlMs: number = 10 * 60 * 1000): void {
  if (reportCache.size > 200) {
    const firstKey = reportCache.keys().next().value;
    if (firstKey) reportCache.delete(firstKey);
  }
  reportCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

/**
 * 1. POST /api/reports/student-monthly
 * توليد تقرير أداء شهري شامل لطالب محدد باستخدام الذكاء الاصطناعي (Gemini AI)
 */
export const generateStudentMonthlyReport = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { studentId, month } = req.body;

    if (!studentId || !mongoose.isValidObjectId(studentId)) {
      res.status(400).json({
        success: false,
        message: 'معرّف الطالب غير صالح أو مطلوب لتوليد التقرير',
      });
      return;
    }

    const student = await Student.findById(studentId)
      .populate('user', 'name email phone') // أمان: استبعاد رمز الدخول السريع studentPin
      .populate({
        path: 'currentHalaqah',
        select: 'name level teacher',
        populate: { path: 'teacher', select: 'name phone' },
      });

    if (!student) {
      res.status(404).json({
        success: false,
        message: 'الطالب غير موجود في النظام',
      });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    // التحقق من الصلاحيات ومنع الوصول غير المصرح به لبيانات طلاب آخرين (IDOR)
    if (currentUserRole === 'STUDENT') {
      const studentUserId = (student.user as any)?._id?.toString() || (student.user as any)?.toString();
      if (studentUserId !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بتوليد تقرير لطالب آخر' });
        return;
      }
    } else if (currentUserRole === 'PARENT') {
      const isParent = student.parent && student.parent.toString() === currentUserId;
      if (!isParent) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بتوليد تقرير لطالب غير مسجل تحت حسابك' });
        return;
      }
    } else if (currentUserRole === 'TEACHER') {
      const halaqah: any = student.currentHalaqah;
      const teacherId = halaqah?.teacher?._id?.toString() || halaqah?.teacher?.toString() || '';
      if (teacherId !== currentUserId) {
        res.status(403).json({
          success: false,
          message: 'غير مصرح لك بتوليد تقرير لطالب خارج حلقاتك',
        });
        return;
      }
    }

    // التحقق من وجود تقرير مولد بالذكاء الاصطناعي في الذاكرة المؤقتة
    const cacheKey = `${studentId}:${month || 'CURRENT'}`;
    const cachedResponse = getCachedReport(cacheKey);
    if (cachedResponse?.report?.generatedByAI) {
      res.json({
        success: true,
        message: 'تم استرجاع التقرير التحليلي من الذاكرة المؤقتة',
        data: cachedResponse,
      });
      return;
    }

    const studentUser: any = student.user;
    const halaqah: any = student.currentHalaqah;
    const teacher: any = halaqah?.teacher;

    // جلب أحدث جلسات التسميع للطالب لحساب مؤشرات الإتقان
    const recitations = await RecitationSession.find({ student: studentId })
      .sort({ sessionDate: -1 })
      .limit(20);

    const totalSessions = recitations.length;
    const passedSessions = recitations.filter((r) => r.passed).length;
    const passRate = totalSessions > 0 ? Math.round((passedSessions / totalSessions) * 100) : 0;
    const averageScore =
      totalSessions > 0
        ? Math.round(recitations.reduce((acc, r) => acc + (r.score || 0), 0) / totalSessions)
        : 0;

    const totalMemorizationMistakes = recitations.reduce(
      (acc, r) => acc + (r.memorizationMistakes || 0),
      0
    );
    const totalTajweedMistakes = recitations.reduce(
      (acc, r) => acc + (r.tajweedMistakes || 0),
      0
    );

    const surahsCovered = Array.from(
      new Set(
        recitations
          .flatMap((r) => [r.fromSurah, r.toSurah])
          .filter(Boolean)
      )
    );

    const recentScores = recitations.slice(0, 6).map((r) => r.score);

    // جلب سجلات الحضور والانضباط
    const attendanceRecords = await AttendanceRecord.find({ student: studentId })
      .sort({ date: -1 })
      .limit(30);

    const totalDays = attendanceRecords.length;
    let presentDays = 0;
    let lateDays = 0;
    let absentDays = 0;
    let excusedDays = 0;

    attendanceRecords.forEach((a) => {
      if (a.status === AttendanceStatus.PRESENT) presentDays++;
      else if (a.status === AttendanceStatus.LATE) lateDays++;
      else if (a.status === AttendanceStatus.ABSENT) absentDays++;
      else if (a.status === AttendanceStatus.EXCUSED) excusedDays++;
    });

    const presentOrLate = presentDays + lateDays;
    const attendanceRate = totalDays > 0 ? Math.round((presentOrLate / totalDays) * 100) : 0;

    // جلب الخطة الأسبوعية النشطة
    const activePlan = await WeeklyPlan.findOne({
      student: studentId,
      status: PlanStatus.ACTIVE,
    }).select('title targetPace overallCompletionRate');

    // حساب التنبيهات المفتوحة للطالب
    const alertsCount = await PerformanceAlert.countDocuments({
      student: studentId,
      status: { $in: [AlertStatus.OPEN, AlertStatus.IN_PROGRESS] },
    });

    const context: StudentReportContext = {
      studentId: student._id.toString(),
      studentName: studentUser?.name || 'طالب القرآن',
      currentLevel: student.currentLevel,
      memorizedJuzCount: student.memorizedJuzCount || 0,
      halaqahName: halaqah?.name || 'الحلقة القرآنية',
      teacherName: teacher?.name || 'محفّظ الحلقة',
      monthName: month || 'الشهر الحالي',
      currentProgress: student.currentProgress,
      recitationSummary: {
        totalSessions,
        passedSessions,
        passRate,
        averageScore,
        totalMemorizationMistakes,
        totalTajweedMistakes,
        surahsCovered,
        recentScores,
      },
      attendanceSummary: {
        totalDays,
        presentDays,
        lateDays,
        absentDays,
        excusedDays,
        attendanceRate,
      },
      weeklyPlanSummary: activePlan
        ? {
            activePace: activePlan.targetPace,
            overallCompletionRate: activePlan.overallCompletionRate,
            targetTitle: activePlan.title,
          }
        : undefined,
      alertsCount,
    };

    // توليد التقرير التربوي عبر Gemini AI حصراً
    const report = await generateStudentAIReport(context);
    const responseData = { context, report };

    // حفظ التقرير في الذاكرة المؤقتة لمدة 10 دقائق
    setCachedReport(cacheKey, responseData);

    res.json({
      success: true,
      message: 'تم توليد التقرير التحليلي بالذكاء الاصطناعي بنجاح',
      data: responseData,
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
    console.error('[خطأ توليد التقرير الشهري للطالب]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في توليد تقرير الأداء للطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2. GET /api/reports/analytics-overview
 * التحليلات المؤسسية الشاملة المدعومة بتحليل وقراءة الذكاء الاصطناعي (Gemini AI)
 */
export const getAnalyticsOverview = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    let recitationFilter: any = {};
    let studentFilter: any = {};
    let attendanceFilter: any = {};
    let alertFilter: any = {};
    let scopeLabel = 'كافة حلقات المركز';

    if (currentUserRole === 'TEACHER') {
      const myHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id name');
      const myHalaqahIds = myHalaqat.map((h) => h._id);
      recitationFilter = { teacher: currentUserId };
      studentFilter = { currentHalaqah: { $in: myHalaqahIds } };
      attendanceFilter = { halaqah: { $in: myHalaqahIds } };
      alertFilter = { halaqah: { $in: myHalaqahIds } };
      scopeLabel = myHalaqat.map((h) => h.name).join('، ') || 'حلقة المعلم';
    }

    // 1. تطور درجات التسميع خلال آخر 6 أسابيع
    const now = new Date();
    const sixWeeksAgo = new Date();
    sixWeeksAgo.setDate(now.getDate() - 42);

    const recentRecitations = await RecitationSession.find({
      ...recitationFilter,
      sessionDate: { $gte: sixWeeksAgo },
    }).sort({ sessionDate: 1 });

    // تقسيم الجلسات إلى 6 فترات أسبوعية متتالية
    const weeklyBuckets: Array<{
      weekLabel: string;
      totalSessions: number;
      averageScore: number;
      passRate: number;
      memorizationMistakes: number;
      tajweedMistakes: number;
    }> = [];

    for (let i = 5; i >= 0; i--) {
      const start = new Date();
      start.setDate(now.getDate() - (i + 1) * 7);
      const end = new Date();
      end.setDate(now.getDate() - i * 7);

      const bucketItems = recentRecitations.filter(
        (r) => r.sessionDate >= start && r.sessionDate < end
      );

      const count = bucketItems.length;
      const passedCount = bucketItems.filter((r) => r.passed).length;
      const avg =
        count > 0 ? Math.round(bucketItems.reduce((acc, r) => acc + (r.score || 0), 0) / count) : 0;
      const passRate = count > 0 ? Math.round((passedCount / count) * 100) : 0;
      const memMistakes = bucketItems.reduce((acc, r) => acc + (r.memorizationMistakes || 0), 0);
      const tajMistakes = bucketItems.reduce((acc, r) => acc + (r.tajweedMistakes || 0), 0);

      weeklyBuckets.push({
        weekLabel: `الأسبوع ${6 - i}`,
        totalSessions: count,
        averageScore: avg,
        passRate,
        memorizationMistakes: memMistakes,
        tajweedMistakes: tajMistakes,
      });
    }

    // 2. توزيع الطلاب حسب المستويات القرآنية
    const levelCounts = await Student.aggregate([
      ...(Object.keys(studentFilter).length > 0 ? [{ $match: studentFilter }] : []),
      { $group: { _id: '$currentLevel', count: { $sum: 1 } } },
    ]);

    const totalStudents = await Student.countDocuments(studentFilter);
    const levelDistribution = levelCounts.map((lc) => ({
      level: lc._id || 'غير محدد',
      count: lc.count,
      percentage: totalStudents > 0 ? Math.round((lc.count / totalStudents) * 100) : 0,
    }));

    // 3. توزيع سجلات الحضور والانضباط
    const attendanceStats = await AttendanceRecord.aggregate([
      ...(Object.keys(attendanceFilter).length > 0 ? [{ $match: attendanceFilter }] : []),
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const attendanceBreakdown = {
      present: 0,
      late: 0,
      absent: 0,
      excused: 0,
      total: 0,
    };

    attendanceStats.forEach((st) => {
      attendanceBreakdown.total += st.count;
      if (st._id === AttendanceStatus.PRESENT) attendanceBreakdown.present = st.count;
      else if (st._id === AttendanceStatus.LATE) attendanceBreakdown.late = st.count;
      else if (st._id === AttendanceStatus.ABSENT) attendanceBreakdown.absent = st.count;
      else if (st._id === AttendanceStatus.EXCUSED) attendanceBreakdown.excused = st.count;
    });

    const overallAttendanceRate =
      attendanceBreakdown.total > 0
        ? Math.round(
            ((attendanceBreakdown.present + attendanceBreakdown.late) /
              attendanceBreakdown.total) *
              100
          )
        : 100;

    // 4. نسب أخطاء الحفظ مقابل التجويد
    const allRecitationsCount = await RecitationSession.countDocuments(recitationFilter);
    const mistakeSums = await RecitationSession.aggregate([
      ...(Object.keys(recitationFilter).length > 0 ? [{ $match: recitationFilter }] : []),
      {
        $group: {
          _id: null,
          totalMem: { $sum: '$memorizationMistakes' },
          totalTaj: { $sum: '$tajweedMistakes' },
          avgScore: { $sum: '$score' },
        },
      },
    ]);

    const totalMem = mistakeSums[0]?.totalMem || 0;
    const totalTaj = mistakeSums[0]?.totalTaj || 0;
    const mistakeTotal = totalMem + totalTaj || 1;

    const mistakeRatio = {
      memorizationPercentage: Math.round((totalMem / mistakeTotal) * 100),
      tajweedPercentage: Math.round((totalTaj / mistakeTotal) * 100),
      totalMistakes: totalMem + totalTaj,
    };

    // 5. إحصائيات تنبيهات الإنذار المبكر المفتوحة والمعالجة
    const [openAlerts, resolvedAlerts] = await Promise.all([
      PerformanceAlert.countDocuments({
        ...alertFilter,
        status: { $in: [AlertStatus.OPEN, AlertStatus.IN_PROGRESS] },
      }),
      PerformanceAlert.countDocuments({
        ...alertFilter,
        status: AlertStatus.RESOLVED,
      }),
    ]);

    const attendanceSummary = {
      ...attendanceBreakdown,
      overallRate: overallAttendanceRate,
    };
    const alertsSummary = {
      open: openAlerts,
      resolved: resolvedAlerts,
    };

    // 6. إسناد تحليل البيانات وتقديم التوصيات الاستراتيجية إلى محرك الذكاء الاصطناعي (Gemini AI)
    const aiInsights = await generateInstitutionalAnalyticsAIInsights({
      scopeLabel,
      totalRecitationsCount: allRecitationsCount,
      weeklyProgress: weeklyBuckets,
      levelDistribution,
      attendance: attendanceSummary,
      mistakeRatio,
      alerts: alertsSummary,
    });

    res.json({
      success: true,
      data: {
        weeklyProgress: weeklyBuckets,
        levelDistribution,
        attendance: attendanceSummary,
        mistakeRatio,
        alerts: alertsSummary,
        totalRecitationsCount: allRecitationsCount,
        aiInsights,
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
    console.error('[خطأ جلب التحليلات الإحصائية العامة]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب التحليلات الإحصائية العامة',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 3. GET /api/reports/students-list
 * جلب قائمة الطلاب النشطين لاختيارهم في شاشة التقارير حسب صلاحية المستخدم
 */
export const getStudentsForReports = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    const filter: any = {};

    if (currentUserRole === 'STUDENT') {
      filter.user = currentUserId;
    } else if (currentUserRole === 'PARENT') {
      filter.parent = currentUserId;
    } else if (currentUserRole === 'TEACHER') {
      const teacherHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const halaqahIds = teacherHalaqat.map((h) => h._id);
      filter.currentHalaqah = { $in: halaqahIds };
    }

    const students = await Student.find(filter)
      .populate('user', 'name email phone') // أمان: استبعاد رمز studentPin
      .populate('currentHalaqah', 'name')
      .sort({ createdAt: -1 });

    const list = students.map((s) => ({
      id: s._id.toString(),
      name: (s.user as any)?.name || 'طالب',
      email: (s.user as any)?.email,
      phone: (s.user as any)?.phone,
      currentLevel: s.currentLevel,
      memorizedJuzCount: s.memorizedJuzCount || 0,
      halaqahName: (s.currentHalaqah as any)?.name || 'غير محدد',
    }));

    res.json({
      success: true,
      data: list,
    });
  } catch (error: any) {
    console.error('[خطأ جلب قائمة الطلاب للتقارير]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب قائمة الطلاب للتقارير',
    });
  }
};

/**
 * 4. GET /api/reports/leaderboard
 * حساب وترتيب لوحة الشرف وأوائل الطلاب (فرسان القرآن وحافظات القرآن)
 * باستخدام تجميع MongoDB Aggregation لتجنب مشكلة استعلامات N+1.
 */
export const getLeaderboard = async (req: Request, res: Response): Promise<void> => {
  try {
    // تنقية معاملات التصفية والحد الأقصى للنتائج
    const gender = req.query.gender === 'FEMALE' ? 'FEMALE' : 'MALE';
    const period = req.query.period === 'ALL_TIME' ? 'ALL_TIME' : 'MONTHLY';
    const halaqahId = req.query.halaqahId as string;
    const limit = Math.min(50, Math.max(1, Math.floor(Number(req.query.limit)) || 10));

    const studentFilter: any = {
      enrollmentStatus: 'ACTIVE',
      gender,
    };

    if (halaqahId && halaqahId !== 'ALL' && Types.ObjectId.isValid(halaqahId)) {
      studentFilter.currentHalaqah = new Types.ObjectId(halaqahId);
    }

    const students = await Student.find(studentFilter)
      .populate('user', 'name')
      .populate({
        path: 'currentHalaqah',
        select: 'name level teacher',
        populate: { path: 'teacher', select: 'name' },
      })
      .lean();

    const now = new Date();
    const periodStartDate =
      period === 'MONTHLY'
        ? new Date(now.getFullYear(), now.getMonth(), 1)
        : new Date(2000, 0, 1);

    const studentIds = students.map((s) => s._id);

    // تجميع إحصائيات التسميع والحضور باستعلام واحد لكل منهما
    const [recStats, attStats] = await Promise.all([
      RecitationSession.aggregate([
        {
          $match: {
            student: { $in: studentIds },
            sessionDate: { $gte: periodStartDate },
          },
        },
        {
          $group: {
            _id: '$student',
            totalRecitations: { $sum: 1 },
            passedRecitations: {
              $sum: { $cond: [{ $eq: ['$passed', true] }, 1, 0] },
            },
            totalScore: { $sum: '$score' },
          },
        },
      ]),
      AttendanceRecord.aggregate([
        {
          $match: {
            student: { $in: studentIds },
            date: { $gte: periodStartDate },
          },
        },
        {
          $group: {
            _id: '$student',
            totalAttendance: { $sum: 1 },
            presentCount: {
              $sum: {
                $cond: [
                  { $in: ['$status', [AttendanceStatus.PRESENT, AttendanceStatus.LATE]] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    // بناء خرائط البحث السريع O(N)
    const recMap = new Map<string, { total: number; passed: number; avgScore: number }>();
    for (const r of recStats) {
      const sId = r._id.toString();
      const avg = r.totalRecitations > 0 ? Math.round(r.totalScore / r.totalRecitations) : 0;
      recMap.set(sId, { total: r.totalRecitations, passed: r.passedRecitations, avgScore: avg });
    }

    const attMap = new Map<string, { total: number; present: number; rate: number }>();
    for (const a of attStats) {
      const sId = a._id.toString();
      const rate = a.totalAttendance > 0 ? Math.round((a.presentCount / a.totalAttendance) * 100) : 100;
      attMap.set(sId, { total: a.totalAttendance, present: a.presentCount, rate });
    }

    // حساب الدرجة المركبة لكل طالب (40% تسميع + 35% أجزاء محفوظة + 25% حضور)
    const scoredStudents = students.map((st) => {
      const sId = st._id.toString();
      const rData = recMap.get(sId);
      const aData = attMap.get(sId);

      const totalRecitations = rData?.total || 0;
      const passedRecitations = rData?.passed || 0;

      // تحقيق العدالة: الطالب بدون تسميع خلال الشهر يحصل على 0 في متوسط الشهر
      const avgScore =
        totalRecitations > 0
          ? rData!.avgScore
          : period === 'MONTHLY'
          ? 0
          : 85;

      const totalAttendance = aData?.total || 0;
      const attendanceRate = totalAttendance > 0 ? aData!.rate : 100;

      const memRate = Math.min(100, Math.round(((st.memorizedJuzCount || 0) / 30) * 100));
      const compositeScore = Math.round(
        avgScore * 0.4 + memRate * 0.35 + attendanceRate * 0.25
      );

      let badgeTitle = 'فارس مجتهد';
      if (compositeScore >= 95) badgeTitle = 'فارس الإتقان والختمة';
      else if (compositeScore >= 90) badgeTitle = 'نجم الترتيل والمواظبة';
      else if (compositeScore >= 80) badgeTitle = 'همة قرآنية متميزة';
      else badgeTitle = 'برعم واعد';

      if (gender === 'FEMALE') {
        badgeTitle = badgeTitle.replace('فارس', 'حافظة').replace('نجم', 'نجمة');
      }

      const halaqahObj: any = st.currentHalaqah;
      const teacherObj: any = halaqahObj?.teacher;

      return {
        studentId: sId,
        studentName: (st.user as any)?.name || 'طالب',
        gender: st.gender,
        currentLevel: st.currentLevel,
        memorizedJuzCount: st.memorizedJuzCount || 0,
        currentProgress: st.currentProgress,
        halaqahId: halaqahObj?._id?.toString() || halaqahObj?.id,
        halaqahName: halaqahObj?.name || 'غير محدد',
        teacherName: teacherObj?.name || 'محفّظ الحلقة',
        averageScore: avgScore,
        totalRecitations,
        passedRecitations,
        attendanceRate,
        compositeScore,
        badgeTitle,
      };
    });

    // الترتيب تنازلياً حسب الدرجة المركبة ثم متوسط التسميع
    scoredStudents.sort((a, b) => {
      if (b.compositeScore !== a.compositeScore) {
        return b.compositeScore - a.compositeScore;
      }
      return b.averageScore - a.averageScore;
    });

    const rankedStudents = scoredStudents.slice(0, limit).map((s, idx) => ({
      ...s,
      rank: idx + 1,
    }));

    const topThree = rankedStudents.slice(0, 3);
    const podium = {
      first: topThree[0] || null,
      second: topThree[1] || null,
      third: topThree[2] || null,
    };

    res.json({
      success: true,
      data: {
        gender,
        period,
        totalEligible: scoredStudents.length,
        podium,
        leaderboard: rankedStudents,
      },
    });
  } catch (error: any) {
    console.error('[خطأ حساب لوحة الشرف]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في حساب وتوليد لوحة الشرف وأوائل الطلاب',
    });
  }
};
