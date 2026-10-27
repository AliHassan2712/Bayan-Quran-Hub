import { Request, Response } from 'express';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { UserRole } from '../types/auth.js';
import { HalaqahStatus } from '../types/halaqah.js';
import { EnrollmentStatus, StudentQuranLevel } from '../types/student.js';

export const getDashboardStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === UserRole.TEACHER) {
      const myHalaqat = await Halaqah.find({ teacher: currentUserId });
      const myHalaqahIds = myHalaqat.map((h) => h._id);

      const [
        activeStudents,
        graduatedStudents,
        suspendedStudents,
        studentsList,
        recitationsCount,
      ] = await Promise.all([
        Student.countDocuments({ currentHalaqah: { $in: myHalaqahIds }, enrollmentStatus: EnrollmentStatus.ACTIVE }),
        Student.countDocuments({ currentHalaqah: { $in: myHalaqahIds }, enrollmentStatus: EnrollmentStatus.GRADUATED }),
        Student.countDocuments({ currentHalaqah: { $in: myHalaqahIds }, enrollmentStatus: EnrollmentStatus.SUSPENDED }),
        Student.find({ currentHalaqah: { $in: myHalaqahIds }, enrollmentStatus: EnrollmentStatus.ACTIVE })
          .select('currentLevel memorizedJuzCount'),
        RecitationSession.countDocuments({ teacher: currentUserId }),
      ]);

      const totalStudents = activeStudents + graduatedStudents + suspendedStudents;
      const totalHalaqat = myHalaqat.length;
      const activeHalaqat = myHalaqat.filter((h) => h.status === HalaqahStatus.ACTIVE).length;

      const totalCapacity = myHalaqat.reduce((acc, h) => acc + (h.capacity || 0), 0);
      const totalEnrolledInHalaqat = myHalaqat.reduce(
        (acc, h) => acc + (h.currentEnrolledCount || 0),
        0
      );
      const occupancyRate =
        totalCapacity > 0 ? Math.round((totalEnrolledInHalaqat / totalCapacity) * 100) : 0;

      // Memorization tiers for this teacher's students
      let khatmahCount = 0;
      let twentyPlusCount = 0;
      let tenToNineteenCount = 0;
      let beginnerCount = 0;

      studentsList.forEach((s) => {
        const juz = s.memorizedJuzCount || 0;
        if (juz >= 30 || s.currentLevel === StudentQuranLevel.KHATMAH || s.currentLevel === StudentQuranLevel.IJAZAH_SEEKER) {
          khatmahCount++;
        } else if (juz >= 20) {
          twentyPlusCount++;
        } else if (juz >= 10) {
          tenToNineteenCount++;
        } else {
          beginnerCount++;
        }
      });

      const activeTotal = activeStudents || 1;
      const memorizationTiers = [
        {
          label: 'الخاتمون لكتاب الله كاملاً (30 جزءاً / إجازة)',
          count: khatmahCount,
          percent: Math.round((khatmahCount / activeTotal) * 100),
          color: 'bg-bayan-gold',
        },
        {
          label: 'مرحلة 20 إلى 29 جزءاً',
          count: twentyPlusCount,
          percent: Math.round((twentyPlusCount / activeTotal) * 100),
          color: 'bg-bayan-olive',
        },
        {
          label: 'مرحلة 10 إلى 19 جزءاً',
          count: tenToNineteenCount,
          percent: Math.round((tenToNineteenCount / activeTotal) * 100),
          color: 'bg-emerald-600',
        },
        {
          label: 'مرحلة التأسيس وقصار السور (أقل من 10 أجزاء)',
          count: beginnerCount,
          percent: Math.round((beginnerCount / activeTotal) * 100),
          color: 'bg-slate-400',
        },
      ];

      const distinctParents = await Student.distinct('parent', { currentHalaqah: { $in: myHalaqahIds } });

      const topHalaqat = myHalaqat.map((h) => ({
        id: h._id.toString(),
        name: h.name,
        sheikh: (req as any).user?.name || 'أنت (المحفّظ)',
        level: h.level,
        studentsCount: h.currentEnrolledCount || 0,
        capacity: h.capacity,
        occupancyRate:
          h.capacity > 0 ? Math.round(((h.currentEnrolledCount || 0) / h.capacity) * 100) : 0,
      }));

      const stats = {
        overview: {
          totalStudents,
          activeStudents,
          graduatedStudents,
          suspendedStudents,
          totalHalaqat,
          activeHalaqat,
          totalCapacity,
          totalEnrolledInHalaqat,
          occupancyRate,
          totalTeachers: 1,
          availableTeachers: 0,
          totalParents: distinctParents.length,
          totalUsers: totalStudents + distinctParents.length + 1,
          recitationsCount,
        },
        memorizationTiers,
        topHalaqat,
      };

      res.json({
        success: true,
        data: stats,
      });
      return;
    }

    const [
      totalUsers,
      totalTeachers,
      totalParents,
      totalStudents,
      activeStudents,
      graduatedStudents,
      suspendedStudents,
      totalHalaqat,
      activeHalaqat,
      halaqatList,
      studentsList,
      recitationsCount,
    ] = await Promise.all([
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: UserRole.TEACHER, isActive: true }),
      User.countDocuments({ role: UserRole.PARENT, isActive: true }),
      Student.countDocuments(),
      Student.countDocuments({ enrollmentStatus: EnrollmentStatus.ACTIVE }),
      Student.countDocuments({ enrollmentStatus: EnrollmentStatus.GRADUATED }),
      Student.countDocuments({ enrollmentStatus: EnrollmentStatus.SUSPENDED }),
      Halaqah.countDocuments(),
      Halaqah.countDocuments({ status: HalaqahStatus.ACTIVE }),
      Halaqah.find({ status: HalaqahStatus.ACTIVE })
        .populate('teacher', 'name email phone')
        .sort({ currentEnrolledCount: -1 })
        .limit(5),
      Student.find({ enrollmentStatus: EnrollmentStatus.ACTIVE })
        .select('currentLevel memorizedJuzCount'),
      RecitationSession.countDocuments(),
    ]);

    // Compute total capacity and enrolled counts across all active halaqat
    const allActiveHalaqat = await Halaqah.find({ status: HalaqahStatus.ACTIVE }).select(
      'capacity currentEnrolledCount'
    );
    const totalCapacity = allActiveHalaqat.reduce((acc, h) => acc + (h.capacity || 0), 0);
    const totalEnrolledInHalaqat = allActiveHalaqat.reduce(
      (acc, h) => acc + (h.currentEnrolledCount || 0),
      0
    );
    const occupancyRate =
      totalCapacity > 0 ? Math.round((totalEnrolledInHalaqat / totalCapacity) * 100) : 0;

    // Teachers with halaqat assignment
    const teachersWithHalaqahCount = await Halaqah.distinct('teacher');
    const availableTeachers = Math.max(0, totalTeachers - teachersWithHalaqahCount.length);

    // Memorization tiers
    let khatmahCount = 0;
    let twentyPlusCount = 0;
    let tenToNineteenCount = 0;
    let beginnerCount = 0;

    studentsList.forEach((s) => {
      const juz = s.memorizedJuzCount || 0;
      if (juz >= 30 || s.currentLevel === StudentQuranLevel.KHATMAH || s.currentLevel === StudentQuranLevel.IJAZAH_SEEKER) {
        khatmahCount++;
      } else if (juz >= 20) {
        twentyPlusCount++;
      } else if (juz >= 10) {
        tenToNineteenCount++;
      } else {
        beginnerCount++;
      }
    });

    const activeTotal = activeStudents || 1;
    const memorizationTiers = [
      {
        label: 'الخاتمون لكتاب الله كاملاً (30 جزءاً / إجازة)',
        count: khatmahCount,
        percent: Math.round((khatmahCount / activeTotal) * 100),
        color: 'bg-bayan-gold',
      },
      {
        label: 'مرحلة 20 إلى 29 جزءاً',
        count: twentyPlusCount,
        percent: Math.round((twentyPlusCount / activeTotal) * 100),
        color: 'bg-bayan-olive',
      },
      {
        label: 'مرحلة 10 إلى 19 جزءاً',
        count: tenToNineteenCount,
        percent: Math.round((tenToNineteenCount / activeTotal) * 100),
        color: 'bg-emerald-600',
      },
      {
        label: 'مرحلة التأسيس وقصار السور (أقل من 10 أجزاء)',
        count: beginnerCount,
        percent: Math.round((beginnerCount / activeTotal) * 100),
        color: 'bg-slate-400',
      },
    ];

    // Top halaqat
    const topHalaqat = halaqatList.map((h) => ({
      id: h._id.toString(),
      name: h.name,
      sheikh: (h.teacher as any)?.name || 'غير محدد',
      level: h.level,
      studentsCount: h.currentEnrolledCount || 0,
      capacity: h.capacity,
      occupancyRate:
        h.capacity > 0 ? Math.round(((h.currentEnrolledCount || 0) / h.capacity) * 100) : 0,
    }));

    const stats = {
      overview: {
        totalStudents,
        activeStudents,
        graduatedStudents,
        suspendedStudents,
        totalHalaqat,
        activeHalaqat,
        totalCapacity,
        totalEnrolledInHalaqat,
        occupancyRate,
        totalTeachers,
        availableTeachers,
        totalParents,
        totalUsers,
        recitationsCount,
      },
      memorizationTiers,
      topHalaqat,
    };

    res.json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    console.error('[Dashboard Stats Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب إحصائيات لوحة التحكم',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
