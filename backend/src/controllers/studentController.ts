import { Request, Response } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import { Student } from '../models/Student.js';
import { Halaqah } from '../models/Halaqah.js';
import { User } from '../models/User.js';
import {
  StudentQuranLevel,
  EnrollmentStatus,
  StudentGender,
} from '../types/student.js';
import { UserRole } from '../types/auth.js';
import { paginateModel, parsePaginationParams } from '../utils/pagination.js';

// Input Validation Schemas
const currentProgressSchema = z.object({
  surah: z.string().default('سورة الفاتحة'),
  ayah: z.number().min(1).default(1),
  juz: z.number().min(1).max(30).default(1),
});

const enrollStudentSchema = z.object({
  userId: z.string().min(1, 'حساب الطالب مطلوب'),
  halaqahId: z.string().min(1, 'الحلقة القرآنية مطلوبة'),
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
  halaqahId: z.string().optional(),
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
      filter.currentHalaqah = halaqahId;
    }

    if (parentId && typeof parentId === 'string' && parentId.trim() !== '') {
      filter.parent = parentId;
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

    // Concurrent summary metrics
    const [totalStudents, activeStudents, graduatedStudents, studentsByLevel] =
      await Promise.all([
        Student.countDocuments(),
        Student.countDocuments({ enrollmentStatus: EnrollmentStatus.ACTIVE }),
        Student.countDocuments({ enrollmentStatus: EnrollmentStatus.GRADUATED }),
        Student.aggregate([{ $group: { _id: '$currentLevel', count: { $sum: 1 } } }]),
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
        { path: 'user', select: 'name email phone role isActive createdAt' },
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
        user: s.user
          ? {
              id: s.user._id?.toString() || s.user.id,
              name: s.user.name,
              email: s.user.email,
              phone: s.user.phone,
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

    const students = await Student.find({
      currentHalaqah: halaqahId,
      enrollmentStatus: EnrollmentStatus.ACTIVE,
    })
      .populate('user', 'name email phone isActive')
      .populate('parent', 'name phone')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      count: students.length,
      data: students,
      students,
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

    const students = await Student.find({ parent: parentId })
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

// 6. Enroll New Student (Enforce 1:1 Student-to-Halaqah & Capacity Safeguard)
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

    // Check user existence and role
    const userDoc = await User.findById(userId);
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

    // Check if student profile already exists
    const existingStudent = await Student.findOne({ user: userId });
    if (existingStudent) {
      res.status(409).json({
        success: false,
        message: 'هذا الطالب مسجل بالفعل في النظام وله ملف أكاديمي سابق',
      });
      return;
    }

    // Check target halaqah and its capacity
    const halaqah = await Halaqah.findById(halaqahId);
    if (!halaqah) {
      res.status(404).json({ success: false, message: 'الحلقة القرآنية المحددة غير موجودة' });
      return;
    }

    // Recalculate true active enrolled count in DB to prevent drift
    const actualActiveCount = await Student.countDocuments({
      currentHalaqah: halaqah._id,
      enrollmentStatus: EnrollmentStatus.ACTIVE,
    });

    if (actualActiveCount >= halaqah.capacity) {
      res.status(400).json({
        success: false,
        message: `عذراً، حلقة "${halaqah.name}" مكتملة العدد (${actualActiveCount}/${halaqah.capacity}) ولا تتسع لطلاب جدد`,
      });
      return;
    }

    // Create student document
    const newStudent = await Student.create({
      user: userId,
      parent: parentId || null,
      currentHalaqah: halaqahId,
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

    // Increment and sync halaqah count
    halaqah.currentEnrolledCount = actualActiveCount + 1;
    await halaqah.save();

    // Populate for response
    const populated = await Student.findById(newStudent._id)
      .populate('user', 'name email phone role isActive')
      .populate('parent', 'name email phone')
      .populate({
        path: 'currentHalaqah',
        select: 'name level gender schedule capacity currentEnrolledCount',
        populate: { path: 'teacher', select: 'name phone' },
      });

    res.status(201).json({
      success: true,
      message: `تم إلحاق الطالب بنجاح في حلقة "${halaqah.name}"`,
      data: populated,
      student: populated,
    });
  } catch (error: any) {
    console.error('[Enroll Student Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في إلحاق الطالب بالحلقة',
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

    const updateData = parseResult.data;
    const oldHalaqahId = student.currentHalaqah.toString();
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

      // Record previous halaqah history
      student.previousHalaqat.push({
        halaqah: new Types.ObjectId(oldHalaqahId),
        joinedAt: student.enrollmentDate,
        leftAt: new Date(),
        reason: updateData.transferReason || 'نقل إداري إلى حلقة أخرى',
      });

      student.currentHalaqah = new Types.ObjectId(updateData.halaqahId);

      // Decrement old halaqah count if student was ACTIVE
      if (oldStatus === EnrollmentStatus.ACTIVE) {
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
      student.enrollmentStatus = updateData.enrollmentStatus;
    }

    // Update remaining fields
    if (updateData.parentId !== undefined) {
      student.parent = updateData.parentId ? new Types.ObjectId(updateData.parentId) : undefined;
    }
    if (updateData.gender) student.gender = updateData.gender;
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

    await student.save();

    const updated = await Student.findById(id)
      .populate('user', 'name email phone role isActive')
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
      message: 'تم تحديث بيانات الطالب الأكاديمية بنجاح',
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

    // If active, decrement halaqah enrolled count
    if (student.enrollmentStatus === EnrollmentStatus.ACTIVE && student.currentHalaqah) {
      await Halaqah.findByIdAndUpdate(student.currentHalaqah, {
        $inc: { currentEnrolledCount: -1 },
      });
    }

    await Student.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'تم حذف السجل الأكاديمي للطالب بنجاح وتحديث سعة الحلقة',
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
