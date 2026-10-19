import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { Student } from '../models/Student.js';
import { UserRole } from '../types/auth.js';
import { paginateModel, parsePaginationParams } from '../utils/pagination.js';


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
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  otp: z.string().length(6, 'رمز التحقق يجب أن يتكون من 6 أرقام'),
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
          mustChangePassword: user.mustChangePassword,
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

/**
 * 1.5 Quick PIN Login for Students
 * Allows children to log in with an identifier (Name, Phone, or Email) and a 4-digit PIN
 */
export const studentPinLogin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { pin, identifier } = req.body;

    if (!pin || typeof pin !== 'string') {
      res.status(400).json({
        success: false,
        message: 'يرجى إدخال رمز PIN السريع المكون من 4 أرقام',
      });
      return;
    }

    const cleanPin = pin.trim();

    if (!/^\d{4}$/.test(cleanPin)) {
      res.status(400).json({
        success: false,
        message: 'رمز الدخول (PIN) يجب أن يتكون من 4 أرقام عددية فقط (مثال: 1234)',
      });
      return;
    }

    let user: any = null;

    // 1. Direct search by unique 4-digit studentPin
    user = await User.findOne({
      role: UserRole.STUDENT,
      studentPin: cleanPin,
    });

    // 2. Fallback: if studentPin wasn't populated yet, check student whose password matches cleanPin
    if (!user) {
      const activeStudents = await User.find({ role: UserRole.STUDENT, isActive: true });
      for (const stUser of activeStudents) {
        if (await stUser.comparePassword(cleanPin)) {
          user = stUser;
          // Auto-migrate & persist studentPin for future instant lookups
          user.studentPin = cleanPin;
          await user.save();
          break;
        }
      }
    }

    // 3. Optional fallback if identifier was also provided
    if (!user && identifier) {
      const cleanIdentifier = String(identifier).trim();
      const candidateUser = await User.findOne({
        role: UserRole.STUDENT,
        $or: [
          { email: cleanIdentifier.toLowerCase() },
          { phone: cleanIdentifier },
          { name: cleanIdentifier },
        ],
      });
      if (candidateUser && (await candidateUser.comparePassword(cleanPin))) {
        user = candidateUser;
        user.studentPin = cleanPin;
        await user.save();
      }
    }

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'رمز الدخول (PIN) غير صحيح أو غير مسجل لطالب في الحلقات',
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: 'حساب الطالب معطل، يرجى مراجعة إدارة المركز',
      });
      return;
    }

    const token = generateToken(user._id.toString(), user.role, user.email);

    res.cookie('bayan_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });

    res.json({
      success: true,
      message: `أهلاً بك يا بطل القرآن ${user.name}! تم تسجيل دخولك بنجاح`,
      data: {
        token,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          isActive: user.isActive,
          mustChangePassword: false,
        },
      },
    });
  } catch (error: any) {
    console.error('[Student PIN Login Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تسجيل دخول الطالب بالرمز السريع',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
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
      mustChangePassword: true,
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
        mustChangePassword: newUser.mustChangePassword,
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

// 4. List Users with Pagination, Search, and Filters
export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { role, isActive } = req.query;
    const { page, limit, search } = parsePaginationParams(req.query);

    const filter: any = {};
    if (role && role !== 'ALL' && Object.values(UserRole).includes(role as UserRole)) {
      filter.role = role;
    }
    if (isActive !== undefined && isActive !== '') {
      filter.isActive = isActive === 'true';
    }

    // Role counts & active counts for summary cards and tabs
    const [roleCountsGroup, totalActiveCount] = await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      User.countDocuments({ isActive: true }),
    ]);

    const roleCounts: Record<string, number> = {
      ALL: 0,
      [UserRole.TEACHER]: 0,
      [UserRole.SUPERVISOR]: 0,
      [UserRole.STUDENT]: 0,
      [UserRole.PARENT]: 0,
      [UserRole.ADMIN]: 0,
      [UserRole.REGISTRAR]: 0,
    };

    let allCount = 0;
    roleCountsGroup.forEach((item: { _id: string; count: number }) => {
      if (item._id && roleCounts[item._id] !== undefined) {
        roleCounts[item._id] = item.count;
      }
      allCount += item.count;
    });
    roleCounts.ALL = allCount;

    // Use universal paginateModel utility
    const paginatedResult = await paginateModel(User, {
      page,
      limit,
      search,
      searchFields: ['name', 'email', 'phone'],
      filters: filter,
      select: '-passwordHash',
      itemKey: 'users',
      transform: (u) => ({
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        role: u.role,
        phone: u.phone,
        isActive: u.isActive,
        mustChangePassword: u.mustChangePassword,
        createdAt: u.createdAt,
      }),
      extraData: {
        counts: {
          ...roleCounts,
          active: totalActiveCount,
        },
      },
    });

    res.json({
      success: true,
      data: paginatedResult,
    });
  } catch (error) {
    console.error('[GetUsers Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب قائمة المستخدمين',
    });
  }
};

