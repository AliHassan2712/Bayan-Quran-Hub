import { Request, Response } from 'express';
import { z } from 'zod';
import { Halaqah } from '../models/Halaqah.js';
import { User } from '../models/User.js';
import { Student } from '../models/Student.js';
import { EnrollmentStatus } from '../types/student.js';
import {
  HalaqahLevel,
  HalaqahStatus,
  HalaqahGender,
  ScheduleDay,
} from '../types/halaqah.js';
import { UserRole } from '../types/auth.js';
import { paginateModel, parsePaginationParams } from '../utils/pagination.js';

// Input Validation Schemas
const scheduleSchema = z.object({
  days: z.array(z.nativeEnum(ScheduleDay)).min(1, 'يجب تحديد يوم واحد على الأقل في الجدول'),
  startTime: z.string().min(1, 'وقت بداية الحلقة مطلوب'),
  endTime: z.string().min(1, 'وقت نهاية الحلقة مطلوب'),
  room: z.string().min(1, 'قاعة أو مكان الانعقاد مطلوب'),
});

const createHalaqahSchema = z.object({
  name: z.string().min(3, 'اسم الحلقة يجب ألا يقل عن 3 أحرف'),
  teacherId: z.string().min(1, 'يجب تحديد الشيخ المحفّظ المعين للحلقة'),
  supervisorId: z.string().optional().nullable(),
  level: z.nativeEnum(HalaqahLevel, { errorMap: () => ({ message: 'المستوى المحدد غير صالح' }) }).default(HalaqahLevel.COMPREHENSIVE),
  gender: z.nativeEnum(HalaqahGender, { errorMap: () => ({ message: 'الفئة المحددة غير صالحة' }) }).default(HalaqahGender.MALE),
  capacity: z.number().min(1, 'الطاقة الاستيعابية يجب ألا تقل عن طالب واحد').max(50, 'الحد الأقصى للطاقة الاستيعابية 50 طالباً').default(15),
  schedule: scheduleSchema,
  status: z.nativeEnum(HalaqahStatus).default(HalaqahStatus.ACTIVE),
  description: z.string().optional().default(''),
});

const updateHalaqahSchema = createHalaqahSchema.partial();

// 1. List Halaqat with Pagination, Search, and Filtering
export const getHalaqat = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, level, gender, teacherId } = req.query;
    const { page, limit, search } = parsePaginationParams(req.query);

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    const filter: any = {};
    if (status && status !== 'ALL' && Object.values(HalaqahStatus).includes(status as HalaqahStatus)) {
      filter.status = status;
    }
    if (level && level !== 'ALL' && Object.values(HalaqahLevel).includes(level as HalaqahLevel)) {
      filter.level = level;
    }
    if (gender && gender !== 'ALL' && Object.values(HalaqahGender).includes(gender as HalaqahGender)) {
      filter.gender = gender;
    }
    if (currentUserRole === UserRole.TEACHER) {
      filter.teacher = currentUserId;
    } else if (teacherId && typeof teacherId === 'string' && teacherId.trim() !== '') {
      filter.teacher = teacherId;
    }

    // Base filter for metrics scoping: teachers only see their own metrics
    const baseMetricFilter: any = {};
    if (currentUserRole === UserRole.TEACHER) {
      baseMetricFilter.teacher = currentUserId;
    }

    // Compute quick metrics concurrently
    const [totalHalaqat, activeHalaqat, maleHalaqat, femaleHalaqat, halaqatByLevel] = await Promise.all([
      Halaqah.countDocuments(baseMetricFilter),
      Halaqah.countDocuments({ ...baseMetricFilter, status: HalaqahStatus.ACTIVE }),
      Halaqah.countDocuments({ ...baseMetricFilter, gender: HalaqahGender.MALE }),
      Halaqah.countDocuments({ ...baseMetricFilter, gender: HalaqahGender.FEMALE }),
      Halaqah.aggregate([
        ...(Object.keys(baseMetricFilter).length > 0 ? [{ $match: baseMetricFilter }] : []),
        { $group: { _id: '$level', count: { $sum: 1 } } },
      ]),
    ]);

    const levelCounts: Record<string, number> = {
      ALL: totalHalaqat,
      [HalaqahLevel.COMPREHENSIVE]: 0,
      [HalaqahLevel.BEGINNER]: 0,
      [HalaqahLevel.INTERMEDIATE]: 0,
      [HalaqahLevel.ADVANCED]: 0,
      [HalaqahLevel.IJAZAH]: 0,
    };

    halaqatByLevel.forEach((item: { _id: string; count: number }) => {
      if (item._id && levelCounts[item._id] !== undefined) {
        levelCounts[item._id] = item.count;
      }
    });

    const paginatedResult = await paginateModel(Halaqah, {
      page,
      limit,
      search,
      searchFields: ['name', 'description', 'schedule.room'],
      filters: filter,
      populate: [
        { path: 'teacher', select: 'name email phone role isActive' },
        { path: 'supervisor', select: 'name email role' },
      ],
      itemKey: 'halaqat',
      transform: (h) => ({
        id: h._id.toString(),
        name: h.name,
        teacher: h.teacher
          ? {
              id: h.teacher._id?.toString() || h.teacher.id,
              name: h.teacher.name,
              email: h.teacher.email,
              phone: h.teacher.phone,
            }
          : null,
        supervisor: h.supervisor
          ? {
              id: h.supervisor._id?.toString() || h.supervisor.id,
              name: h.supervisor.name,
              email: h.supervisor.email,
            }
          : null,
        level: h.level,
        gender: h.gender,
        capacity: h.capacity,
        currentEnrolledCount: h.currentEnrolledCount || 0,
        schedule: h.schedule,
        status: h.status,
        description: h.description,
        createdAt: h.createdAt,
      }),
      extraData: {
        metrics: {
          totalHalaqat,
          activeHalaqat,
          maleHalaqat,
          femaleHalaqat,
          levelCounts,
        },
      },
    });

    res.json({
      success: true,
      data: paginatedResult,
    });
  } catch (error) {
    console.error('[GetHalaqat Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب قائمة الحلقات القرآنية',
    });
  }
};

