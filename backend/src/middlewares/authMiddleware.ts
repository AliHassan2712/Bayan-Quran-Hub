import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { JWTPayload, UserRole, AuthenticatedUser } from '../types/auth.js';
import { envConfig } from '../config/env.js';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    // 1. Check Authorization header: Bearer <token>
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    // 2. Check HttpOnly cookie: bayan_token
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

    // Invalidate session if the token's role no longer matches the user's
    // current role (e.g. admin changed it) — distinct reason for a distinct message.
    if (decoded.role !== undefined && decoded.role !== user.role) {
      res.status(401).json({
        success: false,
        code: 'ROLE_CHANGED',
        message: 'تم تحديث صلاحياتك، يرجى تسجيل الدخول من جديد لتطبيقها',
      });
      return;
    }

    // Invalidate session if tokenVersion does not match current user state (e.g. password reset).
    // Missing claims normalize to 0, so even pre-versioning tokens die after any bump.
    if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      res.status(401).json({
        success: false,
        code: 'SESSION_INVALIDATED',
        message: 'انتهت صلاحية هذه الجلسة بسبب تغيير بيانات الحساب، يرجى تسجيل الدخول مجدداً',
      });
      return;
    }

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
  } catch (error) {
    res.status(401).json({
      success: false,
      code: 'SESSION_INVALID',
      message: 'رمز التحقق غير صالح أو منتهي الصلاحية',
    });
  }
};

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
