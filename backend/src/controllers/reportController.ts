import { Request, Response } from 'express';
import mongoose, { Types } from 'mongoose';
import { Student } from '../models/Student.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { PerformanceAlert } from '../models/PerformanceAlert.js';
import { Halaqah } from '../models/Halaqah.js';
import { User } from '../models/User.js';
import { AttendanceStatus } from '../types/attendance.js';
import { AlertStatus } from '../types/alert.js';
import { PlanStatus } from '../types/weeklyPlan.js';
import {
  generateStudentAIReport,
  StudentReportContext,
} from '../services/aiReportService.js';

/**
 * 1. POST /api/reports/student-monthly
 * Generates an in-depth AI performance report for a specific student
 */
export const generateStudentMonthlyReport = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { studentId, month } = req.body;

    if (!studentId) {
      res.status(400).json({
        success: false,
        message: 'معرّف الطالب مطلوب لتوليد التقرير',
      });
      return;
    }

    const student = await Student.findById(studentId)
      .populate('user', 'name email phone studentPin')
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

    if (currentUserRole === 'STUDENT' && (student.user as any)?._id?.toString() !== currentUserId) {
      res.status(403).json({ success: false, message: 'غير مصرح لك بتوليد تقرير لطالب آخر' });
      return;
    }

    if (currentUserRole === 'PARENT') {
      const isParent = student.parent && student.parent.toString() === currentUserId;
      if (!isParent) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بتوليد تقرير لطالب غير مسجل تحت حسابك' });
        return;
      }
    }

    const studentUser: any = student.user;
    const halaqah: any = student.currentHalaqah;
    const teacher: any = halaqah?.teacher;

    // Fetch recitation sessions (past 30-60 days)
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

    // Fetch attendance records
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

    // Active Weekly Plan
    const activePlan = await WeeklyPlan.findOne({
      student: studentId,
      status: PlanStatus.ACTIVE,
    }).select('title targetPace overallCompletionRate');

    // Open Alerts count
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

    // Synthesize report via Gemini or internal engine
    const report = await generateStudentAIReport(context);

    res.json({
      success: true,
      message: 'تم توليد التقرير التحليلي بنجاح',
      data: {
        context,
        report,
      },
    });
  } catch (error: any) {
    console.error('[Generate Student Monthly Report Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في توليد تقرير الأداء للطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2. GET /api/reports/analytics-overview
 * System-wide institutional analytics for managers, supervisors, and teachers
 */
export const getAnalyticsOverview = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    let recitationFilter: any = {};
    let studentFilter: any = {};
    let attendanceFilter: any = {};
    let alertFilter: any = {};

    if (currentUserRole === 'TEACHER') {
      const myHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const myHalaqahIds = myHalaqat.map((h) => h._id);
      recitationFilter = { teacher: currentUserId };
      studentFilter = { currentHalaqah: { $in: myHalaqahIds } };
      attendanceFilter = { halaqah: { $in: myHalaqahIds } };
      alertFilter = { halaqah: { $in: myHalaqahIds } };
    }

    // 1. Recitation progression across last 6 weeks
    const now = new Date();
    const sixWeeksAgo = new Date();
    sixWeeksAgo.setDate(now.getDate() - 42);

    const recentRecitations = await RecitationSession.find({
      ...recitationFilter,
      sessionDate: { $gte: sixWeeksAgo },
    }).sort({ sessionDate: 1 });

    // Bucket into 6 weekly intervals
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

    // 2. Quran Levels distribution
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

    // 3. Attendance distribution across all records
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

    // 4. Mistake ratios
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

    // 5. Open vs Resolved alerts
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

    res.json({
      success: true,
      data: {
        weeklyProgress: weeklyBuckets,
        levelDistribution,
        attendance: {
          ...attendanceBreakdown,
          overallRate: overallAttendanceRate,
        },
        mistakeRatio,
        alerts: {
          open: openAlerts,
          resolved: resolvedAlerts,
        },
        totalRecitationsCount: allRecitationsCount,
      },
    });
  } catch (error: any) {
    console.error('[Get Analytics Overview Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب التحليلات الإحصائية العامة',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 3. GET /api/reports/students-list
 * Helper endpoint returning list of active students for dropdown selection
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
      .populate('user', 'name email phone')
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
    console.error('[Get Students For Reports Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب قائمة الطلاب للتقارير',
    });
  }
};

/**
 * 4. GET /api/reports/leaderboard
 * Top-Rated Students Honor Roll (فرسان القرآن وحافظات القرآن)
 * Filters: gender (MALE | FEMALE), period (MONTHLY | ALL_TIME)
 */
export const getLeaderboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const gender = (req.query.gender as string) || 'MALE';
    const period = (req.query.period as string) || 'MONTHLY';
    const halaqahId = req.query.halaqahId as string;
    const limit = Number(req.query.limit) || 10;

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
      });

    const now = new Date();
    const periodStartDate =
      period === 'MONTHLY'
        ? new Date(now.getFullYear(), now.getMonth(), 1)
        : new Date(2000, 0, 1);

    const scoredStudents = await Promise.all(
      students.map(async (st) => {
        // Fetch recitations
        const recitations = await RecitationSession.find({
          student: st._id,
          sessionDate: { $gte: periodStartDate },
        }).sort({ sessionDate: -1 });

        const totalRecitations = recitations.length;
        const passedRecitations = recitations.filter((r) => r.passed).length;
        const avgScore =
          totalRecitations > 0
            ? Math.round(
                recitations.reduce((sum, r) => sum + (r.score || 0), 0) / totalRecitations
              )
            : 85; // baseline for newly active

        // Fetch attendance
        const attendance = await AttendanceRecord.find({
          student: st._id,
          date: { $gte: periodStartDate },
        });

        const totalAttendance = attendance.length;
        const presentCount = attendance.filter(
          (a) => a.status === AttendanceStatus.PRESENT || a.status === AttendanceStatus.LATE
        ).length;
        const attendanceRate =
          totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 100;

        // Composite Score Calculation:
        // 40% Recitation Score + 35% Memorization Progress + 25% Attendance
        const memRate = Math.min(100, Math.round(((st.memorizedJuzCount || 1) / 30) * 100));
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
          studentId: st._id.toString(),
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
      })
    );

    // Sort by composite score descending, then by average score descending
    scoredStudents.sort((a, b) => {
      if (b.compositeScore !== a.compositeScore) {
        return b.compositeScore - a.compositeScore;
      }
      return b.averageScore - a.averageScore;
    });

    // Assign 1-indexed ranks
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
    console.error('[Get Leaderboard Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في حساب وتوليد لوحة الشرف وأوائل الطلاب',
    });
  }
};

