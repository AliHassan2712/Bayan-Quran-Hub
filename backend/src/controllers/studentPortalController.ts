import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Student } from '../models/Student.js';
import { Halaqah } from '../models/Halaqah.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { PlanStatus, DailyTargetStatus, DayOfWeek } from '../types/weeklyPlan.js';
import { AttendanceStatus } from '../types/attendance.js';
import { formatStudentQuranLevel } from '../constants/quranData.js';

// Arabic Juz names
const JUZ_NAMES = [
  'الجزء الأول (الم)',
  'الجزء الثاني (سيقول)',
  'الجزء الثالث (تلك الرسل)',
  'الجزء الرابع (لن تنالوا)',
  'الجزء الخامس (والمحصنات)',
  'الجزء السادس (لا يحب الله)',
  'الجزء السابع (وإذا سمعوا)',
  'الجزء الثامن (ولو أننا)',
  'الجزء التاسع (قال الملأ)',
  'الجزء العاشر (واعلموا)',
  'الجزء الحادي عشر (يعتذرون)',
  'الجزء الثاني عشر (وما من دابة)',
  'الجزء الثالث عشر (وما أبرئ)',
  'الجزء الرابع عشر (ربما)',
  'الجزء الخامس عشر (سبحان)',
  'الجزء السادس عشر (قال ألم)',
  'الجزء السابع عشر (اقترب)',
  'الجزء الثامن عشر (قد أفلح)',
  'الجزء التاسع عشر (وقال الذين)',
  'الجزء العشرون (أمن خلق)',
  'الجزء الحادي والعشرون (اتل ما أوحي)',
  'الجزء الثاني والعشرون (ومن يقنت)',
  'الجزء الثالث والعشرون (وما لي)',
  'الجزء الرابع والعشرون (فمن أظلم)',
  'الجزء الخامس والعشرون (إليه يرد)',
  'الجزء السادس والعشرون (حم)',
  'الجزء السابع والعشرون (قال فما خطبكم)',
  'الجزء الثامن والعشرون (قد سمع)',
  'الجزء التاسع والعشرون (تبارك)',
  'الجزء الثلاثون (عم)',
];

/**
 * Maps Day number (0 = Sunday, 1 = Monday...) to DayOfWeek enum
 */
const getDayOfWeekEnum = (dayIndex: number): DayOfWeek => {
  switch (dayIndex) {
    case 0:
      return DayOfWeek.SUNDAY;
    case 1:
      return DayOfWeek.MONDAY;
    case 2:
      return DayOfWeek.TUESDAY;
    case 3:
      return DayOfWeek.WEDNESDAY;
    case 4:
      return DayOfWeek.THURSDAY;
    case 5:
      return DayOfWeek.FRIDAY;
    case 6:
      return DayOfWeek.SATURDAY;
    default:
      return DayOfWeek.SUNDAY;
  }
};

/**
 * 1. GET /api/student-portal/my-journey
 * Kid-friendly academic overview, 30-Juz map, today's target, badges & streak
 */