// 2. Get Single Halaqah By ID
export const getHalaqahById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const halaqah = await Halaqah.findById(id)
      .populate('teacher', 'name email phone role isActive')
      .populate('supervisor', 'name email role');

    if (!halaqah) {
      res.status(404).json({
        success: false,
        message: 'الحلقة القرآنية غير موجودة',
      });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === UserRole.TEACHER) {
      const isMyHalaqah =
        halaqah.teacher &&
        ((halaqah.teacher as any)._id?.toString() || (halaqah.teacher as any).toString()) === currentUserId;
      if (!isMyHalaqah) {
        res.status(403).json({
          success: false,
          message: 'غير مصرح لك باستعراض بيانات حلقة تتبع معلماً آخر',
        });
        return;
      }
    }

    res.json({
      success: true,
      data: {
        id: halaqah._id.toString(),
        name: halaqah.name,
        teacher: halaqah.teacher
          ? {
              id: (halaqah.teacher as any)._id?.toString(),
              name: (halaqah.teacher as any).name,
              email: (halaqah.teacher as any).email,
              phone: (halaqah.teacher as any).phone,
            }
          : null,
        supervisor: halaqah.supervisor
          ? {
              id: (halaqah.supervisor as any)._id?.toString(),
              name: (halaqah.supervisor as any).name,
              email: (halaqah.supervisor as any).email,
            }
          : null,
        level: halaqah.level,
        gender: halaqah.gender,
        capacity: halaqah.capacity,
        currentEnrolledCount: halaqah.currentEnrolledCount || 0,
        schedule: halaqah.schedule,
        status: halaqah.status,
        description: halaqah.description,
        createdAt: halaqah.createdAt,
      },
    });
  } catch (error) {
    console.error('[GetHalaqahById Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب تفاصيل الحلقة',
    });
  }
};

