import { Request, Response } from 'express';
import mongoose, { Types } from 'mongoose';
import { Notification } from '../models/Notification.js';
import { NotificationType } from '../types/notification.js';
import { UserRole } from '../types/auth.js';
import { Student } from '../models/Student.js';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';

/**
 * Utility helper to dispatch notifications from any service/controller
 */
export const dispatchNotification = async (params: {
  recipient?: string | Types.ObjectId;
  targetRole?: UserRole;
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
  metadata?: Record<string, any>;
}): Promise<void> => {
  try {
    await Notification.create({
      recipient: params.recipient ? new Types.ObjectId(params.recipient) : null,
      targetRole: params.targetRole || null,
      title: params.title,
      message: params.message,
      type: params.type,
      link: params.link || '',
      metadata: params.metadata || {},
      isRead: false,
      readBy: [],
    });
  } catch (err) {
    console.error('[Dispatch Notification Error]:', err);
  }
};

/**
 * 1. GET /api/notifications
 * Retrieve latest notifications for the authenticated user/role with unread count
 */
export const getNotifications = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;
    const userRole = (req as any).user?.role as UserRole;

    if (!userId) {
      res.status(401).json({ success: false, message: 'غير مصرح بالدخول' });
      return;
    }

    const userObjectId = new Types.ObjectId(userId);

    // Query notifications relevant to this specific user or their role
    const query = {
      $or: [
        { recipient: userObjectId },
        { targetRole: userRole },
        ...(userRole === UserRole.ADMIN ? [{ targetRole: { $exists: true } }] : []),
      ],
    };

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();

    // Map and calculate read status for the specific user
    const formatted = notifications.map((n) => {
      const isRead =
        (n.recipient && n.recipient.toString() === userId && n.isRead) ||
        (n.readBy && n.readBy.some((r: any) => r.toString() === userId));

      return {
        ...n,
        id: n._id.toString(),
        isRead: Boolean(isRead),
      };
    });

    const unreadCount = formatted.filter((n) => !n.isRead).length;

    res.json({
      success: true,
      data: {
        notifications: formatted,
        unreadCount,
      },
    });
  } catch (error: any) {
    console.error('[Get Notifications Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع قائمة الإشعارات',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 2. PATCH /api/notifications/:id/read
 * Mark a single notification as read by this user
 */
export const markNotificationAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;

    const id = req.params.id as string;

    if (!id || !Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'معرّف الإشعار غير صالح' });
      return;
    }

    const notification = await Notification.findById(id);
    if (!notification) {
      res.status(404).json({ success: false, message: 'الإشعار غير موجود' });
      return;
    }

    const userObjectId = new Types.ObjectId(userId);
    const userRole = (req as any).user?.role as UserRole;

    if (notification.recipient) {
      if (notification.recipient.toString() !== userId) {
        if (!notification.targetRole || (notification.targetRole !== userRole && userRole !== UserRole.ADMIN)) {
          res.status(403).json({ success: false, message: 'غير مصرح بتعديل حالة إشعار خاص بمستخدم آخر' });
          return;
        }
      }
      notification.isRead = true;
    } else {
      if (notification.targetRole && notification.targetRole !== userRole && userRole !== UserRole.ADMIN) {
        res.status(403).json({ success: false, message: 'غير مصرح بتعديل حالة إشعار موجه لدور آخر' });
        return;
      }
      if (!notification.readBy.some((r) => r.toString() === userId)) {
        notification.readBy.push(userObjectId);
      }
    }

    await notification.save();

    res.json({
      success: true,
      message: 'تم تحديد الإشعار كمقروء',
    });
  } catch (error: any) {
    console.error('[Mark Notification Read Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث حالة الإشعار',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 3. PATCH /api/notifications/read-all
 * Mark all notifications for this user as read
 */
export const markAllNotificationsAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId =
      (req as any).user?.id ||
      (req as any).user?._id?.toString() ||
      (req as any).user?.userId;
    const userRole = (req as any).user?.role as UserRole;

    const userObjectId = new Types.ObjectId(userId);

    // 1. Mark directly targeted notifications as read
    await Notification.updateMany(
      { recipient: userObjectId, isRead: false },
      { $set: { isRead: true } }
    );

    // 2. Add user to readBy in role-based notifications
    await Notification.updateMany(
      {
        targetRole: userRole,
        readBy: { $ne: userObjectId },
      },
      {
        $addToSet: { readBy: userObjectId },
      }
    );

    res.json({
      success: true,
      message: 'تم تحديد جميع الإشعارات كمقروءة بنجاح',
    });
  } catch (error: any) {
    console.error('[Mark All Read Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث جميع الإشعارات',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 4. POST /api/notifications/send
 * Dispatch custom notification from staff (Admin, Supervisor, Teacher, Accountant, Registrar)
 * to Student, Parent, or Administration
 */
export const sendCustomNotification = async (req: Request, res: Response): Promise<void> => {
  try {
    const sender = (req as any).user;
    if (!sender) {
      res.status(401).json({ success: false, message: 'غير مصرح بالدخول' });
      return;
    }

    const allowedRoles = [
      UserRole.ADMIN,
      UserRole.SUPERVISOR,
      UserRole.TEACHER,
      UserRole.ACCOUNTANT,
      UserRole.REGISTRAR,
    ];

    if (!allowedRoles.includes(sender.role)) {
      res.status(403).json({
        success: false,
        message: 'غير مصرح لرتبتك بإرسال إشعارات مخصصة',
      });
      return;
    }

    const { targetType, recipientId, title, message, type, link } = req.body;

    if (!title || !title.trim() || !message || !message.trim()) {
      res.status(400).json({
        success: false,
        message: 'عنوان الإشعار ونصه مطلوبان',
      });
      return;
    }

    if (title.trim().length > 200) {
      res.status(400).json({
        success: false,
        message: 'عنوان الإشعار يجب ألا يتجاوز 200 حرف',
      });
      return;
    }

    if (message.trim().length > 2000) {
      res.status(400).json({
        success: false,
        message: 'نص الإشعار يجب ألا يتجاوز 2000 حرف',
      });
      return;
    }

    let cleanLink = '';
    if (link && typeof link === 'string') {
      const trimmed = link.trim();
      if (trimmed !== '') {
        if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
          res.status(400).json({
            success: false,
            message: 'الرابط المرفق يجب أن يكون مساراً داخلياً آمناً يبدأ بـ /',
          });
          return;
        }
        cleanLink = trimmed;
      }
    }

    const notifType =
      type && Object.values(NotificationType).includes(type)
        ? (type as NotificationType)
        : NotificationType.SYSTEM;

    const senderMeta = {
      senderId: sender.id,
      senderName: sender.name,
      senderRole: sender.role,
      sentAt: new Date(),
    };

    const createdNotifications = [];

    if (targetType === 'ADMINISTRATION') {
      // Notify Admin and Supervisor roles
      const notif = await Notification.create({
        targetRole: UserRole.ADMIN,
        title: `[رسالة من ${sender.name}]: ${title.trim()}`,
        message: message.trim(),
        type: notifType,
        link: cleanLink,
        metadata: { ...senderMeta, target: 'ADMINISTRATION' },
        isRead: false,
        readBy: [],
      });
      createdNotifications.push(notif);
    } else if (targetType === 'STUDENT') {
      if (!recipientId) {
        res.status(400).json({ success: false, message: 'يجب تحديد الطالب المستهدف' });
        return;
      }
      let targetUser = await User.findById(recipientId);
      let studentDoc = null;
      if (!targetUser) {
        studentDoc = await Student.findById(recipientId);
        if (studentDoc && studentDoc.user) {
          targetUser = await User.findById(studentDoc.user);
        }
      } else {
        studentDoc = await Student.findOne({ user: targetUser._id });
      }

      if (!targetUser) {
        res.status(404).json({ success: false, message: 'لم يتم العثور على حساب الطالب' });
        return;
      }

      if (sender.role === UserRole.TEACHER) {
        const myHalaqat = await Halaqah.find({ teacher: sender.id }).select('_id');
        const myHalaqahIds = myHalaqat.map((h) => h._id.toString());
        if (!studentDoc || !studentDoc.currentHalaqah || !myHalaqahIds.includes(studentDoc.currentHalaqah.toString())) {
          res.status(403).json({
            success: false,
            message: 'غير مصرح بإرسال إشعار لطالب خارج حلقاتك',
          });
          return;
        }
      }

      const notif = await Notification.create({
        recipient: targetUser._id,
        title: title.trim(),
        message: message.trim(),
        type: notifType,
        link: cleanLink,
        metadata: { ...senderMeta, target: 'STUDENT', studentName: targetUser.name },
        isRead: false,
        readBy: [],
      });
      createdNotifications.push(notif);
    } else if (targetType === 'PARENT') {
      if (!recipientId) {
        res.status(400).json({ success: false, message: 'يجب تحديد ولي الأمر المستهدف' });
        return;
      }
      let targetUser = await User.findById(recipientId);
      if (!targetUser) {
        const studentDoc = await Student.findById(recipientId).populate('parent');
        if (studentDoc && studentDoc.parent) {
          targetUser = studentDoc.parent as any;
        }
      }

      if (!targetUser) {
        res.status(404).json({ success: false, message: 'لم يتم العثور على حساب ولي الأمر' });
        return;
      }

      if (sender.role === UserRole.TEACHER) {
        const myHalaqat = await Halaqah.find({ teacher: sender.id }).select('_id');
        const myHalaqahIds = myHalaqat.map((h) => h._id);
        const parentChildUserIds = (await User.find({ parent: targetUser._id }).select('_id')).map(u => u._id);
        const parentChildInHalaqah = await Student.findOne({
          currentHalaqah: { $in: myHalaqahIds },
          $or: [
            { parent: targetUser._id },
            { user: { $in: parentChildUserIds } },
          ],
        });
        if (!parentChildInHalaqah) {
          res.status(403).json({
            success: false,
            message: 'غير مصرح بإرسال إشعار لولي أمر ليس لديه أبناء في حلقاتك',
          });
          return;
        }
      }

      const notif = await Notification.create({
        recipient: targetUser._id,
        title: title.trim(),
        message: message.trim(),
        type: notifType,
        link: cleanLink,
        metadata: { ...senderMeta, target: 'PARENT', parentName: targetUser.name },
        isRead: false,
        readBy: [],
      });
      createdNotifications.push(notif);
    } else {
      res.status(400).json({
        success: false,
        message: 'نوع الوجهة غير صالح (يجب أن يكون STUDENT أو PARENT أو ADMINISTRATION)',
      });
      return;
    }

    res.json({
      success: true,
      message: 'تم إرسال وتوجيه الإشعار بنجاح',
      data: createdNotifications,
    });
  } catch (error: any) {
    console.error('[Send Custom Notification Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في إرسال الإشعار',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