export const getStudentJourney = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'غير مصرح بالدخول' });
      return;
    }

    const userRole = (req as any).user?.role;

    let student = null;
    const requestedStudentId = req.query.studentId as string;

    const userObjectId = Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : null;

    if (userRole === 'STUDENT') {
      // Students can ONLY view their own journey
      student = await Student.findOne({
        $or: [{ user: userId }, ...(userObjectId ? [{ user: userObjectId }] : [])],
      })
        .populate('user', 'name email phone avatar')
        .populate({
          path: 'currentHalaqah',
          select: 'name level schedule room teacher',
          populate: { path: 'teacher', select: 'name' },
        });
    } else if (userRole === 'PARENT') {
      const parentFilter = [
        { parent: userId },
        ...(userObjectId ? [{ parent: userObjectId }] : []),
      ];

      // Parents can view only their own children
      if (requestedStudentId) {
        if (!Types.ObjectId.isValid(requestedStudentId)) {
          res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
          return;
        }
        student = await Student.findOne({
          _id: new Types.ObjectId(requestedStudentId),
          $or: parentFilter,
        })
          .populate('user', 'name email phone avatar')
          .populate({
            path: 'currentHalaqah',
            select: 'name level schedule room teacher',
            populate: { path: 'teacher', select: 'name' },
          });

        if (!student) {
          res.status(404).json({ success: false, message: 'الطالب غير موجود أو غير مرتبط بحسابك' });
          return;
        }
      } else {
        student = await Student.findOne({ $or: parentFilter })
          .populate('user', 'name email phone avatar')
          .populate({
            path: 'currentHalaqah',
            select: 'name level schedule room teacher',
            populate: { path: 'teacher', select: 'name' },
          });

        if (!student) {
          res.status(404).json({
            success: false,
            message: 'لا يوجد أبناء مرتبطون بحسابك بعد، يرجى مراجعة إدارة المركز',
          });
          return;
        }
      }
    } else if (userRole === 'TEACHER') {
      const myHalaqat = await Halaqah.find({ teacher: userId }).select('_id');
      const myHalaqahIds = myHalaqat.map((h) => h._id);

      if (requestedStudentId) {
        if (!Types.ObjectId.isValid(requestedStudentId)) {
          res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
          return;
        }
        student = await Student.findOne({
          _id: new Types.ObjectId(requestedStudentId),
          currentHalaqah: { $in: myHalaqahIds },
        })
          .populate('user', 'name email phone avatar')
          .populate({
            path: 'currentHalaqah',
            select: 'name level schedule room teacher',
            populate: { path: 'teacher', select: 'name' },
          });

        if (!student) {
          res.status(404).json({ success: false, message: 'الطالب غير موجود ضمن حلقاتك' });
          return;
        }
      } else {
        student = await Student.findOne({
          currentHalaqah: { $in: myHalaqahIds },
        })
          .populate('user', 'name email phone avatar')
          .populate({
            path: 'currentHalaqah',
            select: 'name level schedule room teacher',
            populate: { path: 'teacher', select: 'name' },
          });

        if (!student) {
          res.status(404).json({
            success: false,
            message: 'لا يوجد طلاب مسجلون في حلقاتك حالياً',
          });
          return;
        }
      }
    } else if (userRole === 'ADMIN' || userRole === 'SUPERVISOR') {
      if (requestedStudentId) {
        if (!Types.ObjectId.isValid(requestedStudentId)) {
          res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
          return;
        }
        student = await Student.findById(new Types.ObjectId(requestedStudentId))
          .populate('user', 'name email phone avatar')
          .populate({
            path: 'currentHalaqah',
            select: 'name level schedule room teacher',
            populate: { path: 'teacher', select: 'name' },
          });

        if (!student) {
          res.status(404).json({ success: false, message: 'لم يتم العثور على سجل هذا الطالب' });
          return;
        }
      } else {
        student = await Student.findOne()
          .populate('user', 'name email phone avatar')
          .populate({
            path: 'currentHalaqah',
            select: 'name level schedule room teacher',
            populate: { path: 'teacher', select: 'name' },
          });

        if (!student) {
          res.status(404).json({
            success: false,
            message: 'لا يوجد أي طلاب مسجلين في المركز',
          });
          return;
        }
      }
    } else {
      res.status(403).json({ success: false, message: 'غير مصرح بالوصول إلى رحلة الطالب' });
      return;
    }

    if (!student) {
      res.status(404).json({
        success: false,
        message: 'لم يتم العثور على أي ملف طالب مسجل في المركز القرآني',
      });
      return;
    }

    // Fetch list of students for switcher (scoped per role)
    let availableStudents: Array<{ id: string; name: string; halaqahName: string }> = [];
    if (userRole === 'PARENT') {
      const myChildren = await Student.find({
        $or: [{ parent: userId }, ...(userObjectId ? [{ parent: userObjectId }] : [])],
      })
        .populate('user', 'name')
        .populate('currentHalaqah', 'name');

      availableStudents = myChildren.map((c: any) => ({
        id: c._id.toString(),
        name: c.user?.name || 'طالب',
        halaqahName: c.currentHalaqah?.name || 'حلقة البيان',
      }));
    } else if (userRole === 'TEACHER') {
      const myHalaqat = await Halaqah.find({ teacher: userId }).select('_id');
      const myHalaqahIds = myHalaqat.map((h) => h._id);
      const halaqahStudents = await Student.find({ currentHalaqah: { $in: myHalaqahIds } })
        .limit(50)
        .populate('user', 'name')
        .populate('currentHalaqah', 'name');

      availableStudents = halaqahStudents.map((c: any) => ({
        id: c._id.toString(),
        name: c.user?.name || 'طالب',
        halaqahName: c.currentHalaqah?.name || 'حلقة البيان',
      }));
    } else if (userRole === 'ADMIN' || userRole === 'SUPERVISOR') {
      const allActive = await Student.find().limit(20).populate('user', 'name').populate('currentHalaqah', 'name');
      availableStudents = allActive.map((c: any) => ({
        id: c._id.toString(),
        name: c.user?.name || 'طالب',
        halaqahName: c.currentHalaqah?.name || 'حلقة البيان',
      }));
    }

    const studentId = student._id.toString();

    // 1. Fetch recent recitation sessions
    const [recitations, totalRecitations] = await Promise.all([
      RecitationSession.find({ student: studentId })
        .sort({ sessionDate: -1 })
        .limit(5)
        .select('score passed memorizationMistakes tajweedMistakes sessionDate fromSurah toSurah fromAyah toAyah notes teacher')
        .populate('teacher', 'name'),
      RecitationSession.countDocuments({ student: studentId }),
    ]);

    const recentAvgScore =
      recitations.length > 0
        ? Math.round(recitations.reduce((acc, r) => acc + r.score, 0) / recitations.length)
        : 0;

    // 2. Fetch attendance streak and rate
    const recentAttendance = await AttendanceRecord.find({ student: studentId })
      .sort({ date: -1 })
      .limit(30);

    let streak = 0;
    for (const rec of recentAttendance) {
      if (rec.status === AttendanceStatus.PRESENT || rec.status === AttendanceStatus.LATE) {
        streak++;
      } else if (rec.status === AttendanceStatus.EXCUSED) {
        // Excused does not break streak
        continue;
      } else {
        break;
      }
    }

    const presentCount = recentAttendance.filter(
      (a) => a.status === AttendanceStatus.PRESENT || a.status === AttendanceStatus.LATE
    ).length;
    const attendanceRate =
      recentAttendance.length > 0
        ? Math.round((presentCount / recentAttendance.length) * 100)
        : 100;

    // 3. 30-Juz Map calculation (Aware of reverse vs forward memorization path)
    // Most students begin backwards from Juz 30 (Juz Amma) then Juz 29 (Tabarak)
    const isReversePath =
      student.currentLevel === 'TALQEEN_BEGINNER' ||
      student.currentLevel === 'JUZ_AMMA_TABARAK' ||
      (student.currentProgress?.juz && student.currentProgress.juz >= 20);

    let memorizedCount = Math.min(30, Math.max(0, student.memorizedJuzCount || 0));

    // Safety sanitize: if student is beginner (TALQEEN_BEGINNER), memorized cannot be 30!
    if (student.currentLevel === 'TALQEEN_BEGINNER' && memorizedCount > 1) {
      memorizedCount = 1;
    } else if (student.currentLevel === 'JUZ_AMMA_TABARAK' && memorizedCount > 2) {
      memorizedCount = 2;
    }

    const juzMap = Array.from({ length: 30 }, (_, index) => {
      const juzNum = index + 1;
      let status: 'COMPLETED' | 'IN_PROGRESS' | 'LOCKED' = 'LOCKED';

      if (isReversePath) {
        // Reverse path: Juz 30 is 1st part, Juz 29 is 2nd part, etc.
        const reverseCompletedBoundary = 31 - memorizedCount;
        const reverseInProgressJuz = Math.max(1, 30 - memorizedCount);

        if (memorizedCount > 0 && juzNum >= reverseCompletedBoundary) {
          status = 'COMPLETED';
        } else if (juzNum === reverseInProgressJuz) {
          status = 'IN_PROGRESS';
        }
      } else {
        // Forward path: Juz 1..memorizedCount completed
        if (juzNum <= memorizedCount) {
          status = 'COMPLETED';
        } else if (juzNum === memorizedCount + 1) {
          status = 'IN_PROGRESS';
        }
      }

      const isGolden = juzNum === 8 || juzNum === 15 || juzNum === 23 || juzNum === 30;
      let checkpointTitle: string | null = null;
      if (isReversePath) {
        if (juzNum === 30) checkpointTitle = 'محطة الانطلاق (جزء عم المبارك)';
        if (juzNum === 29) checkpointTitle = 'محطة جزء تبارك';
        if (juzNum === 26) checkpointTitle = 'محطة 5 أجزاء';
        if (juzNum === 15) checkpointTitle = 'نصف القرآن الكريم';
        if (juzNum === 1) checkpointTitle = 'تاج الختمة المباركة';
      } else {
        if (juzNum === 8) checkpointTitle = 'ربع القرآن الكريم';
        if (juzNum === 15) checkpointTitle = 'نصف القرآن الكريم';
        if (juzNum === 23) checkpointTitle = 'ثلاثة أرباع القرآن';
        if (juzNum === 30) checkpointTitle = 'تاج الختمة المباركة';
      }

      return {
        juzNumber: juzNum,
        name: JUZ_NAMES[index] || `الجزء ${juzNum}`,
        status,
        isGolden,
        checkpointTitle,
      };
    });

    // 4. Active Weekly Plan and Today's Target
    const activePlan = await WeeklyPlan.findOne({
      student: studentId,
      status: PlanStatus.ACTIVE,
    }).populate('teacher', 'name');

    const todayEnum = getDayOfWeekEnum(new Date().getDay());
    let todayTarget: any = null;

    if (activePlan && activePlan.dailyTargets && activePlan.dailyTargets.length > 0) {
      // Look for today's specific target
      todayTarget = activePlan.dailyTargets.find((t) => t.dayOfWeek === todayEnum);

      // If today has no direct session scheduled, show the first upcoming pending target
      if (!todayTarget) {
        todayTarget =
          activePlan.dailyTargets.find((t) => t.status === DailyTargetStatus.PENDING) ||
          activePlan.dailyTargets[0];
      }
    }

    // 5. Dynamic Badges Calculation
    const badges: Array<{
      id: string;
      title: string;
      description: string;
      icon: string;
      unlocked: boolean;
      earnedAt?: string;
    }> = [
      {
        id: 'first_step',
        title: 'فاتحة الخير',
        description: 'أتممت أول جلسة تسميع موثقة بنجاح في الحلقة',
        icon: '🌱',
        unlocked: totalRecitations > 0,
      },
      {
        id: 'streak_master',
        title: 'نجم الالتزام',
        description: 'حافظت على سلسلة حضور متواصلة دون انقطاع',
        icon: '🔥',
        unlocked: streak >= 3,
      },
      {
        id: 'tajweed_knight',
        title: 'فارس التجويد',
        description: 'حققت تلاوة متقنة خالية من أخطاء التجويد',
        icon: '⭐',
        unlocked: recitations.some((r) => r.tajweedMistakes === 0 && r.score >= 95),
      },
      {
        id: 'excellence_ambassador',
        title: 'سفير الإتقان',
        description: 'معدل درجاتك الأخير تجاوز 90%',
        icon: '👑',
        unlocked: recentAvgScore >= 90 && totalRecitations >= 2,
      },
      {
        id: 'juz_amma',
        title: 'حافظ جزء عم',
        description: 'أتممت إتقان الجزء الثلاثين كاملاً',
        icon: '📖',
        unlocked: memorizedCount >= 1,
      },
      {
        id: 'half_quran',
        title: 'نور النصف',
        description: 'أتممت حفظ 15 جزءاً من كتاب الله',
        icon: '✨',
        unlocked: memorizedCount >= 15,
      },
      {
        id: 'khatmah',
        title: 'تاج الوقار والختمة',
        description: 'أتممت حفظ المصحف الشريف كاملاً (30 جزءاً)',
        icon: '🏆',
        unlocked: memorizedCount >= 30,
      },
    ];

    res.json({
      success: true,
      data: {
        student: {
          id: student._id,
          _id: student._id,
          name: (student.user as any)?.name || 'طالب البيان',
          email: (student.user as any)?.email,
          currentLevel: student.currentLevel,
          currentLevelDisplay: formatStudentQuranLevel(student.currentLevel),
          memorizedJuzCount: memorizedCount,
          currentProgress: student.currentProgress,
          currentHalaqah: student.currentHalaqah,
        },
        journey: {
          totalAjza: 30,
          memorizedAjza: memorizedCount,
          completionPercentage: Math.round((memorizedCount / 30) * 100),
          pathDirection: isReversePath ? 'REVERSE' : 'FORWARD',
          juzMap,
        },
        todayTarget: todayTarget
          ? {
              dayOfWeek: todayTarget.dayOfWeek,
              date: todayTarget.date,
              newMemorization: todayTarget.newMemorization || null,
              minorReview: todayTarget.minorReview || null,
              majorReview: todayTarget.majorReview || null,
              status: todayTarget.status,
              score: todayTarget.score ?? null,
              verifiedAt: todayTarget.verifiedAt ?? null,
              notes: todayTarget.notes,
              planTitle: activePlan?.title || 'خطة الأسبوع',
              planId: activePlan?._id,
              completionRate: activePlan?.overallCompletionRate || 0,
            }
          : null,
        stats: {
          streakDays: streak,
          attendanceRate,
          totalRecitations,
          recentAvgScore,
          lastSession: recitations[0]
            ? {
                score: recitations[0].score,
                passed: recitations[0].passed,
                sessionDate: recitations[0].sessionDate,
                surah: recitations[0].toSurah || recitations[0].fromSurah,
                fromSurah: recitations[0].fromSurah,
                toSurah: recitations[0].toSurah,
                fromAyah: recitations[0].fromAyah,
                toAyah: recitations[0].toAyah,
                notes: recitations[0].notes,
                teacher: recitations[0].teacher,
              }
            : null,
        },
        badges,
        availableStudents,
      },
    });
  } catch (error: any) {
    console.error('[Get Student Journey Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع رحلة الطالب القرآنية',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2. POST /api/student-portal/self-check-target
 * Student marks their self-preparation (تحضير منزلي) for a daily target
 */
export const toggleSelfPreparation = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    const userRole = (req as any).user?.role;
    const { planId, dayOfWeek, prepared, studentId } = req.body;

    if (!planId || !dayOfWeek) {
      res.status(400).json({ success: false, message: 'معرف الخطة واليوم مطلوبان' });
      return;
    }

    if (!Types.ObjectId.isValid(planId)) {
      res.status(400).json({ success: false, message: 'معرف الخطة غير صالح' });
      return;
    }

    let student = null;

    if (userRole === 'STUDENT') {
      const userObjectId = Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : null;
      student = await Student.findOne({
        $or: [{ user: userId }, ...(userObjectId ? [{ user: userObjectId }] : [])],
      });
    } else if (userRole === 'PARENT') {
      const parentFilter = [
        { parent: userId },
        ...(Types.ObjectId.isValid(userId) ? [{ parent: new Types.ObjectId(userId) }] : []),
      ];
      if (studentId) {
        if (!Types.ObjectId.isValid(studentId)) {
          res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
          return;
        }
        student = await Student.findOne({ _id: new Types.ObjectId(studentId), $or: parentFilter });
      } else {
        student = await Student.findOne({ $or: parentFilter });
      }
    } else if (userRole === 'TEACHER') {
      if (!studentId || !Types.ObjectId.isValid(studentId)) {
        res.status(400).json({ success: false, message: 'معرف الطالب مطلوب وغير صالح' });
        return;
      }
      const myHalaqat = await Halaqah.find({ teacher: userId }).select('_id');
      const myHalaqahIds = myHalaqat.map((h) => h._id);
      student = await Student.findOne({
        _id: new Types.ObjectId(studentId),
        currentHalaqah: { $in: myHalaqahIds },
      });
    } else if (userRole === 'ADMIN' || userRole === 'SUPERVISOR') {
      if (!studentId || !Types.ObjectId.isValid(studentId)) {
        res.status(400).json({ success: false, message: 'معرف الطالب مطلوب وغير صالح' });
        return;
      }
      student = await Student.findById(new Types.ObjectId(studentId));
    } else {
      res.status(403).json({ success: false, message: 'غير مصرح بهذا الإجراء' });
      return;
    }

    if (!student) {
      res.status(404).json({ success: false, message: 'سجل الطالب غير موجود أو غير مرتبط بصلاحياتك' });
      return;
    }

    const plan = await WeeklyPlan.findOne({ _id: new Types.ObjectId(planId), student: student._id });
    if (!plan) {
      res.status(404).json({ success: false, message: 'الخطة غير موجودة أو غير مرتبطة بهذا الحساب' });
      return;
    }

    const targetIndex = plan.dailyTargets.findIndex((t) => t.dayOfWeek === dayOfWeek);
    if (targetIndex === -1) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على ورد هذا اليوم في الخطة' });
      return;
    }

    const notePrefix = '[تم التحضير المنزلي من الطالب بنجاح]';
    let currentNotes = plan.dailyTargets[targetIndex].notes || '';

    if (prepared) {
      if (!currentNotes.includes(notePrefix)) {
        plan.dailyTargets[targetIndex].notes = `${notePrefix} ${currentNotes}`.trim();
      }
    } else {
      plan.dailyTargets[targetIndex].notes = currentNotes.replace(notePrefix, '').trim();
    }

    await plan.save();

    res.json({
      success: true,
      message: prepared ? 'بارك الله في همتك! تم توثيق التحضير المنزلي' : 'تم إلغاء علامة التحضير',
      data: plan.dailyTargets[targetIndex],
    });
  } catch (error: any) {
    console.error('[Toggle Self Preparation Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في توثيق التحضير المنزلي',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
