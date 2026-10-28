import { Request, Response } from 'express';
import mongoose, { Types } from 'mongoose';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import {
  AttendanceStatus,
  BulkAttendancePayload,
  UpdateAttendancePayload,
} from '../types/attendance.js';
import { earlyWarningEngine } from '../services/earlyWarningEngine.js';

/**
 * Helper to normalize a date string or Date object to the start of day in UTC (00:00:00.000Z)
 */
export const normalizeToStartOfDay = (dateInput?: string | Date): Date => {
  if (!dateInput) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
  }
  if (typeof dateInput === 'string') {
    const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return new Date(Date.UTC(parseInt(match[1], 10), parseInt(match[2], 10) - 1, parseInt(match[3], 10), 0, 0, 0, 0));
    }
  }
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
};

/**
 * POST /api/attendance/bulk
 * Record or update bulk attendance for an entire halaqah on a specific date
 */
export const recordBulkAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString() || (req as any).user?.userId;
    const currentUserRole = (req as any).user?.role;

    const payload: BulkAttendancePayload = req.body;

    if (!payload.halaqahId || !payload.records || !Array.isArray(payload.records)) {
      res.status(400).json({
        success: false,
        message: 'بيانات الحضور غير مكتملة (معرّف الحلقة وسجل الطلاب مطلوبان)',
      });
      return;
    }

    if (!Types.ObjectId.isValid(payload.halaqahId)) {
      res.status(400).json({
        success: false,
        message: 'معرّف الحلقة القرآنية غير صالح',
      });
      return;
    }

    const halaqah = await Halaqah.findById(payload.halaqahId);
    if (!halaqah) {
      res.status(404).json({
        success: false,
        message: 'لم يتم العثور على الحلقة القرآنية المحددة',
      });
      return;
    }

    // Role verification: If user is a teacher, verify they teach this halaqah
    if (currentUserRole === 'TEACHER') {
      const isTeacherOfHalaqah =
        halaqah.teacher && halaqah.teacher.toString() === currentUserId;
      if (!isTeacherOfHalaqah) {
        res.status(403).json({
          success: false,
          message: 'ليس لديك صلاحية رصد الحضور لحلقة لا تتبع إشرافك المباشر',
        });
        return;
      }
    }

    const targetDate = normalizeToStartOfDay(payload.date);
    const maxAllowedDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const minAllowedDate = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    if (targetDate.getTime() > maxAllowedDate.getTime()) {
      res.status(400).json({
        success: false,
        message: 'لا يمكن توثيق كشف حضور بتاريخ مستقبلي',
      });
      return;
    }
    if (targetDate.getTime() < minAllowedDate.getTime()) {
      res.status(400).json({
        success: false,
        message: 'لا يمكن توثيق كشف حضور بتاريخ قديم يتجاوز 60 يوماً',
      });
      return;
    }

    // Membership & Input Pre-Validation to ensure atomic bulk operations
    const enrolledStudents = await Student.find({
      currentHalaqah: payload.halaqahId,
      enrollmentStatus: 'ACTIVE',
    }).select('_id');
    const enrolledStudentIds = new Set(enrolledStudents.map((s) => s._id.toString()));

    for (const entry of payload.records) {
      if (!entry.studentId || !Types.ObjectId.isValid(entry.studentId)) {
        res.status(400).json({ success: false, message: 'معرّف أحد الطلاب في كشف الحضور غير صالح' });
        return;
      }
      if (entry.status && !Object.values(AttendanceStatus).includes(entry.status)) {
        res.status(400).json({ success: false, message: 'حالة الحضور المحددة لأحد الطلاب غير صالحة' });
        return;
      }
      if (!enrolledStudentIds.has(entry.studentId.toString())) {
        res.status(400).json({
          success: false,
          message: 'طالب أو أكثر في كشف الحضور غير مسجل رسمياً في هذه الحلقة القرآنية',
        });
        return;
      }
    }

    // Upsert each student's attendance record
    const bulkOperations = payload.records.map((entry) => ({
      updateOne: {
        filter: {
          student: new Types.ObjectId(entry.studentId),
          halaqah: new Types.ObjectId(payload.halaqahId),
          date: targetDate,
        },
        update: {
          $set: {
            status: entry.status || AttendanceStatus.PRESENT,
            notes: (entry.notes || '').trim(),
            recordedBy: new Types.ObjectId(currentUserId),
          },
        },
        upsert: true,
      },
    }));

    if (bulkOperations.length > 0) {
      await AttendanceRecord.bulkWrite(bulkOperations);

      // Reactive Integration: Trigger Early Warning Engine scan in background for absent students
      const absentStudentIds = payload.records
        .filter((entry) => entry.status === AttendanceStatus.ABSENT)
        .map((entry) => entry.studentId);

      if (absentStudentIds.length > 0) {
        Promise.allSettled(
          absentStudentIds.map((sid) => earlyWarningEngine.scanStudent(sid))
        ).catch((err) => {
          console.error('[Attendance Early Warning Scan Error]:', err);
        });
      }
    }

    // Fetch the updated records populated with student info
    const updatedRecords = await AttendanceRecord.find({
      halaqah: payload.halaqahId,
      date: targetDate,
    })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email phone' },
      })
      .populate('recordedBy', 'name');

    res.status(200).json({
      success: true,
      message: `تم اعتماد وتوثيق كشف حضور الحلقة بنجاح (${payload.records.length} طالباً)`,
      data: updatedRecords,
    });
  } catch (error: any) {
    console.error('[Record Bulk Attendance Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في حفظ وتوثيق كشف الحضور والغياب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * GET /api/attendance/halaqah/:halaqahId
 * Fetch attendance sheet for a halaqah on a specific date (merged with all enrolled students)
 */
export const getHalaqahAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const halaqahId = req.params.halaqahId as string;
    const { date } = req.query;

    if (!Types.ObjectId.isValid(halaqahId)) {
      res.status(400).json({ success: false, message: 'معرّف الحلقة غير صالح' });
      return;
    }

    const halaqah = await Halaqah.findById(halaqahId).populate('teacher', 'name email');
    if (!halaqah) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على الحلقة' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === 'TEACHER') {
      const isMyHalaqah =
        halaqah.teacher &&
        ((halaqah.teacher as any)._id?.toString() || (halaqah.teacher as any).toString()) === currentUserId;
      if (!isMyHalaqah) {
        res.status(403).json({
          success: false,
          message: 'ليس لديك صلاحية استعراض كشف حضور لحلقة معلم آخر',
        });
        return;
      }
    }

    const targetDate = normalizeToStartOfDay(date as string);

    // 1. Fetch all active enrolled students in this halaqah
    const enrolledStudents = await Student.find({
      currentHalaqah: halaqahId,
      enrollmentStatus: 'ACTIVE',
    })
      .populate('user', 'name email phone')
      .sort({ 'user.name': 1 });

    // 2. Fetch recorded attendance for this date
    const existingRecords = await AttendanceRecord.find({
      halaqah: halaqahId,
      date: targetDate,
    }).populate('recordedBy', 'name');

    const recordsMap = new Map<string, any>();
    existingRecords.forEach((rec) => {
      recordsMap.set(rec.student.toString(), rec);
    });

    // 3. Merge roster: every student gets their attendance status or defaults to unrecorded
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let recordedCount = 0;

    const roster = enrolledStudents.map((s) => {
      const studentId = s._id.toString();
      const rec = recordsMap.get(studentId);

      if (rec) {
        recordedCount++;
        if (rec.status === AttendanceStatus.PRESENT) presentCount++;
        else if (rec.status === AttendanceStatus.ABSENT) absentCount++;
        else if (rec.status === AttendanceStatus.LATE) lateCount++;
        else if (rec.status === AttendanceStatus.EXCUSED) excusedCount++;

        return {
          student: {
            id: studentId,
            name: (s.user as any)?.name || 'طالب',
            email: (s.user as any)?.email,
            currentLevel: s.currentLevel,
            memorizedJuzCount: s.memorizedJuzCount,
            currentProgress: s.currentProgress,
          },
          recordId: rec._id.toString(),
          status: rec.status,
          notes: rec.notes || '',
          recordedBy: rec.recordedBy ? (rec.recordedBy as any).name : null,
          recordedAt: rec.updatedAt,
          isRecorded: true,
        };
      }

      // Default when not yet recorded
      return {
        student: {
          id: studentId,
          name: (s.user as any)?.name || 'طالب',
          email: (s.user as any)?.email,
          currentLevel: s.currentLevel,
          memorizedJuzCount: s.memorizedJuzCount,
          currentProgress: s.currentProgress,
        },
        recordId: null,
        status: AttendanceStatus.PRESENT, // Sheikh default
        notes: '',
        recordedBy: null,
        recordedAt: null,
        isRecorded: false,
      };
    });

    const totalStudents = enrolledStudents.length;
    const attendanceRate =
      recordedCount > 0
        ? Math.round(((presentCount + lateCount) / recordedCount) * 100)
        : 100;

    res.json({
      success: true,
      data: {
        halaqah: {
          id: halaqah._id.toString(),
          name: halaqah.name,
          level: halaqah.level,
          teacher: halaqah.teacher
            ? {
                id: (halaqah.teacher as any)._id?.toString() || (halaqah.teacher as any).id,
                name: (halaqah.teacher as any).name,
              }
            : null,
        },
        date: targetDate,
        summary: {
          totalStudents,
          recordedCount,
          unrecordedCount: totalStudents - recordedCount,
          presentCount,
          absentCount,
          lateCount,
          excusedCount,
          attendanceRate,
          isFullyRecorded: totalStudents > 0 && recordedCount === totalStudents,
        },
        roster,
      },
    });
  } catch (error: any) {
    console.error('[Get Halaqah Attendance Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع كشف حضور الحلقة',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * GET /api/attendance/student/:studentId
 * Detailed attendance history and stats for a single student
 */
export const getStudentAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.params.studentId as string;
    const { startDate, endDate, limit = 50, page = 1 } = req.query;

    if (!Types.ObjectId.isValid(studentId)) {
      res.status(400).json({ success: false, message: 'معرّف الطالب غير صالح' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    const studentDoc = await Student.findById(studentId);
    if (!studentDoc) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على سجل الطالب' });
      return;
    }

    // Role-based IDOR checks
    if (currentUserRole === 'STUDENT' && studentDoc.user.toString() !== currentUserId) {
      res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على سجلات حضور طالب آخر' });
      return;
    }

    if (currentUserRole === 'PARENT') {
      const isParentOfStudent = studentDoc.parent && studentDoc.parent.toString() === currentUserId;
      if (!isParentOfStudent) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على سجلات حضور طالب غير مرتبط بحسابك' });
        return;
      }
    }

    if (currentUserRole === 'TEACHER') {
      const teacherHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const teacherHalaqahIds = teacherHalaqat.map((h) => h._id.toString());
      const isStudentInTeacherHalaqah =
        studentDoc.currentHalaqah && teacherHalaqahIds.includes(studentDoc.currentHalaqah.toString());
      if (!isStudentInTeacherHalaqah) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على سجلات حضور طالب خارج حلقتك' });
        return;
      }
    }

    const query: any = { student: studentId };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = normalizeToStartOfDay(startDate as string);
      }
      if (endDate) {
        const end = normalizeToStartOfDay(endDate as string);
        end.setUTCHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [allRecords, totalCount] = await Promise.all([
      AttendanceRecord.find({ student: studentId }),
      AttendanceRecord.countDocuments(query),
    ]);

    // Paginated history
    const paginatedRecords = await AttendanceRecord.find(query)
      .populate('halaqah', 'name level')
      .populate('recordedBy', 'name')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limitNum);

    // Calculate overall statistics across student history
    let presentDays = 0;
    let absentDays = 0;
    let lateDays = 0;
    let excusedDays = 0;

    allRecords.forEach((r) => {
      if (r.status === AttendanceStatus.PRESENT) presentDays++;
      else if (r.status === AttendanceStatus.ABSENT) absentDays++;
      else if (r.status === AttendanceStatus.LATE) lateDays++;
      else if (r.status === AttendanceStatus.EXCUSED) excusedDays++;
    });

    const totalDays = allRecords.length;
    const attendanceRate =
      totalDays > 0
        ? Math.round(((presentDays + lateDays) / totalDays) * 100)
        : 100;

    res.json({
      success: true,
      data: {
        stats: {
          totalDays,
          presentDays,
          absentDays,
          lateDays,
          excusedDays,
          attendanceRate,
        },
        records: paginatedRecords.map((r) => ({
          id: r._id.toString(),
          date: r.date,
          status: r.status,
          notes: r.notes || '',
          halaqah: r.halaqah
            ? {
                id: (r.halaqah as any)._id?.toString() || (r.halaqah as any).id,
                name: (r.halaqah as any).name,
              }
            : null,
          recordedBy: r.recordedBy ? (r.recordedBy as any).name : null,
          createdAt: r.createdAt,
        })),
        pagination: {
          totalItems: totalCount,
          currentPage: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(totalCount / limitNum) || 1,
          hasNextPage: pageNum < (Math.ceil(totalCount / limitNum) || 1),
          hasPrevPage: pageNum > 1,
        },
      },
    });
  } catch (error: any) {
    console.error('[Get Student Attendance Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع سجل حضور الطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * PATCH /api/attendance/:id
 * Update status or notes of a specific attendance record (e.g. excuse justification)
 */
export const updateAttendanceRecord = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const payload: UpdateAttendancePayload = req.body;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'معرّف سجل الحضور غير صالح' });
      return;
    }

    const record = await AttendanceRecord.findById(id).populate('halaqah', 'teacher');
    if (!record) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على سجل الحضور' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    // Enforce Teacher Isolation: Teachers can ONLY modify attendance of their own halaqat
    if (currentUserRole === 'TEACHER') {
      const halaqahObj = record.halaqah as any;
      const halaqahTeacherId =
        halaqahObj?.teacher?._id?.toString() ||
        halaqahObj?.teacher?.toString() ||
        record.recordedBy?.toString();
      if (halaqahTeacherId !== currentUserId) {
        res.status(403).json({
          success: false,
          message: 'ليس لديك صلاحية تعديل سجل حضور لحلقة لا تتبع إشرافك المباشر',
        });
        return;
      }
    }

    if (payload.status && Object.values(AttendanceStatus).includes(payload.status)) {
      record.status = payload.status;
    }
    if (payload.notes !== undefined) {
      record.notes = payload.notes.trim();
    }

    await record.save();

    // Reactive Integration: Trigger Early Warning scan if updated to ABSENT
    if (record.status === AttendanceStatus.ABSENT && record.student) {
      earlyWarningEngine.scanStudent(record.student.toString()).catch((err) => {
        console.error('[Update Attendance Early Warning Scan Error]:', err);
      });
    }

    res.json({
      success: true,
      message: 'تم تحديث حالة الحضور بنجاح',
      data: record,
    });
  } catch (error: any) {
    console.error('[Update Attendance Record Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث سجل الحضور',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * GET /api/attendance/stats/overview
 * Overview stats across the whole center for a specific date
 */
export const getAttendanceOverviewStats = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { date } = req.query;
    const targetDate = normalizeToStartOfDay(date as string);

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    let halaqahFilter: any = { status: 'ACTIVE' };
    let studentFilter: any = { enrollmentStatus: 'ACTIVE' };
    let recordFilter: any = { date: targetDate };

    if (currentUserRole === 'TEACHER') {
      const myHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const myHalaqahIds = myHalaqat.map((h) => h._id);
      halaqahFilter = { _id: { $in: myHalaqahIds }, status: 'ACTIVE' };
      studentFilter = { currentHalaqah: { $in: myHalaqahIds }, enrollmentStatus: 'ACTIVE' };
      recordFilter = { halaqah: { $in: myHalaqahIds }, date: targetDate };
    }

    const [records, totalHalaqat, activeStudentsCount] = await Promise.all([
      AttendanceRecord.find(recordFilter),
      Halaqah.countDocuments(halaqahFilter),
      Student.countDocuments(studentFilter),
    ]);

    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;

    const recordedHalaqatSet = new Set<string>();

    records.forEach((r) => {
      recordedHalaqatSet.add(r.halaqah.toString());
      if (r.status === AttendanceStatus.PRESENT) present++;
      else if (r.status === AttendanceStatus.ABSENT) absent++;
      else if (r.status === AttendanceStatus.LATE) late++;
      else if (r.status === AttendanceStatus.EXCUSED) excused++;
    });

    const totalRecorded = records.length;
    const centerAttendanceRate =
      totalRecorded > 0 ? Math.round(((present + late) / totalRecorded) * 100) : 100;

    res.json({
      success: true,
      data: {
        date: targetDate,
        totalActiveStudents: activeStudentsCount,
        totalHalaqat,
        recordedHalaqatCount: recordedHalaqatSet.size,
        missingHalaqatCount: Math.max(0, totalHalaqat - recordedHalaqatSet.size),
        totalRecordedStudents: totalRecorded,
        present,
        absent,
        late,
        excused,
        centerAttendanceRate,
      },
    });
  } catch (error: any) {
    console.error('[Attendance Overview Stats Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب إحصائيات الحضور والغياب العامة',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
