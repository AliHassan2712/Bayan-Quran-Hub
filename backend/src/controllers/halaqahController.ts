import { Request, Response } from 'express';
import { z } from 'zod';
import { Halaqah } from '../models/Halaqah.js';
import { User } from '../models/User.js';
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
  level: z.nativeEnum(HalaqahLevel, { errorMap: () => ({ message: 'المستوى المحدد غير صالح' }) }).default(HalaqahLevel.INTERMEDIATE),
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
    if (teacherId && typeof teacherId === 'string' && teacherId.trim() !== '') {
      filter.teacher = teacherId;
    }

    // Compute quick metrics concurrently
    const [totalHalaqat, activeHalaqat, halaqatByLevel] = await Promise.all([
      Halaqah.countDocuments(),
      Halaqah.countDocuments({ status: HalaqahStatus.ACTIVE }),
      Halaqah.aggregate([{ $group: { _id: '$level', count: { $sum: 1 } } }]),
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
      status: { $ne: HalaqahStatus.COMPLETED },
    });
    if (existingHalaqahWithTeacher) {
      res.status(400).json({
        success: false,
        message: `الشيخ ${teacher.name} مفرّغ بالفعل لـ "${existingHalaqahWithTeacher.name}"، ولا يمكن تعيين المحفّظ لأكثر من حلقة واحدة.`,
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
        status: { $ne: HalaqahStatus.COMPLETED },
      });
      if (existingHalaqahWithTeacher) {
        res.status(400).json({
          success: false,
          message: `الشيخ ${teacher.name} مفرّغ بالفعل لـ "${existingHalaqahWithTeacher.name}"، ولا يمكن تعيين المحفّظ لأكثر من حلقة واحدة.`,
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
    if (data.status) halaqah.status = data.status;
    if (data.description !== undefined) halaqah.description = data.description;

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
    const activeHalaqat = await Halaqah.find({
      status: { $ne: HalaqahStatus.COMPLETED },
      teacher: { $exists: true, $ne: null },
    }).select('name teacher');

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
