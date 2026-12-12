import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { JWTPayload, UserRole, AuthenticatedUser } from '../types/auth.js';
import { envConfig } from '../config/env.js';

// توسيع كائن الطلب في Express لتضمين بيانات المستخدم المصادق عليه
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * وسيط المصادقة المركزي (Authentication Middleware)
 * يتحقق من صلاحية رمز JWT سواء في ترويسة Authorization أو في كوكي HttpOnly (bayan_token)،
 * ويطابق حالة الحساب والدور ونسخة الجلسة (tokenVersion) لضمان أمان الجلسات.
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    // 1. فحص ترويسة التفويض: Bearer <token>
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    // 2. فحص ملف تعريف الارتباط الآمن HttpOnly: bayan_token
    if (!token && req.headers.cookie) {
      const match = req.headers.cookie.match(/(?:^|;\s*)bayan_token=([^;]+)/);
      if (match) {
        token = decodeURIComponent(match[1]);
      }
    }

    if (!token) {
      res.status(401).json({
        success: false,
        code: 'NO_SESSION',
        message: 'يجب تسجيل الدخول للوصول إلى هذا الإجراء',
      });
      return;
    }

    // فك التشفير والتحقق من التوقيع باستخدام خوارزمية HS256 المعتمدة فقط
    const decoded = jwt.verify(token, envConfig.jwtSecret, { algorithms: ['HS256'] }) as JWTPayload;

    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      res.status(401).json({
        success: false,
        code: 'ACCOUNT_DISABLED',
        message: 'الحساب غير موجود أو تم تعطيله',
      });
      return;
    }

    // إبطال الجلسة إذا لم يعد دور الرمز المميز مطابقًا لدور المستخدم الحالي
    // (مثل قيام المدير بتغيير الصلاحيات) — سبب محدد لرسالة واضحة.
    if (decoded.role !== undefined && decoded.role !== user.role) {
      res.status(401).json({
        success: false,
        code: 'ROLE_CHANGED',
        message: 'تم تحديث صلاحياتك، يرجى تسجيل الدخول من جديد لتطبيقها',
      });
      return;
    }

    // إبطال الجلسة إذا لم يطابق tokenVersion حالة المستخدم الحالية (مثل إعادة تعيين كلمة المرور).
    // القيم المفقودة تُطبع إلى 0، لذا تنتهي صلاحية الرموز القديمة فور أي ترقية للنسخة.
    if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      res.status(401).json({
        success: false,
        code: 'SESSION_INVALIDATED',
        message: 'انتهت صلاحية هذه الجلسة بسبب تغيير بيانات الحساب، يرجى تسجيل الدخول مجدداً',
      });
      return;
    }

    // للمحفّظ: إرفاق معرف واسم حلقته النشطة تلقائياً لعزل بياناته وتسهيل التصفية
    let teacherHalaqahInfo: { halaqahId?: string; halaqahName?: string } = {};
    if (user.role === UserRole.TEACHER) {
      const myHalaqah = await Halaqah.findOne({
        teacher: user._id,
        status: { $ne: 'COMPLETED' },
      }).select('_id name');
      if (myHalaqah) {
        teacherHalaqahInfo = {
          halaqahId: myHalaqah._id.toString(),
          halaqahName: myHalaqah.name,
        };
      }
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword,
      ...teacherHalaqahInfo,
    };

    next();
  } catch {
    res.status(401).json({
      success: false,
      code: 'SESSION_INVALID',
      message: 'رمز التحقق غير صالح أو منتهي الصلاحية',
    });
  }
};

/**
 * وسيط التحقق من الصلاحيات والأدوار (Role-Based Access Control)
 * يمنع تنفيذ المسار ما لم يكن دور المستخدم ضمن الأدوار المصرح لها.
 */
export const authorizeRoles = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'يجب تسجيل الدخول أولاً',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: 'غير مصرح لك بالوصول إلى هذا القسم أو تنفيذ هذا الإجراء',
      });
      return;
    }

    next();
  };
};