// 4.1 Get Single User By ID
export const getUserById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-passwordHash');

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود',
      });
      return;
    }

    res.json({
      success: true,
      data: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        isActive: user.isActive,
        mustChangePassword: user.mustChangePassword,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('[GetUserById Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب بيانات المستخدم',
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

// 5.1. Update User (Admin & Registrar)
export const updateUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, role, phone, email, resetPasswordToDefault } = req.body;

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود',
      });
      return;
    }

    if (name) user.name = name.trim();
    if (role && Object.values(UserRole).includes(role as UserRole)) {
      user.role = role as UserRole;
    }
    if (phone !== undefined) user.phone = phone.trim();

    if (email && email.toLowerCase() !== user.email) {
      const existing = await User.findOne({ email: email.toLowerCase(), _id: { $ne: id } });
      if (existing) {
        res.status(409).json({
          success: false,
          message: 'البريد الإلكتروني مسجل بالفعل لمستخدم آخر',
        });
        return;
      }
      user.email = email.toLowerCase().trim();
    }

    // Reset password to default if requested by admin
    if (resetPasswordToDefault) {
      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash('Bayan@123456', salt);
      user.mustChangePassword = true;
    }

    await user.save();

    res.json({
      success: true,
      message: 'تم تحديث بيانات المستخدم بنجاح',
      data: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        isActive: user.isActive,
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (error) {
    console.error('[UpdateUser Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تعديل بيانات المستخدم',
    });
  }
};

// 5.2. Delete User (Admin only)
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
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

    // Prevent deleting own account
    if (req.user?.id === user._id.toString()) {
      res.status(400).json({
        success: false,
        message: 'لا يمكنك حذف حسابك الخاص الذي تستخدمه حالياً',
      });
      return;
    }

    await User.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'تم حذف المستخدم بنجاح نهائياً',
    });
  } catch (error) {
    console.error('[DeleteUser Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء حذف المستخدم',
    });
  }
};

// 5.3. First Time Change Password
export const firstTimeChangePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({
        success: false,
        message: 'كلمة المرور الحالية وكلمة المرور الجديدة مطلوبتان',
      });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل',
      });
      return;
    }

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
        message: 'كلمة المرور البدائية الحالية غير صحيحة',
      });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.mustChangePassword = false;
    await user.save();

    res.json({
      success: true,
      message: 'تم تعيين كلمة المرور الجديدة بنجاح، يمكنك الآن استخدام المنصة بحسابك الشخصي',
    });
  } catch (error) {
    console.error('[FirstTimeChangePassword Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تعيين كلمة المرور الجديدة',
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

// 8. Forgot Password (Request 6-digit OTP with Cooldown Timer and Email Check)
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

    // 1. Verify if email exists or not
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'البريد الإلكتروني المدخل غير مسجل في النظام',
      });
      return;
    }

    // 2. Cooldown Timer: Prevent spamming within 60 seconds
    const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
    if (user.resetPasswordOtpLastSentAt) {
      const timeSinceLastSent = Date.now() - user.resetPasswordOtpLastSentAt.getTime();
      if (timeSinceLastSent < RESEND_COOLDOWN_MS) {
        const remainingSeconds = Math.ceil((RESEND_COOLDOWN_MS - timeSinceLastSent) / 1000);
        res.status(429).json({
          success: false,
          message: `يرجى الانتظار ${remainingSeconds} ثانية قبل طلب رمز تحقق جديد`,
          data: { retryAfter: remainingSeconds },
        });
        return;
      }
    }

    // 3. Generate 6-digit numeric OTP code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store OTP, reset attempts to 0, 10-minute expiration, and update lastSentAt
    user.resetPasswordOtp = otp;
    user.resetPasswordOtpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    user.resetPasswordOtpAttempts = 0;
    user.resetPasswordOtpLastSentAt = new Date();
    await user.save();

    console.log('\n=========================================');
    console.log(`🔑 [AUTH OTP] رمز التحقق لحساب: ${user.email}`);
    console.log(`👉 الرمز: ${otp}`);
    console.log('=========================================\n');

    res.json({
      success: true,
      message: 'تم إرسال رمز التحقق (OTP) بنجاح',
      data: {
        email: user.email,
        cooldownSeconds: 60,
      },
    });
  } catch (error) {
    console.error('[ForgotPassword Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء طلب رمز التحقق',
    });
  }
};

