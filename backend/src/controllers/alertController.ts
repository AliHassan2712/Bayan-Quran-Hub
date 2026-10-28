import { Request, Response } from 'express';
import mongoosePackage from 'mongoose';
const { Types } = mongoosePackage;
import { PerformanceAlert } from '../models/PerformanceAlert.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import { earlyWarningEngine } from '../services/earlyWarningEngine.js';
import { AlertStatus, AlertSeverity, AlertType } from '../types/alert.js';

/**
 * 1. GET /api/alerts
 * List performance alerts with flexible filtering and pagination
 */
export const getAlerts = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      halaqahId,
      studentId,
      severity,
      type,
      status = 'OPEN',
      page = 1,
      limit = 20,
    } = req.query;

    const query: any = {};

    if (status && status !== 'ALL') {
      if (status === 'ACTIVE') {
        query.status = { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] };
      } else {
        query.status = status;
      }
    }

    if (halaqahId && Types.ObjectId.isValid(halaqahId as string)) {
      query.halaqah = halaqahId;
    }

    if (studentId && Types.ObjectId.isValid(studentId as string)) {
      query.student = studentId;
    }

    if (severity && severity !== 'ALL') {
      query.severity = severity;
    }

    if (type && type !== 'ALL') {
      query.type = type;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === 'TEACHER') {
      const myHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const myHalaqahIds = myHalaqat.map((h) => h._id.toString());
      if (query.halaqah) {
        if (!myHalaqahIds.includes(query.halaqah.toString())) {
          query.halaqah = { $in: [] };
        }
      } else {
        query.halaqah = { $in: myHalaqahIds };
      }
    }

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [alerts, total] = await Promise.all([
      PerformanceAlert.find(query)
        .sort({ severityWeight: 1, createdAt: -1 }) // Sort critical first, then recent
        .skip(skip)
        .limit(limitNum)
        .populate({
          path: 'student',
          populate: { path: 'user', select: 'name email phone' },
        })
        .populate('halaqah', 'name level')
        .populate('teacher', 'name email')
        .populate('resolvedBy', 'name')
        .populate('acknowledgedBy', 'name'),
      PerformanceAlert.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        alerts,
        pagination: {
          totalItems: total,
          currentPage: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1,
          hasNextPage: pageNum < (Math.ceil(total / limitNum) || 1),
          hasPrevPage: pageNum > 1,
        },
      },
    });
  } catch (error: any) {
    console.error('[Get Alerts Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع تنبيهات التعثر الأكاديمي',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2. GET /api/alerts/stats
 * Overview KPIs for dashboard and top banners
 */
export const getAlertsStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const { halaqahId } = req.query;
    const filter: any = {};
    if (halaqahId && Types.ObjectId.isValid(halaqahId as string)) {
      filter.halaqah = halaqahId;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === 'TEACHER') {
      const myHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const myHalaqahIds = myHalaqat.map((h) => h._id.toString());
      if (filter.halaqah) {
        if (!myHalaqahIds.includes(filter.halaqah.toString())) {
          filter.halaqah = { $in: [] };
        }
      } else {
        filter.halaqah = { $in: myHalaqahIds };
      }
    }

    const [
      totalActive,
      criticalCount,
      highCount,
      mediumCount,
      resolvedCount,
    ] = await Promise.all([
      PerformanceAlert.countDocuments({
        ...filter,
        status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
      }),
      PerformanceAlert.countDocuments({
        ...filter,
        severity: AlertSeverity.CRITICAL,
        status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
      }),
      PerformanceAlert.countDocuments({
        ...filter,
        severity: AlertSeverity.HIGH,
        status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
      }),
      PerformanceAlert.countDocuments({
        ...filter,
        severity: AlertSeverity.MEDIUM,
        status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
      }),
      PerformanceAlert.countDocuments({
        ...filter,
        status: AlertStatus.RESOLVED,
      }),
    ]);

    res.json({
      success: true,
      data: {
        totalActive,
        criticalCount,
        highCount,
        mediumCount,
        resolvedCount,
      },
    });
  } catch (error: any) {
    console.error('[Get Alerts Stats Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع إحصائيات التنبيهات',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 3. GET /api/alerts/student/:studentId
 * Get active alerts for a single student (for student dossier)
 */
export const getStudentAlerts = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.params.studentId as string;

    if (!Types.ObjectId.isValid(studentId)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    const studentDoc = await Student.findById(studentId);
    if (!studentDoc) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على سجل الطالب' });
      return;
    }

    if (currentUserRole === 'PARENT') {
      if (studentDoc.parent?.toString() !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على تنبيهات طالب ليس تحت ولايتك' });
        return;
      }
    } else if (currentUserRole === 'STUDENT') {
      if (studentDoc.user?.toString() !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على تنبيهات طالب آخر' });
        return;
      }
    } else if (currentUserRole === 'TEACHER') {
      const myHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const myHalaqahIds = myHalaqat.map((h) => h._id.toString());
      if (!studentDoc.currentHalaqah || !myHalaqahIds.includes(studentDoc.currentHalaqah.toString())) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بالاطلاع على تنبيهات طالب خارج حلقتك' });
        return;
      }
    }

    const alerts = await PerformanceAlert.find({
      student: studentId,
      status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
    })
      .sort({ severityWeight: 1, createdAt: -1 })
      .populate('halaqah', 'name')
      .populate('teacher', 'name');

    res.json({
      success: true,
      data: alerts,
    });
  } catch (error: any) {
    console.error('[Get Student Alerts Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع تنبيهات الطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 4. POST /api/alerts/scan/halaqah/:halaqahId
 * Trigger early warning engine scan for all students in a halaqah
 */
export const scanHalaqahAlerts = async (req: Request, res: Response): Promise<void> => {
  try {
    const halaqahId = req.params.halaqahId as string;

    if (!Types.ObjectId.isValid(halaqahId)) {
      res.status(400).json({ success: false, message: 'معرف الحلقة غير صالح' });
      return;
    }

    const halaqah = await Halaqah.findById(halaqahId);
    if (!halaqah) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على الحلقة القرآنية' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === 'TEACHER') {
      if (halaqah.teacher?.toString() !== currentUserId) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بفحص تنبيهات حلقة معلم آخر' });
        return;
      }
    }

    const scanResults = await earlyWarningEngine.scanHalaqah(halaqahId);
    const totalNewAlerts = scanResults.reduce((acc, r) => acc + r.alertsCreated, 0);

    res.json({
      success: true,
      message: `تم فحص جميع طلاب الحلقة بنجاح ورصد ${totalNewAlerts} تنبيهات جديدة تتطلب التدخل`,
      data: {
        totalScannedStudents: scanResults.length,
        totalNewAlerts,
        results: scanResults,
      },
    });
  } catch (error: any) {
    console.error('[Scan Halaqah Alerts Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل فحص إنذارات الحلقة',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 5. POST /api/alerts/scan/student/:studentId
 * Trigger early warning scan for a single student
 */
export const scanStudentAlerts = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.params.studentId as string;

    if (!Types.ObjectId.isValid(studentId)) {
      res.status(400).json({ success: false, message: 'معرف الطالب غير صالح' });
      return;
    }

    const studentDoc = await Student.findById(studentId);
    if (!studentDoc) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على سجل الطالب' });
      return;
    }

    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString();
    const currentUserRole = (req as any).user?.role;

    if (currentUserRole === 'TEACHER') {
      const myHalaqat = await Halaqah.find({ teacher: currentUserId }).select('_id');
      const myHalaqahIds = myHalaqat.map((h) => h._id.toString());
      if (!studentDoc.currentHalaqah || !myHalaqahIds.includes(studentDoc.currentHalaqah.toString())) {
        res.status(403).json({ success: false, message: 'غير مصرح لك بفحص تنبيهات طالب خارج حلقتك' });
        return;
      }
    }

    const newAlerts = await earlyWarningEngine.scanStudent(studentId);

    res.json({
      success: true,
      message:
        newAlerts.length > 0
          ? `تم رصد ${newAlerts.length} إنذارات أكاديمية تتطلب تدخلاً علاجياً`
          : 'لا توجد مؤشرات تعثر أو تنبيهات جديدة لهذا الطالب، الأداء مستقر',
      data: newAlerts,
    });
  } catch (error: any) {
    console.error('[Scan Student Alerts Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل فحص إنذارات الطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 6. PATCH /api/alerts/:id/status
 * Acknowledge, Resolve with remediation notes, or Dismiss alert
 */
export const updateAlertStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const alertId = req.params.id as string;
    const currentUserId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    const currentUserRole = (req as any).user?.role;

    const { status, resolutionNotes } = req.body;

    if (!Types.ObjectId.isValid(alertId)) {
      res.status(400).json({ success: false, message: 'معرف التنبيه غير صالح' });
      return;
    }

    if (!Object.values(AlertStatus).includes(status)) {
      res.status(400).json({ success: false, message: 'حالة التنبيه غير صالحة' });
      return;
    }

    if (status === AlertStatus.RESOLVED && (!resolutionNotes || resolutionNotes.trim() === '')) {
      res.status(400).json({
        success: false,
        message: 'يجب توثيق الإجراء العلاجي وملاحظات المعالجة لإغلاق التنبيه',
      });
      return;
    }

    const alert = await PerformanceAlert.findById(alertId);
    if (!alert) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على التنبيه المطلوب' });
      return;
    }

    if (currentUserRole === 'TEACHER') {
      const isAlertTeacher = alert.teacher?.toString() === currentUserId;
      if (!isAlertTeacher) {
        const halaqah = await Halaqah.findById(alert.halaqah).select('teacher');
        if (!halaqah || halaqah.teacher?.toString() !== currentUserId) {
          res.status(403).json({ success: false, message: 'غير مصرح لك بتحديث حالة تنبيه لحلقة معلم آخر' });
          return;
        }
      }
    }

    alert.status = status;

    if (status === AlertStatus.RESOLVED) {
      alert.resolutionNotes = (resolutionNotes || '').trim();
      alert.resolvedBy = currentUserId;
      alert.resolvedAt = new Date();
    } else if (status === AlertStatus.ACKNOWLEDGED || status === AlertStatus.IN_PROGRESS) {
      alert.acknowledgedBy = currentUserId;
      alert.acknowledgedAt = new Date();
    }

    await alert.save();

    const populated = await PerformanceAlert.findById(alert._id)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email phone' },
      })
      .populate('halaqah', 'name')
      .populate('teacher', 'name')
      .populate('resolvedBy', 'name')
      .populate('acknowledgedBy', 'name');

    res.json({
      success: true,
      message:
        status === AlertStatus.RESOLVED
          ? 'تم توثيق الإجراء العلاجي وإغلاق التنبيه بنجاح'
          : 'تم تحديث حالة التنبيه بنجاح',
      data: populated,
    });
  } catch (error: any) {
    console.error('[Update Alert Status Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث حالة التنبيه',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