// 3. Create Halaqah (Admin & Registrar only)
export const createHalaqah = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = createHalaqahSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: parseResult.error.errors[0]?.message || 'بيانات إنشاء الحلقة غير صالحة',
      });
      return;
    }

    const {
      name,
      teacherId,
      supervisorId,
      level,
      gender,
      capacity,
      schedule,
      status,
      description,
    } = parseResult.data;

    // Verify teacher exists and has TEACHER role
    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== UserRole.TEACHER) {
      res.status(400).json({
        success: false,
        message: 'الشيخ المحدد غير موجود أو ليس لديه صفة معلّم/محفّظ في النظام',
      });
      return;
    }

    // Rule: Teacher can only belong to ONE active halaqah
    const existingHalaqahWithTeacher = await Halaqah.findOne({
      teacher: teacherId,
      status: HalaqahStatus.ACTIVE,
    });
    if (existingHalaqahWithTeacher) {
      res.status(400).json({
        success: false,
        message: `الشيخ ${teacher.name} مفرّغ بالفعل لـ "${existingHalaqahWithTeacher.name}"، ولا يمكن تعيين المحفّظ لأكثر من حلقة نشطة واحدة.`,
      });
      return;
    }

    // Verify supervisor if provided
    if (supervisorId) {
      const supervisor = await User.findById(supervisorId);
      if (!supervisor) {
        res.status(400).json({
          success: false,
          message: 'المشرف المحدد غير موجود',
        });
        return;
      }
    }

    const halaqah = await Halaqah.create({
      name,
      teacher: teacherId,
      supervisor: supervisorId || undefined,
      level,
      gender,
      capacity,
      currentEnrolledCount: 0,
      schedule,
      status,
      description,
    });

    const populatedHalaqah = await Halaqah.findById(halaqah._id)
      .populate('teacher', 'name email phone')
      .populate('supervisor', 'name email');

    res.status(201).json({
      success: true,
      message: 'تم إنشاء الحلقة القرآنية بنجاح',
      data: {
        id: populatedHalaqah!._id.toString(),
        name: populatedHalaqah!.name,
        teacher: populatedHalaqah!.teacher,
        supervisor: populatedHalaqah!.supervisor,
        level: populatedHalaqah!.level,
        gender: populatedHalaqah!.gender,
        capacity: populatedHalaqah!.capacity,
        currentEnrolledCount: populatedHalaqah!.currentEnrolledCount,
        schedule: populatedHalaqah!.schedule,
        status: populatedHalaqah!.status,
        description: populatedHalaqah!.description,
        createdAt: populatedHalaqah!.createdAt,
      },
    });
  } catch (error: any) {
    console.error('[CreateHalaqah Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ في الخادم أثناء إنشاء الحلقة القرآنية',
    });
  }
};

// 4. Update Halaqah (Admin & Registrar only)
export const updateHalaqah = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const parseResult = updateHalaqahSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: parseResult.error.errors[0]?.message || 'بيانات تعديل الحلقة غير صالحة',
      });
      return;
    }

    const halaqah = await Halaqah.findById(id);
    if (!halaqah) {
      res.status(404).json({
        success: false,
        message: 'الحلقة القرآنية غير موجودة',
      });
      return;
    }

    const data = parseResult.data;

    // If teacher is being changed, verify
    if (data.teacherId && data.teacherId !== halaqah.teacher?.toString()) {
      const teacher = await User.findById(data.teacherId);
      if (!teacher || teacher.role !== UserRole.TEACHER) {
        res.status(400).json({
          success: false,
          message: 'الشيخ المحدد غير موجود أو ليس معلماً معتمداً',
        });
        return;
      }

      // Rule: Teacher can only belong to ONE active halaqah
      const existingHalaqahWithTeacher = await Halaqah.findOne({
        teacher: data.teacherId,
        _id: { $ne: id },
        status: HalaqahStatus.ACTIVE,
      });
      if (existingHalaqahWithTeacher) {
        res.status(400).json({
          success: false,
          message: `الشيخ ${teacher.name} مفرّغ بالفعل لـ "${existingHalaqahWithTeacher.name}"، ولا يمكن تعيين المحفّظ لأكثر من حلقة نشطة واحدة.`,
        });
        return;
      }

      halaqah.teacher = teacher._id as any;
    }

    if (data.supervisorId !== undefined) {
      halaqah.supervisor = (data.supervisorId ? data.supervisorId : undefined) as any;
    }

    if (data.name) halaqah.name = data.name;
    if (data.level) halaqah.level = data.level;
    if (data.gender) halaqah.gender = data.gender;
    if (data.capacity) halaqah.capacity = data.capacity;
    if (data.schedule) halaqah.schedule = data.schedule as any;
    if (data.description !== undefined) halaqah.description = data.description;

    // Handle Halaqah Completion / Archival Workflow
    if (data.status && data.status !== halaqah.status) {
      if (data.status === HalaqahStatus.COMPLETED) {
        // Archive enrolled students safely
        const enrolledStudents = await Student.find({ currentHalaqah: halaqah._id });
        for (const st of enrolledStudents) {
          st.previousHalaqat.push({
            halaqah: halaqah._id as any,
            joinedAt: st.enrollmentDate,
            leftAt: new Date(),
            reason: 'اكتمال وانتهاء الدورة القرآنية للحلقة',
          });
          st.currentHalaqah = undefined as any;
          await st.save();
        }
        halaqah.currentEnrolledCount = 0;
      }
      halaqah.status = data.status;
    }

    await halaqah.save();

    const updated = await Halaqah.findById(id)
      .populate('teacher', 'name email phone')
      .populate('supervisor', 'name email');

    res.json({
      success: true,
      message: 'تم تحديث بيانات الحلقة القرآنية بنجاح',
      data: {
        id: updated!._id.toString(),
        name: updated!.name,
        teacher: updated!.teacher,
        supervisor: updated!.supervisor,
        level: updated!.level,
        gender: updated!.gender,
        capacity: updated!.capacity,
        currentEnrolledCount: updated!.currentEnrolledCount,
        schedule: updated!.schedule,
        status: updated!.status,
        description: updated!.description,
      },
    });
  } catch (error) {
    console.error('[UpdateHalaqah Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تحديث بيانات الحلقة',
    });
  }
};