// 8.5. Verify OTP
export const verifyOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      res.status(400).json({
        success: false,
        message: 'البريد الإلكتروني ورمز التحقق مطلوبان',
      });
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'البريد الإلكتروني المدخل غير مسجل في النظام',
      });
      return;
    }

    if (!user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
      res.status(400).json({
        success: false,
        message: 'لم يتم طلب رمز تحقق لهذا الحساب، أو انتهت صلاحيته',
      });
      return;
    }

    if (user.resetPasswordOtpExpires < new Date()) {
      user.resetPasswordOtp = undefined;
      user.resetPasswordOtpExpires = undefined;
      await user.save();
      res.status(400).json({
        success: false,
        message: 'انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد',
      });
      return;
    }

    const MAX_ATTEMPTS = 5;
    if ((user.resetPasswordOtpAttempts || 0) >= MAX_ATTEMPTS) {
      user.resetPasswordOtp = undefined;
      user.resetPasswordOtpExpires = undefined;
      await user.save();
      res.status(429).json({
        success: false,
        message: 'تم تجاوز الحد الأقصى للمحاولات الخاطئة (5 محاولات). تم إلغاء الرمز، يرجى طلب رمز جديد.',
      });
      return;
    }

    if (user.resetPasswordOtp !== String(otp).trim()) {
      user.resetPasswordOtpAttempts = (user.resetPasswordOtpAttempts || 0) + 1;
      await user.save();
      const remainingAttempts = MAX_ATTEMPTS - user.resetPasswordOtpAttempts;
      res.status(400).json({
        success: false,
        message:
          remainingAttempts > 0
            ? `رمز التحقق غير صحيح. متبقي لديك ${remainingAttempts} محاولات.`
            : 'تم تجاوز الحد الأقصى للمحاولات الخاطئة. تم إلغاء الرمز، يرجى طلب رمز جديد.',
        data: { remainingAttempts },
      });
      return;
    }

    // OTP is valid
    res.json({
      success: true,
      message: 'تم التحقق من رمز التأكيد بنجاح',
    });
  } catch (error) {
    console.error('[VerifyOtp Error]:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء التحقق من رمز التأكيد',
    });
  }
};

// 9. Reset Password (Verify OTP with Attempts Limit and update password)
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

    const { email, otp, newPassword } = parseResult.data;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'البريد الإلكتروني المدخل غير مسجل في النظام',
      });
      return;
    }

    // Check if OTP was requested
    if (!user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
      res.status(400).json({
        success: false,
        message: 'لم يتم طلب رمز تحقق لهذا الحساب، أو انتهت صلاحيته',
      });
      return;
    }

    // Check OTP expiration
    if (user.resetPasswordOtpExpires < new Date()) {
      user.resetPasswordOtp = undefined;
      user.resetPasswordOtpExpires = undefined;
      await user.save();
      res.status(400).json({
        success: false,
        message: 'انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد',
      });
      return;
    }

    // Check Attempts Limit (Max 5 attempts)
    const MAX_ATTEMPTS = 5;
    if ((user.resetPasswordOtpAttempts || 0) >= MAX_ATTEMPTS) {
      user.resetPasswordOtp = undefined;
      user.resetPasswordOtpExpires = undefined;
      await user.save();
      res.status(429).json({
        success: false,
        message: 'تم تجاوز الحد الأقصى للمحاولات الخاطئة (5 محاولات). تم إلغاء الرمز، يرجى طلب رمز جديد.',
      });
      return;
    }

    // Verify OTP code
    if (user.resetPasswordOtp !== otp.trim()) {
      user.resetPasswordOtpAttempts = (user.resetPasswordOtpAttempts || 0) + 1;
      await user.save();
      const remainingAttempts = MAX_ATTEMPTS - user.resetPasswordOtpAttempts;
      res.status(400).json({
        success: false,
        message: remainingAttempts > 0
          ? `رمز التحقق غير صحيح. متبقي لديك ${remainingAttempts} محاولات.`
          : 'تم تجاوز الحد الأقصى للمحاولات الخاطئة. تم إلغاء الرمز، يرجى طلب رمز جديد.',
        data: { remainingAttempts },
      });
      return;
    }

    // Valid OTP! Hash new password and save
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);

    // Clear OTP fields
    user.resetPasswordOtp = undefined;
    user.resetPasswordOtpExpires = undefined;
    user.resetPasswordOtpAttempts = 0;
    user.resetPasswordOtpLastSentAt = undefined;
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

