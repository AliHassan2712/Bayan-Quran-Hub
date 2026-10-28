import { Request, Response } from 'express';
import mongoosePackage from 'mongoose';
const { Types } = mongoosePackage;
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Student } from '../models/Student.js';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { PerformanceAlert } from '../models/PerformanceAlert.js';
import { PlanStatus } from '../types/weeklyPlan.js';
import { AttendanceStatus } from '../types/attendance.js';
import { AlertStatus, AlertType } from '../types/alert.js';
import { UserRole } from '../types/auth.js';
import { StudentQuranLevel, StudentGender } from '../types/student.js';
import { dispatchNotification } from './notificationController.js';
import { NotificationType } from '../types/notification.js';
import { envConfig } from '../config/env.js';

/**
 * 1. GET /api/parent/children
 * Retrieve all children belonging to the authenticated parent with 360° academic summary
 */
export const getParentChildren = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    if (!parentUserId) {
      res.status(401).json({ success: false, message: 'غير مصرح بالدخول' });
      return;
    }

    const userRole = (req as any).user?.role;

    const parentObjectId = Types.ObjectId.isValid(parentUserId)
      ? new Types.ObjectId(parentUserId)
      : null;

    // 1. Auto-sync any student user linked to this parent
    const linkedChildUsers = await User.find({
      role: UserRole.STUDENT,
      $or: [
        { parent: parentUserId },
        ...(parentObjectId ? [{ parent: parentObjectId }] : []),
      ],
    });

    const defaultHalaqah =
      (await Halaqah.findOne({ status: 'ACTIVE' })) || (await Halaqah.findOne());

    for (const childUser of linkedChildUsers) {
      let stDoc = await Student.findOne({ user: childUser._id });
      if (!stDoc) {
        await Student.create({
          user: childUser._id,
          parent: parentObjectId || (parentUserId as any),
          currentHalaqah: defaultHalaqah?._id || undefined,
          gender: StudentGender.MALE,
          currentLevel: StudentQuranLevel.TALQEEN_BEGINNER,
        });
      } else if (stDoc && !stDoc.parent) {
        stDoc.parent = (parentObjectId || parentUserId) as any;
        await stDoc.save();
      }
    }

    // 2. Query all students belonging to this parent
    const childUserIds = linkedChildUsers.map((u) => u._id);
    const parentQuery: any[] = [
      { parent: parentUserId },
      ...(parentObjectId ? [{ parent: parentObjectId }] : []),
    ];
    if (childUserIds.length > 0) {
      parentQuery.push({ user: { $in: childUserIds } });
    }

    const students = await Student.find({ $or: parentQuery })
      .populate('user', 'name email phone role')
      .populate({
        path: 'currentHalaqah',
        select: 'name level schedule room teacher',
        populate: { path: 'teacher', select: 'name phone email' },
      });

    if (students.length === 0) {
      res.status(200).json({
        success: true,
        data: [],
        message: 'لا يوجد أبناء مرتبطون بحسابك بعد، يرجى مراجعة إدارة المركز',
      });
      return;
    }

    const enrichedChildren = await Promise.all(
      students.map(async (st) => {
        const studentId = st._id.toString();

        // 1. Recitation summary
        const [recitations, totalRecitationsCount] = await Promise.all([
          RecitationSession.find({ student: studentId })
            .sort({ sessionDate: -1 })
            .limit(5)
            .select('score passed memorizationMistakes tajweedMistakes sessionDate fromSurah toSurah fromAyah toAyah'),
          RecitationSession.countDocuments({ student: studentId }),
        ]);

        const formattedRecitations = recitations.map((r) => ({
          _id: r._id.toString(),
          id: r._id.toString(),
          score: r.score,
          passed: r.passed,
          sessionDate: r.sessionDate,
          surah: r.toSurah || r.fromSurah,
          fromSurah: r.fromSurah,
          toSurah: r.toSurah,
          fromAyah: r.fromAyah,
          toAyah: r.toAyah,
          memorizationMistakes: r.memorizationMistakes,
          tajweedMistakes: r.tajweedMistakes,
        }));

        const avgScore =
          recitations.length > 0
            ? Math.round(recitations.reduce((acc, r) => acc + r.score, 0) / recitations.length)
            : 0;

        // 2. Attendance summary
        const [attendanceRecords, totalAttendanceCount] = await Promise.all([
          AttendanceRecord.find({ student: studentId }).sort({ date: -1 }).limit(10),
          AttendanceRecord.countDocuments({ student: studentId }),
        ]);

        let presentOrLate = 0;
        let absentCount = 0;
        attendanceRecords.forEach((a) => {
          if (a.status === AttendanceStatus.PRESENT || a.status === AttendanceStatus.LATE) {
            presentOrLate++;
          } else if (a.status === AttendanceStatus.ABSENT) {
            absentCount++;
          }
        });

        const attendanceRate =
          attendanceRecords.length > 0
            ? Math.round((presentOrLate / attendanceRecords.length) * 100)
            : 100;

        // 3. Active Weekly Plan
        const activePlan = await WeeklyPlan.findOne({
          student: studentId,
          status: PlanStatus.ACTIVE,
        }).select('title targetPace dailyTargets overallCompletionRate weekStartDate weekEndDate aiRecommendation');

        // 4. Open Early Warning Alerts
        const openAlertsCount = await PerformanceAlert.countDocuments({
          student: studentId,
          status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
        });

        return {
          id: studentId,
          _id: studentId,
          user: st.user,
          gender: st.gender,
          birthDate: st.birthDate,
          currentLevel: st.currentLevel,
          memorizedJuzCount: st.memorizedJuzCount,
          currentProgress: st.currentProgress,
          currentHalaqah: st.currentHalaqah,
          recitationMetrics: {
            totalSessions: totalRecitationsCount,
            recentAverageScore: avgScore,
            recentSessions: formattedRecitations,
            lastSession: formattedRecitations[0] || null,
          },
          attendanceMetrics: {
            totalDays: totalAttendanceCount,
            attendanceRate,
            recentAbsencesCount: absentCount,
            recentRecords: attendanceRecords,
          },
          activeWeeklyPlan: activePlan || null,
          openAlertsCount,
        };
      })
    );

    res.json({
      success: true,
      data: enrichedChildren,
    });
  } catch (error: any) {
    console.error('[Get Parent Children Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع بيانات الأبناء التابعين',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2. POST /api/parent/children/:studentId/switch-token
 * One-Click Child Switch: Generate an authentication token for the child so the parent can launch the child's portal directly
 */
export const generateChildSwitchToken = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    const studentId = req.params.studentId as string;

    if (!Types.ObjectId.isValid(studentId)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    const userRole = (req as any).user?.role;
    const parentChildUserIds = (await User.find({ parent: parentUserId }).select('_id')).map(u => u._id);
    let student = await Student.findOne({
      _id: studentId,
      $or: [
        { parent: parentUserId },
        { user: { $in: parentChildUserIds } },
      ],
    }).populate('user');
    if (!student && (userRole === 'ADMIN' || userRole === 'SUPERVISOR')) {
      student = await Student.findById(studentId).populate('user');
    }
    if (!student || !student.user) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على سجل هذا الابن تابعاً لحسابك' });
      return;
    }

    const childUser: any = student.user;

    // Ensure child account never triggers mandatory password change modal
    if (childUser.mustChangePassword) {
      await User.findByIdAndUpdate(childUser._id, { mustChangePassword: false });
      childUser.mustChangePassword = false;
    }

    const switchToken = jwt.sign(
      {
        id: childUser._id.toString(),
        userId: childUser._id.toString(),
        email: childUser.email,
        role: childUser.role,
        name: childUser.name,
        impersonatedByParent: parentUserId,
        tokenVersion: childUser.tokenVersion || 0,
      },
      envConfig.jwtSecret,
      { expiresIn: '8h', algorithm: 'HS256' }
    );

    // Preserve the parent's own session in a short-lived return cookie so they
    // can exit the child's session without re-entering credentials. Bounded to
    // 30 minutes to limit how long the parent session stays re-enterable here.
    const parentTokenMatch = req.headers.cookie?.match(/(?:^|;\s*)bayan_token=([^;]+)/);
    if (parentTokenMatch) {
      res.cookie('bayan_return_token', decodeURIComponent(parentTokenMatch[1]), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 60 * 1000,
        path: '/',
      });
    }

    // Set HttpOnly cookie so child session activates immediately in the browser
    res.cookie('bayan_token', switchToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000, // 8 hours
      path: '/',
    });

    res.json({
      success: true,
      message: `تم توليد جلسة الدخول المباشر للطالب ${childUser.name} بنجاح`,
      data: {
        token: switchToken,
        childName: childUser.name,
        childId: childUser._id.toString(),
        studentId: student._id.toString(),
      },
    });
  } catch (error: any) {
    console.error('[Generate Child Switch Token Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في توليد جلسة الدخول لحساب الابن',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 3. PATCH /api/parent/children/:studentId/quick-pin
 * Quick PIN/Password reset by parent without OTP or email requirements
 */
export const updateChildQuickPin = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    const studentId = req.params.studentId as string;
    const { newPin } = req.body;

    if (!Types.ObjectId.isValid(studentId)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    if (!newPin || typeof newPin !== 'string' || !/^\d{4}$/.test(newPin.trim())) {
      res.status(400).json({
        success: false,
        message: 'رمز الدخول (PIN) يجب أن يتكون من 4 أرقام عددية فقط (مثال: 1234)',
      });
      return;
    }

    const cleanPin = newPin.trim();

    const userRole = (req as any).user?.role;
    const parentChildUserIds = (await User.find({ parent: parentUserId }).select('_id')).map(u => u._id);
    let student = await Student.findOne({
      _id: studentId,
      $or: [
        { parent: parentUserId },
        { user: { $in: parentChildUserIds } },
      ],
    });
    if (!student && (userRole === 'ADMIN' || userRole === 'SUPERVISOR')) {
      student = await Student.findById(studentId);
    }
    if (!student) {
      res.status(404).json({ success: false, message: 'الطالب غير موجود أو غير مرتبط بهذا الحساب' });
      return;
    }

    // Check if another student already has this exact 4-digit PIN
    const existingWithPin = await User.findOne({
      _id: { $ne: student.user },
      studentPin: cleanPin,
    });
    if (existingWithPin) {
      res.status(400).json({
        success: false,
        message: 'هذا الرمز (PIN) مستخدم بالفعل لطالب آخر، يرجى اختيار رمز آخر مكون من 4 أرقام لضمان الدخول الفريد',
      });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(cleanPin, salt);

    await User.findByIdAndUpdate(student.user, {
      passwordHash,
      studentPin: cleanPin,
      mustChangePassword: false,
      $inc: { tokenVersion: 1 },
    });

    res.json({
      success: true,
      message: 'تم تحديث رمز الدخول السريع (PIN) للابن بنجاح',
      data: {
        studentPin: cleanPin,
      },
    });
  } catch (error: any) {
    console.error('[Update Child Quick Pin Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث رمز الدخول للابن',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 4. POST /api/parent/children/:studentId/excuse-absence
 * Submit an absence excuse from parent directly into attendance record
 */
export const submitAbsenceExcuse = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    const studentId = req.params.studentId as string;
    const { date, reason } = req.body;

    if (!Types.ObjectId.isValid(studentId)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    if (!date || !reason || reason.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'تاريخ الغياب وسبب العذر مطلوبان',
      });
      return;
    }

    const targetDate = new Date(date);
    if (isNaN(targetDate.getTime())) {
      res.status(400).json({ success: false, message: 'تاريخ الغياب غير صالح' });
      return;
    }

    const now = new Date();
    const minDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const maxDate = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    if (targetDate < minDate || targetDate > maxDate) {
      res.status(400).json({
        success: false,
        message: 'تاريخ الغياب يجب أن يكون خلال الـ 30 يوماً الماضية أو الـ 14 يوماً القادمة',
      });
      return;
    }

    const userRole = (req as any).user?.role;
    const parentChildUserIds = (await User.find({ parent: parentUserId }).select('_id')).map(u => u._id);
    let student = await Student.findOne({
      _id: studentId,
      $or: [
        { parent: parentUserId },
        ...(Types.ObjectId.isValid(parentUserId) ? [{ parent: new Types.ObjectId(parentUserId) }] : []),
        { user: { $in: parentChildUserIds } },
      ],
    });
    if (!student && (userRole === 'ADMIN' || userRole === 'SUPERVISOR')) {
      student = await Student.findById(studentId);
    }
    if (!student) {
      res.status(404).json({ success: false, message: 'الطالب غير موجود أو غير مرتبط بحسابك' });
      return;
    }

    targetDate.setUTCHours(0, 0, 0, 0);

    // Find attendance record for this student on this date
    let record = await AttendanceRecord.findOne({
      student: studentId,
      date: targetDate,
    });

    if (record) {
      record.status = AttendanceStatus.EXCUSED;
      record.notes = `عذر مقدم من ولي الأمر: ${reason.trim()}`;
      await record.save();
    } else {
      record = await AttendanceRecord.create({
        student: studentId,
        halaqah: student.currentHalaqah,
        date: targetDate,
        status: AttendanceStatus.EXCUSED,
        notes: `عذر مسبق من ولي الأمر: ${reason.trim()}`,
        recordedBy: parentUserId,
      });
    }

    // Reactive Integration: Update any open ATTENDANCE_DROP alert with the parent's excuse note
    await PerformanceAlert.updateMany(
      {
        student: studentId,
        type: AlertType.ATTENDANCE_DROP,
        status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] },
      },
      {
        $set: {
          resolutionNotes: `عذر مسبق مقدم من ولي الأمر: ${reason.trim()}`,
        },
      }
    );

    // Notify teacher and admin of the submitted excuse
    const studentUser = await User.findById(student.user);
    const studentName = studentUser?.name || 'طالب';
    dispatchNotification({
      targetRole: UserRole.TEACHER,
      title: 'عذر غياب جديد من ولي أمر',
      message: `قدّم ولي أمر الطالب (${studentName}) عذر غياب لتاريخ ${date}: "${reason.trim()}"`,
      type: NotificationType.ATTENDANCE,
      link: '/dashboard/attendance',
      metadata: { studentId, date },
    }).catch((e) => console.error('[Excuse Notification Dispatch Error]:', e));

    res.json({
      success: true,
      message: 'تم توثيق عذر الغياب للابن بنجاح وإشعار المحفّظ',
      data: record,
    });
  } catch (error: any) {
    console.error('[Submit Absence Excuse Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تقديم عذر الغياب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
