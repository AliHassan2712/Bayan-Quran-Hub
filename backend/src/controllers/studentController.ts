import { Request, Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { Types } from 'mongoose';
import bcrypt from 'bcryptjs';
import { Student } from '../models/Student.js';
import { Halaqah } from '../models/Halaqah.js';
import { User } from '../models/User.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { PerformanceAlert } from '../models/PerformanceAlert.js';
import {
  StudentQuranLevel,
  EnrollmentStatus,
  StudentGender,
} from '../types/student.js';
import { HalaqahGender } from '../types/halaqah.js';
import { UserRole } from '../types/auth.js';
import { paginateModel, parsePaginationParams } from '../utils/pagination.js';

// Input Validation Schemas
const currentProgressSchema = z.object({
  surah: z.string().default('سورة الفاتحة'),
  ayah: z.number().min(1).default(1),
  juz: z.number().min(1).max(30).default(1),
});

const enrollStudentSchema = z.object({
  name: z.string().min(2, 'اسم الطالب مطلوب على الأقل من حرفين').optional(),
  studentPin: z.string().regex(/^\d{4}$/, 'رمز الدخول PIN يجب أن يتكون من 4 أرقام').optional(),
  userId: z.string().optional(),
  halaqahId: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  gender: z.nativeEnum(StudentGender).default(StudentGender.MALE),
  birthDate: z.string().optional().nullable(),
  currentLevel: z.nativeEnum(StudentQuranLevel).default(StudentQuranLevel.TALQEEN_BEGINNER),
  memorizedJuzCount: z.number().min(0).max(30).default(0),
  currentProgress: currentProgressSchema.optional(),
  emergencyPhone: z.string().optional().default(''),
  address: z.string().optional().default(''),
  notes: z.string().optional().default(''),
});

const updateStudentSchema = z.object({
  name: z.string().min(2, 'اسم الطالب مطلوب على الأقل من حرفين').optional(),
  studentPin: z.string().regex(/^\d{4}$/, 'رمز الدخول PIN يجب أن يتكون من 4 أرقام').optional(),
  halaqahId: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  gender: z.nativeEnum(StudentGender).optional(),
  birthDate: z.string().optional().nullable(),
  currentLevel: z.nativeEnum(StudentQuranLevel).optional(),
  memorizedJuzCount: z.number().min(0).max(30).optional(),
  currentProgress: currentProgressSchema.optional(),
  enrollmentStatus: z.nativeEnum(EnrollmentStatus).optional(),
  emergencyPhone: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
  transferReason: z.string().optional(),
});

// 1. List Students with Pagination, Search, Filter & Metrics
export const getStudents = async (req: Request, res: Response): Promise<void> => {
  try {
    const { enrollmentStatus, currentLevel, gender, halaqahId, parentId } = req.query;
    const { page, limit, search } = parsePaginationParams(req.query);

    const filter: any = {};

    if (
      enrollmentStatus &&
      enrollmentStatus !== 'ALL' &&
      Object.values(EnrollmentStatus).includes(enrollmentStatus as EnrollmentStatus)
    ) {
      filter.enrollmentStatus = enrollmentStatus;
    }

    if (
      currentLevel &&
      currentLevel !== 'ALL' &&
      Object.values(StudentQuranLevel).includes(currentLevel as StudentQuranLevel)
    ) {
      filter.currentLevel = currentLevel;
    }

    if (
      gender &&
      gender !== 'ALL' &&
      Object.values(StudentGender).includes(gender as StudentGender)
    ) {
      filter.gender = gender;
    }

    if (halaqahId && typeof halaqahId === 'string' && halaqahId.trim() !== '') {
      filter.currentHalaqah = Types.ObjectId.isValid(halaqahId.trim())
        ? new Types.ObjectId(halaqahId.trim())
        : halaqahId.trim();
    }

    if (parentId && typeof parentId === 'string' && parentId.trim() !== '') {
      filter.parent = Types.ObjectId.isValid(parentId.trim())
        ? new Types.ObjectId(parentId.trim())
        : parentId.trim();
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;
    const canSeePin = currentUserRole === UserRole.ADMIN || currentUserRole === UserRole.REGISTRAR;

    // Teachers can only view students enrolled in their own halaqat
    let baseTeacherFilter: any = {};
    if (currentUserRole === UserRole.TEACHER) {
      const myHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const myHalaqahObjectIds = myHalaqat.map((h) => h._id);
      const myHalaqahStringIds = myHalaqat.map((h) => h._id.toString());
      if (filter.currentHalaqah) {
        const reqHalaqahStr = filter.currentHalaqah.toString();
        if (!myHalaqahStringIds.includes(reqHalaqahStr)) {
          filter.currentHalaqah = { $in: [] };
        } else {
          filter.currentHalaqah = new Types.ObjectId(reqHalaqahStr);
        }
      } else {
        filter.currentHalaqah = { $in: myHalaqahObjectIds };
      }
      baseTeacherFilter = { currentHalaqah: { $in: myHalaqahObjectIds } };
    }

    // Search across User model fields (name, email, phone) or Student fields (emergencyPhone, address, notes)
    if (search && search.trim() !== '') {
      const cleanSearch = search.trim();
      const matchingUsers = await User.find({
        role: UserRole.STUDENT,
        $or: [
          { name: { $regex: cleanSearch, $options: 'i' } },
          { email: { $regex: cleanSearch, $options: 'i' } },
          { phone: { $regex: cleanSearch, $options: 'i' } },
        ],
      }).select('_id');

      const userIds = matchingUsers.map((u) => u._id);

      filter.$or = [
        { user: { $in: userIds } },
        { emergencyPhone: { $regex: cleanSearch, $options: 'i' } },
        { address: { $regex: cleanSearch, $options: 'i' } },
        { notes: { $regex: cleanSearch, $options: 'i' } },
      ];
    }

    // Concurrent summary metrics scoped by role
    const [totalStudents, activeStudents, graduatedStudents, studentsByLevel] =
      await Promise.all([
        Student.countDocuments(baseTeacherFilter),
        Student.countDocuments({ ...baseTeacherFilter, enrollmentStatus: EnrollmentStatus.ACTIVE }),
        Student.countDocuments({ ...baseTeacherFilter, enrollmentStatus: EnrollmentStatus.GRADUATED }),
        Student.aggregate([
          ...(Object.keys(baseTeacherFilter).length > 0 ? [{ $match: baseTeacherFilter }] : []),
          { $group: { _id: '$currentLevel', count: { $sum: 1 } } },
        ]),
      ]);

    const levelCounts: Record<string, number> = {
      ALL: totalStudents,
      [StudentQuranLevel.TALQEEN_BEGINNER]: 0,
      [StudentQuranLevel.JUZ_AMMA_TABARAK]: 0,
      [StudentQuranLevel.FIVE_AJZAA]: 0,
      [StudentQuranLevel.TEN_AJZAA]: 0,
      [StudentQuranLevel.FIFTEEN_AJZAA]: 0,
      [StudentQuranLevel.TWENTY_AJZAA]: 0,
      [StudentQuranLevel.KHATMAH]: 0,
      [StudentQuranLevel.IJAZAH_SEEKER]: 0,
    };

    studentsByLevel.forEach((item: { _id: string; count: number }) => {
      if (item._id && levelCounts[item._id] !== undefined) {
        levelCounts[item._id] = item.count;
      }
    });

    const paginatedResult = await paginateModel(Student, {
      page,
      limit,
      filters: filter,
      populate: [
        { path: 'user', select: 'name email phone role studentPin isActive createdAt' },
        { path: 'parent', select: 'name email phone' },
        {
          path: 'currentHalaqah',
          select: 'name level gender schedule capacity currentEnrolledCount status',
          populate: { path: 'teacher', select: 'name email phone' },
        },
      ],
      itemKey: 'students',
      transform: (s) => ({
        id: s._id.toString(),
        userId: s.user?._id?.toString() || s.user?.id,
        studentPin: canSeePin ? s.user?.studentPin : undefined,
        user: s.user
          ? {
              id: s.user._id?.toString() || s.user.id,
              name: s.user.name,
              email: s.user.email,
              phone: s.user.phone,
              studentPin: canSeePin ? s.user.studentPin : undefined,
              isActive: s.user.isActive,
            }
          : null,
        parent: s.parent
          ? {
              id: s.parent._id?.toString() || s.parent.id,
              name: s.parent.name,
              email: s.parent.email,
              phone: s.parent.phone,
            }
          : null,
        halaqah: s.currentHalaqah
          ? {
              id: s.currentHalaqah._id?.toString() || s.currentHalaqah.id,
              name: s.currentHalaqah.name,
              level: s.currentHalaqah.level,
              teacher: s.currentHalaqah.teacher
                ? {
                    id: s.currentHalaqah.teacher._id?.toString() || s.currentHalaqah.teacher.id,
                    name: s.currentHalaqah.teacher.name,
                    phone: s.currentHalaqah.teacher.phone,
                  }
                : null,
              schedule: s.currentHalaqah.schedule,
              capacity: s.currentHalaqah.capacity,
              currentEnrolledCount: s.currentHalaqah.currentEnrolledCount,
            }
          : null,
        gender: s.gender,
        birthDate: s.birthDate,
        currentLevel: s.currentLevel,
        memorizedJuzCount: s.memorizedJuzCount,
        currentProgress: s.currentProgress,
        enrollmentStatus: s.enrollmentStatus,
        enrollmentDate: s.enrollmentDate,
        emergencyPhone: s.emergencyPhone,
        address: s.address,
        notes: s.notes,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      }),
      extraData: {
        metrics: {
          totalStudents,
          activeStudents,
          graduatedStudents,
          suspendedStudents: totalStudents - (activeStudents + graduatedStudents),
          levelCounts,
        },
      },
    });

    res.json({
      success: true,
      data: paginatedResult,
      ...paginatedResult,
    });
  } catch (error: any) {
    console.error('[Student List Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب قائمة الطلاب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// 2. Get Single Student by ID (Full Academic Dossier)
export const getStudentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id || typeof id !== 'string' || !Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    const student = await Student.findById(id)
      .populate('user', 'name email phone role isActive createdAt')
      .populate('parent', 'name email phone')
      .populate({
        path: 'currentHalaqah',
        select: 'name level gender schedule capacity currentEnrolledCount status description',
        populate: { path: 'teacher', select: 'name email phone' },
      })
      .populate({
        path: 'previousHalaqat.halaqah',
        select: 'name level',
      });

    if (!student) {
      res.status(404).json({
        success: false,
        message: 'لم يتم العثور على سجل الطالب المطلوب',
      });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === 'STUDENT' && (student.user as any)?._id?.toString() !== currentUserId) {
      res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على الملف الأكاديمي لطالب آخر' });
      return;
    }

    if (currentUserRole === 'PARENT') {
      const isParent = student.parent && (student.parent as any)?._id?.toString() === currentUserId;
      if (!isParent) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على ملف طالب غير مسجل تحت حسابك' });
        return;
      }
    }

    if (currentUserRole === 'TEACHER') {
      const halaqahObj = student.currentHalaqah as any;
      const teacherId = halaqahObj?.teacher?._id?.toString() || halaqahObj?.teacher?.toString();
      if (teacherId !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على ملف طالب خارج حلقتك' });
        return;
      }
    }

    res.json({
      success: true,
      data: student,
      student,
    });
  } catch (error: any) {
    console.error('[Get Student Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب بيانات الطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// 3. Get Student Profile by User ID (Seamless User-to-Academic Linkage)
export const getStudentByUserId = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    if (!userId || typeof userId !== 'string' || !Types.ObjectId.isValid(userId)) {
      res.status(400).json({ success: false, message: 'معرف المستخدم غير صالح' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === 'STUDENT' && userId !== currentUserId) {
      res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على بيانات هذا الحساب' });
      return;
    }

    const student = await Student.findOne({ user: userId })
      .populate('user', 'name email phone role isActive createdAt')
      .populate('parent', 'name email phone')
      .populate({
        path: 'currentHalaqah',
        select: 'name level gender schedule capacity currentEnrolledCount status',
        populate: { path: 'teacher', select: 'name email phone' },
      })
      .populate({
        path: 'previousHalaqat.halaqah',
        select: 'name level',
      });

    if (!student) {
      res.status(404).json({
        success: false,
        message: 'لا يوجد ملف أكاديمي مسجل لهذا المستخدم حتى الآن',
      });
      return;
    }

    if (currentUserRole === 'PARENT') {
      const isParent = student.parent && (student.parent as any)?._id?.toString() === currentUserId;
      if (!isParent) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على ملف طالب غير مسجل تحت حسابك' });
        return;
      }
    }

    if (currentUserRole === 'TEACHER') {
      const halaqahObj = student.currentHalaqah as any;
      const teacherId = halaqahObj?.teacher?._id?.toString() || halaqahObj?.teacher?.toString();
      if (teacherId !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على ملف طالب خارج حلقتك' });
        return;
      }
    }

    res.json({
      success: true,
      data: student,
      student,
    });
  } catch (error: any) {
    console.error('[Get Student By User ID Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب الملف الأكاديمي للطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// 4. Get Roster of Students Enrolled in a Specific Halaqah
export const getStudentsByHalaqah = async (req: Request, res: Response): Promise<void> => {
  try {
    const { halaqahId } = req.params;

    if (!halaqahId || typeof halaqahId !== 'string' || !Types.ObjectId.isValid(halaqahId)) {
      res.status(400).json({ success: false, message: 'معرف الحلقة غير صالح' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === UserRole.TEACHER) {
      const halaqah = await Halaqah.findById(halaqahId);
      if (!halaqah) {
        res.status(404).json({ success: false, message: 'الحلقة القرآنية غير موجودة' });
        return;
      }
      const teacherId = halaqah.teacher
        ? (halaqah.teacher as any)._id?.toString() || halaqah.teacher.toString()
        : '';
      if (teacherId !== currentUserId) {
        res.status(403).json({
          success: false,
          message: 'غير مصرح لك بالاطلاع على كشف طلاب حلقة تتبع معلماً آخر',
        });
        return;
      }
    }

    const students = await Student.find({
      currentHalaqah: halaqahId,
      enrollmentStatus: EnrollmentStatus.ACTIVE,
    })
      .populate('user', 'name email phone isActive')
      .populate('parent', 'name phone')
      .sort({ createdAt: 1 });

    // Look up active plans to surface student home preparation readiness to the teacher
    const studentIds = students.map((s) => s._id);
    const activePlans = await WeeklyPlan.find({
      student: { $in: studentIds },
      status: 'ACTIVE',
    });

    const daysOrder = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const todayEnum = daysOrder[new Date().getDay()];

    const preparedStudentIdSet = new Set<string>();
    activePlans.forEach((plan) => {
      const todayTarget =
        plan.dailyTargets?.find((t) => t.dayOfWeek === todayEnum) ||
        plan.dailyTargets?.find((t) => t.status === 'PENDING');
      if (
        todayTarget &&
        todayTarget.status !== 'COMPLETED' &&
        todayTarget.notes &&
        todayTarget.notes.includes('[تم التحضير المنزلي من الطالب بنجاح]')
      ) {
        preparedStudentIdSet.add(plan.student.toString());
      }
    });

    const formattedStudents = students.map((s) => {
      const plain = (s as any).toObject ? (s as any).toObject() : s;
      return {
        ...plain,
        id: s._id.toString(),
        isPreparedToday: preparedStudentIdSet.has(s._id.toString()),
      };
    });

    res.json({
      success: true,
      count: formattedStudents.length,
      data: formattedStudents,
      students: formattedStudents,
    });
  } catch (error: any) {
    console.error('[Get Halaqah Roster Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب قائمة طلاب الحلقة',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// 4.1 Get Students Belonging to a Specific Parent
export const getStudentsByParent = async (req: Request, res: Response): Promise<void> => {
  try {
    const { parentId } = req.params;

    if (!parentId || typeof parentId !== 'string' || !Types.ObjectId.isValid(parentId)) {
      res.status(400).json({ success: false, message: 'معرف ولي الأمر غير صالح' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    // Enforce IDOR protection: Parents can ONLY view their own children
    if (currentUserRole === UserRole.PARENT && parentId !== currentUserId) {
      res.status(403).json({
        success: false,
        message: 'غير مصرح لك بالاطلاع على طلاب مسجلين تحت حساب ولي أمر آخر',
      });
      return;
    }

    // If teacher, only let them view if at least one child is in their halaqah
    if (currentUserRole === UserRole.TEACHER) {
      const myHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const myHalaqahIds = myHalaqat.map((h) => h._id);
      const hasStudentInMyHalaqah = await Student.exists({
        parent: parentId,
        currentHalaqah: { $in: myHalaqahIds },
      });
      if (!hasStudentInMyHalaqah) {
        res.status(403).json({
          success: false,
          message: 'غير مصرح لك بالاطلاع على ملفات ولي أمر لا ينتمي أبناؤه لحلقتك',
        });
        return;
      }
    }

    // Query all students where parent is parentId or linked in user record
    const linkedChildUsers = await User.find({
      role: UserRole.STUDENT,
      parent: parentId,
    }).select('_id');

    const childUserIds = linkedChildUsers.map((u) => u._id);
    const students = await Student.find({
      $or: [
        { parent: parentId },
        { user: { $in: childUserIds } },
      ],
    })
      .populate('user', 'name email phone isActive')
      .populate({
        path: 'currentHalaqah',
        select: 'name level gender schedule capacity currentEnrolledCount status',
        populate: { path: 'teacher', select: 'name phone' },
      })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: students.length,
      data: students,
      students,
    });
  } catch (error: any) {
    console.error('[Get Students By Parent Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب قائمة طلاب ولي الأمر',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// 5. Get Available Student Users Not Yet Enrolled in Any Active Halaqah
export const getAvailableStudents = async (_req: Request, res: Response): Promise<void> => {
  try {
    // Find all users with role STUDENT
    const allStudentUsers = await User.find({
      role: UserRole.STUDENT,
      isActive: true,
    }).select('name email phone');

    // Find student IDs that already have an ACTIVE student profile
    const activeStudentProfiles = await Student.find({
      enrollmentStatus: EnrollmentStatus.ACTIVE,
    }).select('user');

    const enrolledUserIds = new Set(
      activeStudentProfiles.map((s) => s.user.toString())
    );

    const availableUsers = allStudentUsers.filter(
      (u) => !enrolledUserIds.has(u._id.toString())
    );

    const mappedUsers = availableUsers.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      phone: u.phone,
    }));

    res.json({
      success: true,
      data: mappedUsers,
      availableUsers: mappedUsers,
    });
  } catch (error: any) {
    console.error('[Get Available Students Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب الطلاب المتاحين للتسجيل',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// 6. Enroll / Register New Student (With direct account creation & PIN)
export const enrollStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = enrollStudentSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: 'بيانات التسجيل غير مكتملة أو غير صالحة',
        errors: parseResult.error.flatten().fieldErrors,
      });
      return;
    }

    const {
      name,
      studentPin,
      userId,
      halaqahId,
      parentId,
      gender,
      birthDate,
      currentLevel,
      memorizedJuzCount,
      currentProgress,
      emergencyPhone,
      address,
      notes,
    } = parseResult.data;

    let targetUserId = userId;

    // Check parent if provided
    if (parentId) {
      const parentDoc = await User.findById(parentId);
      if (!parentDoc || parentDoc.role !== UserRole.PARENT) {
        res.status(400).json({
          success: false,
          message: 'ولي الأمر المحدد غير موجود أو ليس لديه دور ولي أمر',
        });
        return;
      }
    }

    // If userId not provided, create user account directly
    if (!targetUserId) {
      if (!name || name.trim().length < 2) {
        res.status(400).json({ success: false, message: 'اسم الطالب مطلوب على الأقل من حرفين' });
        return;
      }

      // Check / Generate unique 4-digit PIN cryptographically
      let pin = studentPin?.trim();
      if (!pin) {
        for (let attempt = 0; attempt < 15; attempt++) {
          const candidate = crypto.randomInt(1000, 10000).toString();
          const existing = await User.findOne({ studentPin: candidate });
          if (!existing) {
            pin = candidate;
            break;
          }
        }
        if (!pin) {
          res.status(500).json({
            success: false,
            message: 'تعذر توليد رمز PIN فريد للطالب بعد 15 محاولة، يرجى إدخال رمز يدوياً',
          });
          return;
        }
      } else {
        const existingPinUser = await User.findOne({ studentPin: pin });
        if (existingPinUser) {
          res.status(400).json({
            success: false,
            message: `رمز الـ PIN (${pin}) مستخدم بالفعل لطالب آخر، يرجى اختيار رمز آخر أو الضغط على توليد`,
          });
          return;
        }
      }

      const internalEmail = `student_${Date.now()}_${crypto.randomInt(100, 1000)}@bayan.local`;
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(`Student@${pin}`, salt);

      const createdUser = await User.create({
        name: name.trim(),
        email: internalEmail,
        passwordHash: hashedPassword,
        role: UserRole.STUDENT,
        studentPin: pin,
        phone: emergencyPhone || '',
        parent: parentId ? new Types.ObjectId(parentId) : undefined,
        isActive: true,
        mustChangePassword: false,
      });

      targetUserId = createdUser._id.toString();
    } else {
      // Check existing user
      const userDoc = await User.findById(targetUserId);
      if (!userDoc) {
        res.status(404).json({ success: false, message: 'حساب الطالب المحدد غير موجود' });
        return;
      }
      if (userDoc.role !== UserRole.STUDENT) {
        res.status(400).json({
          success: false,
          message: 'المستخدم المحدد ليس لديه دور طالب في النظام',
        });
        return;
      }

      // Update PIN or parent if provided
      if (studentPin && userDoc.studentPin !== studentPin) {
        userDoc.studentPin = studentPin;
        await userDoc.save();
      }
      if (parentId && (!userDoc.parent || userDoc.parent.toString() !== parentId.toString())) {
        userDoc.parent = new Types.ObjectId(parentId) as any;
        await userDoc.save();
      }
    }

    // Check if student profile already exists
    const existingStudent = await Student.findOne({ user: targetUserId });
    if (existingStudent) {
      res.status(409).json({
        success: false,
        message: 'هذا الطالب مسجل بالفعل في النظام وله ملف أكاديمي سابق',
      });
      return;
    }

    // Handle halaqah if provided
    let targetHalaqah: any = null;
    let actualActiveCount = 0;
    if (halaqahId && halaqahId.trim() !== '') {
      targetHalaqah = await Halaqah.findById(halaqahId);
      if (!targetHalaqah) {
        res.status(404).json({ success: false, message: 'الحلقة القرآنية المحددة غير موجودة' });
        return;
      }

      // Recalculate true active enrolled count in DB to prevent drift
      actualActiveCount = await Student.countDocuments({
        currentHalaqah: targetHalaqah._id,
        enrollmentStatus: EnrollmentStatus.ACTIVE,
      });

      if (actualActiveCount >= targetHalaqah.capacity) {
        res.status(400).json({
          success: false,
          message: `عذراً، حلقة "${targetHalaqah.name}" مكتملة العدد (${actualActiveCount}/${targetHalaqah.capacity}) ولا تتسع لطلاب جدد`,
        });
        return;
      }

      // Verify gender compatibility: Male halaqah for male students, Female halaqah for female students
      if (
        targetHalaqah.gender &&
        targetHalaqah.gender !== HalaqahGender.MIXED &&
        (targetHalaqah.gender as string) !== (gender as string)
      ) {
        res.status(400).json({
          success: false,
          message:
            targetHalaqah.gender === 'MALE'
              ? 'لا يمكن تسجيل طالبة (أنثى) في حلقة مخصصة للبنين (ذكور)'
              : 'لا يمكن تسجيل طالب (ذكر) في حلقة مخصصة للبنات (إناث)',
        });
        return;
      }
    }

    // Create student document
    const newStudent = await Student.create({
      user: targetUserId,
      parent: parentId ? new Types.ObjectId(parentId) : undefined,
      currentHalaqah: targetHalaqah ? targetHalaqah._id : undefined,
      gender,
      birthDate: birthDate ? new Date(birthDate) : undefined,
      currentLevel,
      memorizedJuzCount,
      currentProgress: currentProgress || {
        surah: 'سورة الفاتحة',
        ayah: 1,
        juz: 1,
      },
      enrollmentStatus: EnrollmentStatus.ACTIVE,
      enrollmentDate: new Date(),
      emergencyPhone,
      address,
      notes,
    });

    // Increment halaqah count if enrolled
    if (targetHalaqah) {
      targetHalaqah.currentEnrolledCount = actualActiveCount + 1;
      await targetHalaqah.save();
    }

    // Populate for response
    const populated = await Student.findById(newStudent._id)
      .populate('user', 'name email phone role studentPin isActive')
      .populate('parent', 'name email phone')
      .populate({
        path: 'currentHalaqah',
        select: 'name level gender schedule capacity currentEnrolledCount',
        populate: { path: 'teacher', select: 'name phone' },
      });

    res.status(201).json({
      success: true,
      message: targetHalaqah
        ? `تم تسجيل الطالب بنجاح وإلحاقه في حلقة "${targetHalaqah.name}"`
        : 'تم تسجيل الطالب بنجاح وإنشاء ملفه الأكاديمي',
      data: populated,
      student: populated,
    });
  } catch (error: any) {
    console.error('[Enroll Student Error]:', error);
    res.status(500).json({
      success: false,
      message: error?.message || 'فشل في تسجيل الطالب وإلحاقه بالحلقة',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// 7. Update Student Profile & Handle Halaqah Transfers
export const updateStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id || typeof id !== 'string' || !Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    const parseResult = updateStudentSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: 'البيانات المدخلة غير صالحة',
        errors: parseResult.error.flatten().fieldErrors,
      });
      return;
    }

    const student = await Student.findById(id);
    if (!student) {
      res.status(404).json({ success: false, message: 'سجل الطالب غير موجود' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === UserRole.TEACHER) {
      const teacherHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const teacherHalaqahIds = teacherHalaqat.map((h) => h._id.toString());
      const studentHalaqahId = student.currentHalaqah ? student.currentHalaqah.toString() : '';

      if (!studentHalaqahId || !teacherHalaqahIds.includes(studentHalaqahId)) {
        res.status(403).json({
          success: false,
          message: 'ليس لديك صلاحية لتعديل بيانات طالب لا يتبع حلقتك القرآنية',
        });
        return;
      }

      if (parseResult.data.halaqahId && parseResult.data.halaqahId !== studentHalaqahId) {
        res.status(403).json({
          success: false,
          message: 'نقل الطالب إلى حلقة أخرى من صلاحيات إدارة المركز ومسجل الشؤون فقط',
        });
        return;
      }
    }

    const updateData = parseResult.data;
    const oldHalaqahId = student.currentHalaqah ? student.currentHalaqah.toString() : '';
    const oldStatus = student.enrollmentStatus;

    // Handle Halaqah Transfer
    if (updateData.halaqahId && updateData.halaqahId !== oldHalaqahId) {
      const newHalaqah = await Halaqah.findById(updateData.halaqahId);
      if (!newHalaqah) {
        res.status(404).json({ success: false, message: 'الحلقة المراد الانتقال إليها غير موجودة' });
        return;
      }

      const newActualCount = await Student.countDocuments({
        currentHalaqah: newHalaqah._id,
        enrollmentStatus: EnrollmentStatus.ACTIVE,
      });

      if (newActualCount >= newHalaqah.capacity) {
        res.status(400).json({
          success: false,
          message: `عذراً، حلقة "${newHalaqah.name}" مكتملة الاستيعاب ولا تتسع لنقل الطالب إليها`,
        });
        return;
      }

      // Verify gender compatibility when transferring halaqat
      const targetGender = updateData.gender || student.gender;
      if (newHalaqah.gender && (newHalaqah.gender as string) !== (targetGender as string)) {
        res.status(400).json({
          success: false,
          message:
            newHalaqah.gender === 'MALE'
              ? 'لا يمكن نقل طالبة (أنثى) إلى حلقة مخصصة للبنين (ذكور)'
              : 'لا يمكن نقل طالب (ذكر) إلى حلقة مخصصة للبنات (إناث)',
        });
        return;
      }

      // Record previous halaqah history if had one
      if (oldHalaqahId) {
        student.previousHalaqat.push({
          halaqah: new Types.ObjectId(oldHalaqahId),
          joinedAt: student.enrollmentDate,
          leftAt: new Date(),
          reason: updateData.transferReason || 'نقل إداري إلى حلقة أخرى',
        });
      }

      student.currentHalaqah = new Types.ObjectId(updateData.halaqahId);

      // Decrement old halaqah count if student was ACTIVE and old halaqah existed
      if (oldHalaqahId && oldStatus === EnrollmentStatus.ACTIVE) {
        await Halaqah.findByIdAndUpdate(oldHalaqahId, {
          $inc: { currentEnrolledCount: -1 },
        });
      }

      // Increment new halaqah count
      newHalaqah.currentEnrolledCount = newActualCount + 1;
      await newHalaqah.save();
    }

    // Handle Status change (e.g. ACTIVE -> SUSPENDED or SUSPENDED -> ACTIVE)
    if (updateData.enrollmentStatus && updateData.enrollmentStatus !== oldStatus) {
      const targetHalaqahId = student.currentHalaqah;

      if (targetHalaqahId) {
        if (
          oldStatus === EnrollmentStatus.ACTIVE &&
          updateData.enrollmentStatus !== EnrollmentStatus.ACTIVE
        ) {
          // Decrement halaqah count
          await Halaqah.findByIdAndUpdate(targetHalaqahId, {
            $inc: { currentEnrolledCount: -1 },
          });
        } else if (
          oldStatus !== EnrollmentStatus.ACTIVE &&
          updateData.enrollmentStatus === EnrollmentStatus.ACTIVE
        ) {
          // Increment halaqah count if room allows
          const currentCount = await Student.countDocuments({
            currentHalaqah: targetHalaqahId,
            enrollmentStatus: EnrollmentStatus.ACTIVE,
          });
          const h = await Halaqah.findById(targetHalaqahId);
          if (h && currentCount >= h.capacity) {
            res.status(400).json({
              success: false,
              message: 'لا يمكن إعادة تفعيل الطالب لأن الحلقة الحالية أصبحت مكتملة العدد',
            });
            return;
          }
          await Halaqah.findByIdAndUpdate(targetHalaqahId, {
            $inc: { currentEnrolledCount: 1 },
          });
        }
      }
      student.enrollmentStatus = updateData.enrollmentStatus;
    }

    // Update remaining fields
    if (updateData.parentId !== undefined) {
      student.parent = updateData.parentId ? new Types.ObjectId(updateData.parentId) : undefined;
    }
    if (updateData.gender) {
      if (updateData.gender !== student.gender && !updateData.halaqahId && student.currentHalaqah) {
        const curHalaqah = await Halaqah.findById(student.currentHalaqah);
        if (
          curHalaqah &&
          curHalaqah.gender &&
          curHalaqah.gender !== HalaqahGender.MIXED &&
          (curHalaqah.gender as string) !== (updateData.gender as string)
        ) {
          res.status(400).json({
            success: false,
            message: `لا يمكن تحويل جنس الطالب إلى (${updateData.gender === 'MALE' ? 'ذكر' : 'أنثى'}) وهو مقيد حالياً في حلقة مخصصة لـ (${curHalaqah.gender === 'MALE' ? 'البنين' : 'البنات'}). يرجى نقله أولاً لحلقة مناسبة.`,
          });
          return;
        }
      }
      student.gender = updateData.gender;
    }
    if (updateData.birthDate !== undefined) {
      student.birthDate = updateData.birthDate ? new Date(updateData.birthDate) : undefined;
    }
    if (updateData.currentLevel) student.currentLevel = updateData.currentLevel;
    if (updateData.memorizedJuzCount !== undefined) student.memorizedJuzCount = updateData.memorizedJuzCount;
    if (updateData.currentProgress) {
      student.currentProgress = {
        surah: updateData.currentProgress.surah,
        ayah: updateData.currentProgress.ayah,
        juz: updateData.currentProgress.juz,
      };
    }
    if (updateData.emergencyPhone !== undefined) student.emergencyPhone = updateData.emergencyPhone;
    if (updateData.address !== undefined) student.address = updateData.address;
    if (updateData.notes !== undefined) student.notes = updateData.notes;

    // Sync User fields (name, studentPin, parent, emergencyPhone)
    const userUpdates: any = {};
    if (updateData.name && updateData.name.trim().length >= 2) {
      userUpdates.name = updateData.name.trim();
    }
    if (updateData.studentPin) {
      userUpdates.studentPin = updateData.studentPin;
    }
    if (updateData.parentId !== undefined) {
      userUpdates.parent = updateData.parentId ? new Types.ObjectId(updateData.parentId) : null;
    }
    if (updateData.emergencyPhone) {
      userUpdates.phone = updateData.emergencyPhone;
    }
    if (Object.keys(userUpdates).length > 0 && student.user) {
      await User.findByIdAndUpdate(student.user, userUpdates);
    }

    await student.save();

    const updated = await Student.findById(id)
      .populate('user', 'name email phone role studentPin isActive')
      .populate('parent', 'name email phone')
      .populate({
        path: 'currentHalaqah',
        select: 'name level gender schedule capacity currentEnrolledCount',
        populate: { path: 'teacher', select: 'name phone' },
      })
      .populate({
        path: 'previousHalaqat.halaqah',
        select: 'name level',
      });

    res.json({
      success: true,
      message: 'تم تحديث بيانات الطالب بنجاح',
      data: updated,
      student: updated,
    });
  } catch (error: any) {
    console.error('[Update Student Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث بيانات الطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// 8. Delete Student Profile & Safely Decrement Enrolled Counter
export const deleteStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id || typeof id !== 'string' || !Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    const student = await Student.findById(id);
    if (!student) {
      res.status(404).json({ success: false, message: 'سجل الطالب غير موجود' });
      return;
    }

    // If student was enrolled in a halaqah, recalculate the actual active count
    if (student.currentHalaqah) {
      const activeCount = await Student.countDocuments({
        currentHalaqah: student.currentHalaqah,
        _id: { $ne: student._id },
        enrollmentStatus: EnrollmentStatus.ACTIVE,
      });
      await Halaqah.findByIdAndUpdate(student.currentHalaqah, {
        currentEnrolledCount: activeCount,
      });
    }

    // Cascade delete all dependent child documents
    await Promise.all([
      RecitationSession.deleteMany({ student: id }),
      AttendanceRecord.deleteMany({ student: id }),
      WeeklyPlan.deleteMany({ student: id }),
      PerformanceAlert.deleteMany({ student: id }),
    ]);

    // Delete linked user account if exists
    if (student.user) {
      await User.findByIdAndDelete(student.user);
    }

    await Student.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'تم حذف السجل الأكاديمي وحساب الطالب وجميع سجلاته المرتبطة بنجاح',
    });
  } catch (error: any) {
    console.error('[Delete Student Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في حذف سجل الطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
