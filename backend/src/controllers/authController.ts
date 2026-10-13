import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { UserRole } from '../types/auth.js';

// Input Validation Schemas
const loginSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  password: z.string().min(6, 'كلمة المرور يجب أن لا تقل عن 6 أحرف'),
});

const createUserSchema = z.object({
  name: z.string().min(3, 'الاسم يجب أن لا يقل عن 3 أحرف'),
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  password: z.string().min(6, 'كلمة المرور يجب أن لا تقل عن 6 أحرف'),
  role: z.nativeEnum(UserRole, { errorMap: () => ({ message: 'الدور المحدد غير صالح' }) }),
  phone: z.string().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'كلمة المرور الحالية مطلوبة'),
  newPassword: z.string().min(6, 'كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صحيح'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'رمز استعادة كلمة المرور مطلوب'),
  newPassword: z.string().min(6, 'كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف'),
});

const adminResetPasswordSchema = z.object({
  newPassword: z.string().min(6, 'كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف'),
});

// Helper to sign JWT
const generateToken = (userId: string, role: UserRole, email: string): string => {
  const secret = process.env.JWT_SECRET || 'bayan_quran_hub_super_secret_jwt_key_2026_itqan_security';
  const expiresIn: any = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ userId, role, email }, secret, { expiresIn });
};

// 1. Login Controller
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: parseResult.error.errors[0].message,
      });
      return;
    }

    const { email, password } = parseResult.data;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: 'تم تعطيل هذا الحساب، يرجى مراجعة إدارة المركز',
      });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
      });
      return;
    }

    const token = generateToken(user._id.toString(), user.role, user.email);

    // Set HttpOnly Cookie for security
    res.cookie('bayan_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });

    res.json({
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      data: {
        token,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          isActive: user.isActive,
        },
      },
    });
  } catch (error: any) {
    console.error('[Login Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ في الخادم أثناء تسجيل الدخول',
    });
  }
};

// 2. Get Current User (GetMe)
export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json({
      success: true,
      data: req.user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب بيانات المستخدم',
    });
  }
};

// 3. Create User (Admin & Registrar only)
export const createUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = createUserSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: parseResult.error.errors[0].message,
      });
      return;
    }

    const { name, email, password, role, phone } = parseResult.data;

    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(409).json({
        success: false,
        message: 'البريد الإلكتروني مسجل بالفعل لمستخدم آخر',
      });
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role,
      phone,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'تم إنشاء المستخدم بنجاح',
      data: {
        id: newUser._id.toString(),
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        phone: newUser.phone,
        isActive: newUser.isActive,
      },
    });
  } catch (error) {
    console.error('[CreateUser Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إنشاء المستخدم',
    });
  }
};

// 4. List Users with Filters
export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { role, search, isActive } = req.query;
    const filter: any = {};

    if (role && Object.values(UserRole).includes(role as UserRole)) {
      filter.role = role;
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    if (search && typeof search === 'string') {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: users.map((u) => ({
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        role: u.role,
        phone: u.phone,
        isActive: u.isActive,
        createdAt: u.createdAt,
      })),
    });
  } catch (error) {
    console.error('[GetUsers Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب قائمة المستخدمين',
    });
  }
};

// 5. Toggle User Active Status (Admin only)
export const toggleUserStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود',
      });
      return;
    }

    // Prevent deactivating own account
    if (req.user?.id === user._id.toString()) {
      res.status(400).json({
        success: false,
        message: 'لا يمكنك تعطيل حسابك الخاص',
      });
      return;
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: user.isActive ? 'تم تفعيل الحساب بنجاح' : 'تم تعطيل الحساب بنجاح',
      data: {
        id: user._id.toString(),
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error('[ToggleStatus Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تعديل حالة الحساب',
    });
  }
};

// 6. Change Password (Self)
export const changePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = changePasswordSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: parseResult.error.errors[0].message,
      });
      return;
    }

    const { currentPassword, newPassword } = parseResult.data;
    const user = await User.findById(req.user?.id);

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود',
      });
      return;
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      res.status(400).json({
        success: false,
        message: 'كلمة المرور الحالية غير صحيحة',
      });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({
      success: true,
      message: 'تم تغيير كلمة المرور بنجاح',
    });
  } catch (error) {
    console.error('[ChangePassword Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تغيير كلمة المرور',
    });
  }
};

// 7. Logout (Clears HttpOnly Cookie)
export const logout = async (_req: Request, res: Response): Promise<void> => {
  res.clearCookie('bayan_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
  res.json({
    success: true,
    message: 'تم تسجيل الخروج بنجاح',
  });
};

// 8. Forgot Password (Request Reset Token)
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = forgotPasswordSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: parseResult.error.errors[0].message,
      });
      return;
    }

    const { email } = parseResult.data;
    const user = await User.findOne({ email: email.toLowerCase() });

    // For security, always respond with generic success message so emails can't be enumerated
    if (!user) {
      res.json({
        success: true,
        message: 'إذا كان البريد الإلكتروني مسجلاً، فقد تم إرسال تعليمات استعادة كلمة المرور',
      });
      return;
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry
    await user.save();

    res.json({
      success: true,
      message: 'إذا كان البريد الإلكتروني مسجلاً، فقد تم إرسال تعليمات استعادة كلمة المرور',
      // In development mode, provide token for easy testing
      ...(process.env.NODE_ENV !== 'production' ? { debugResetToken: resetToken } : {}),
    });
  } catch (error) {
    console.error('[ForgotPassword Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء طلب استعادة كلمة المرور',
    });
  }
};

// 9. Reset Password (Using Token)
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = resetPasswordSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: parseResult.error.errors[0].message,
      });
      return;
    }

    const { token, newPassword } = parseResult.data;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      res.status(400).json({
        success: false,
        message: 'رمز استعادة كلمة المرور غير صالح أو منتهي الصلاحية',
      });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'تم إعادة تعيين كلمة المرور بنجاح، يمكنك الآن تسجيل الدخول',
    });
  } catch (error) {
    console.error('[ResetPassword Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إعادة تعيين كلمة المرور',
    });
  }
};

// 10. Admin Reset User Password
export const adminResetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const parseResult = adminResetPasswordSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: parseResult.error.errors[0].message,
      });
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود',
      });
      return;
    }

    const { newPassword } = parseResult.data;
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({
      success: true,
      message: `تم تحديث كلمة مرور المستخدم (${user.name}) بنجاح`,
    });
  } catch (error) {
    console.error('[AdminResetPassword Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تحديث كلمة المرور للمستخدم',
    });
  }
};