// 5. Delete Halaqah (Admin only)
export const deleteHalaqah = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const halaqah = await Halaqah.findById(id);

    if (!halaqah) {
      res.status(404).json({
        success: false,
        message: 'الحلقة القرآنية غير موجودة',
      });
      return;
    }

    if (halaqah.currentEnrolledCount > 0) {
      res.status(400).json({
        success: false,
        message: 'لا يمكن حذف الحلقة لوجود طلاب مسجلين بها حالياً. يمكنك تعطيل الحلقة بدلاً من حذفها.',
      });
      return;
    }

    await Halaqah.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'تم حذف الحلقة القرآنية بنجاح',
    });
  } catch (error) {
    console.error('[DeleteHalaqah Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء حذف الحلقة',
    });
  }
};

// 6. Get Teacher Assignments (Teacher to Halaqah 1:1 mapping)
export const getTeacherAssignments = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    const halaqahQuery: any = {
      status: { $ne: HalaqahStatus.COMPLETED },
      teacher: { $exists: true, $ne: null },
    };
    if (currentUserRole === UserRole.TEACHER) {
      halaqahQuery.teacher = currentUserId;
    }

    const activeHalaqat = await Halaqah.find(halaqahQuery).select('name teacher');

    const assignments: Record<string, { halaqahId: string; halaqahName: string }> = {};
    activeHalaqat.forEach((h) => {
      if (h.teacher) {
        const teacherIdStr = (h.teacher as any)._id
          ? (h.teacher as any)._id.toString()
          : h.teacher.toString();
        assignments[teacherIdStr] = {
          halaqahId: h._id.toString(),
          halaqahName: h.name,
        };
      }
    });

    res.json({
      success: true,
      data: assignments,
    });
  } catch (error) {
    console.error('[GetTeacherAssignments Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل جلب ارتباطات المعلمين بالحلقات',
    });
  }
};

// 7. Get Eligible Students For Halaqah (Strict Gender Match & Active Status)
export const getEligibleStudentsForHalaqah = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const halaqah = await Halaqah.findById(id);
    if (!halaqah) {
      res.status(404).json({ success: false, message: 'الحلقة القرآنية غير موجودة' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    // Enforce teacher isolation: Teacher can only inspect eligible students for their own halaqah
    if (currentUserRole === UserRole.TEACHER) {
      const teacherId = halaqah.teacher
        ? (halaqah.teacher as any)._id?.toString() || halaqah.teacher.toString()
        : '';
      if (teacherId !== currentUserId) {
        res.status(403).json({
          success: false,
          message: 'غير مصرح لك باستعراض الطلاب المؤهلين لحلقة تتبع معلماً آخر',
        });
        return;
      }
    }

    // STRICT GENDER MATCH:
    // Male halaqah -> ONLY MALE students
    // Female halaqah -> ONLY FEMALE students
    const targetGender = halaqah.gender || HalaqahGender.MALE;

    // Fetch students of matching gender who are either unassigned or from other halaqat (for transfer)
    // Security: NEVER project studentPin here to prevent credential theft
    const students = await Student.find({
      enrollmentStatus: EnrollmentStatus.ACTIVE,
      gender: targetGender,
      $or: [
        { currentHalaqah: { $exists: false } },
        { currentHalaqah: null },
        { currentHalaqah: { $ne: halaqah._id } },
      ],
    })
      .populate('user', 'name email phone')
      .populate('parent', 'name phone')
      .populate('currentHalaqah', 'name gender')
      .sort({ createdAt: -1 });

    const currentCount = await Student.countDocuments({
      currentHalaqah: halaqah._id,
      enrollmentStatus: EnrollmentStatus.ACTIVE,
    });
    const remainingSeats = Math.max(0, halaqah.capacity - currentCount);

    const halaqahData = {
      id: halaqah._id,
      name: halaqah.name,
      gender: halaqah.gender,
      capacity: halaqah.capacity,
      currentEnrolledCount: currentCount,
      remainingSeats,
    };

    res.json({
      success: true,
      data: {
        halaqah: halaqahData,
        students,
      },
    });
  } catch (error: any) {
    console.error('[GetEligibleStudentsForHalaqah Error]:', error);
    res.status(500).json({ success: false, message: 'فشل في جلب قائمة الطلاب المؤهلين' });
  }
};

// 8. Assign/Enroll Existing Students into Halaqah (Batch or Single)
const assignStudentsSchema = z.object({
  studentIds: z.array(z.string().min(1)).min(1, 'يرجى تحديد طالب واحد على الأقل للإلحاق بالحلقة'),
});

export const assignStudentsToHalaqah = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const parseResult = assignStudentsSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: 'البيانات غير صالحة',
        errors: parseResult.error.flatten().fieldErrors,
      });
      return;
    }

    const halaqah = await Halaqah.findById(id);
    if (!halaqah) {
      res.status(404).json({ success: false, message: 'الحلقة القرآنية غير موجودة' });
      return;
    }

    const { studentIds } = parseResult.data;

    // Recalculate true active count in DB
    const currentActiveCount = await Student.countDocuments({
      currentHalaqah: halaqah._id,
      enrollmentStatus: EnrollmentStatus.ACTIVE,
    });

    const remainingSeats = halaqah.capacity - currentActiveCount;
    if (studentIds.length > remainingSeats) {
      res.status(400).json({
        success: false,
        message: `لا يمكن إضافة ${studentIds.length} طلاب، المقاعد المتبقية في الحلقة هي ${remainingSeats} فقط (السعة: ${halaqah.capacity})`,
      });
      return;
    }

    // Verify all students exist and strictly match the halaqah gender
    const studentsToAssign = await Student.find({ _id: { $in: studentIds } }).populate('user', 'name');
    if (studentsToAssign.length !== studentIds.length) {
      res.status(404).json({ success: false, message: 'بعض الطلاب المحددين غير موجودين في النظام' });
      return;
    }

    const targetHalaqahGender = (halaqah.gender as string) || HalaqahGender.MALE;
    for (const student of studentsToAssign) {
      if ((student.gender as string) !== targetHalaqahGender) {
        const studentName = (student.user as any)?.name || 'طالب';
        res.status(400).json({
          success: false,
          message:
            targetHalaqahGender === HalaqahGender.MALE
              ? `لا يمكن إضافة الطالبة "${studentName}" إلى حلقة مخصصة للبنين`
              : `لا يمكن إضافة الطالب "${studentName}" إلى حلقة مخصصة للبنات`,
        });
        return;
      }
    }

    // Process assignment / transfer
    for (const student of studentsToAssign) {
      const oldHalaqahId = student.currentHalaqah ? student.currentHalaqah.toString() : '';
      if (oldHalaqahId && oldHalaqahId !== halaqah._id.toString()) {
        student.previousHalaqat.push({
          halaqah: student.currentHalaqah as any,
          joinedAt: student.enrollmentDate,
          leftAt: new Date(),
          reason: 'نقل وإلحاق بحلقة جديدة',
        });
        // Decrement old halaqah
        await Halaqah.findByIdAndUpdate(oldHalaqahId, { $inc: { currentEnrolledCount: -1 } });
      }

      student.currentHalaqah = halaqah._id as any;
      student.enrollmentStatus = EnrollmentStatus.ACTIVE;
      await student.save();
    }

    // Recalculate true halaqah enrolled count
    const updatedActiveCount = await Student.countDocuments({
      currentHalaqah: halaqah._id,
      enrollmentStatus: EnrollmentStatus.ACTIVE,
    });
    halaqah.currentEnrolledCount = updatedActiveCount;
    await halaqah.save();

    res.json({
      success: true,
      message: `تم إلحاق ${studentsToAssign.length} ${studentsToAssign.length === 1 ? 'طالب بنجاح' : 'طلاب بنجاح'} بالحلقة`,
      enrolledCount: updatedActiveCount,
    });
  } catch (error: any) {
    console.error('[AssignStudentsToHalaqah Error]:', error);
    res.status(500).json({ success: false, message: 'فشل إلحاق الطلاب بالحلقة' });
  }
};
