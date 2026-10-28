import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { Student } from '../models/Student.js';
import { Halaqah } from '../models/Halaqah.js';
import { StudentQuranLevel, StudentGender } from '../types/student.js';
import { UserRole } from '../types/auth.js';
import { paginateModel, parsePaginationParams } from '../utils/pagination.js';
import { envConfig } from '../config/env.js';


// Input Validation Schemas
const loginSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  password: z.string().min(6, 'كلمة المرور يجب أن لا تقل عن 6 أحرف'),
});

const createUserSchema = z.object({
  name: z.string().min(3, 'الاسم يجب أن لا يقل عن 3 أحرف'),
  email: z.string().email('البريد الإلكتروني غير صحيح').optional().or(z.literal('')),
  password: z.string().optional().or(z.literal('')),
  studentPin: z.string().regex(/^\d{4}$/, 'رمز الدخول (PIN) يجب أن يتكون من 4 أرقام').optional().or(z.literal('')),
  parentId: z.string().optional().or(z.literal('')),
  role: z.nativeEnum(UserRole, { errorMap: () => ({ message: 'الدور المحدد غير صالح' }) }),
  phone: z.string().optional().or(z.literal('')),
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
const generateToken = (userId: string, role: UserRole, email: string, tokenVersion: number = 0): string => {
  return jwt.sign(
    { userId, role, email, tokenVersion },
    envConfig.jwtSecret,
    { expiresIn: envConfig.jwtExpiresIn as any, algorithm: 'HS256' }
  );
};

// 1. Login Controller
// ---------------------------------------------------------------------------
// Central session issuer — the single mechanism for starting or rotating a
// session. Policy: any route that issues a session MUST go through these
// helpers so cookie options never drift between paths.
// ---------------------------------------------------------------------------
const SESSION_COOKIE_NAME = 'bayan_token';
const RETURN_COOKIE_NAME = 'bayan_return_token';
const SESSION_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const RETURN_COOKIE_MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes

const issueSessionCookie = (
  res: Response,
  token: string,
  maxAgeMs: number = SESSION_COOKIE_MAX_AGE_MS
): void => {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: maxAgeMs,
    path: '/',
  });
};

const clearSessionCookie = (res: Response): void => {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
};

const clearReturnCookie = (res: Response): void => {
  res.clearCookie(RETURN_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
};

const readCookie = (req: Request, cookieName: string): string | undefined => {
  const match = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${cookieName}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : undefined;
};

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
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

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

    const token = generateToken(user._id.toString(), user.role, user.email, user.tokenVersion || 0);

    issueSessionCookie(res, token);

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
          ...teacherHalaqahInfo,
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

    // 2. If not found by PIN alone, but identifier was provided (email, phone, name), verify student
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
      if (candidateUser && candidateUser.studentPin === cleanPin) {
        user = candidateUser;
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

    const token = generateToken(user._id.toString(), user.role, user.email, user.tokenVersion || 0);

    issueSessionCookie(res, token);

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

    const { name, email, password, role, phone, studentPin, parentId } = parseResult.data;

    let finalEmail = email?.trim() || '';
    let finalPin = studentPin?.trim() || '';
    let passwordToHash = password?.trim() || '';

    // Specialized flow for Student accounts
    if (role === UserRole.STUDENT) {
      // 1. Resolve student 4-digit PIN
      if (finalPin) {
        const existingPinUser = await User.findOne({ studentPin: finalPin });
        if (existingPinUser) {
          res.status(409).json({
            success: false,
            message: `رمز الدخول (PIN: ${finalPin}) مستخدم بالفعل لطالب آخر، يرجى اختيار رمز آخر`,
          });
          return;
        }
      } else {
        // Auto-generate a unique 4-digit PIN using cryptographically secure random integers
        let generatedPin = '';
        let isUnique = false;
        let attempts = 0;
        while (!isUnique && attempts < 15) {
          generatedPin = crypto.randomInt(1000, 10000).toString();
          const existing = await User.findOne({ studentPin: generatedPin });
          if (!existing) {
            isUnique = true;
          }
          attempts++;
        }

        if (!isUnique) {
          res.status(500).json({
            success: false,
            message: 'تعذر توليد رمز PIN فريد للطالب، يرجى إدخال رمز يدوياً',
          });
          return;
        }

        finalPin = generatedPin;
      }

      // 2. Resolve email (auto-generate internal identity if not provided)
      if (!finalEmail) {
        finalEmail = `student_${Date.now().toString().slice(-6)}_${crypto.randomInt(100, 1000)}@bayan.local`;
      } else {
        const existingEmailUser = await User.findOne({ email: finalEmail.toLowerCase() });
        if (existingEmailUser) {
          res.status(409).json({
            success: false,
            message: 'البريد الإلكتروني مسجل بالفعل لمستخدم آخر',
          });
          return;
        }
      }

      // 3. Password: Use PIN as default password credential for students
      passwordToHash = passwordToHash || finalPin;
    } else {
      // Flow for Staff/Parents
      if (!finalEmail) {
        res.status(400).json({
          success: false,
          message: 'البريد الإلكتروني مطلوب لكادر المركز وأولياء الأمور',
        });
        return;
      }

      const existingUser = await User.findOne({ email: finalEmail.toLowerCase() });
      if (existingUser) {
        res.status(409).json({
          success: false,
          message: 'البريد الإلكتروني مسجل بالفعل لمستخدم آخر',
        });
        return;
      }

      if (!passwordToHash || passwordToHash.length < 6) {
        res.status(400).json({
          success: false,
          message: 'كلمة المرور يجب أن لا تقل عن 6 أحرف',
        });
        return;
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(passwordToHash, salt);

    const newUser = await User.create({
      name,
      email: finalEmail.toLowerCase(),
      passwordHash,
      role,
      phone: phone || undefined,
      studentPin: role === UserRole.STUDENT ? finalPin : undefined,
      parent: role === UserRole.STUDENT && parentId ? parentId : undefined,
      isActive: true,
      mustChangePassword: role !== UserRole.STUDENT,
    });

    if (newUser.role === UserRole.STUDENT) {
      const defaultHalaqah =
        (await Halaqah.findOne({ status: 'ACTIVE' })) || (await Halaqah.findOne());
      await Student.create({
        user: newUser._id,
        parent: newUser.parent || undefined,
        currentHalaqah: defaultHalaqah?._id || undefined,
        gender: StudentGender.MALE,
        currentLevel: StudentQuranLevel.TALQEEN_BEGINNER,
      }).catch((err) => console.error('[Auto Student Profile Error]:', err));
    }

    if (newUser.parent) {
      await newUser.populate('parent', 'name email phone');
    }

    res.status(201).json({
      success: true,
      message: role === UserRole.STUDENT 
        ? `تم إنشاء حساب الطالب بنجاح! رمز الـ PIN هو: ${finalPin}`
        : 'تم إنشاء المستخدم بنجاح',
      data: {
        id: newUser._id.toString(),
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        phone: newUser.phone,
        studentPin: newUser.studentPin,
        parent: newUser.parent ? { id: ((newUser.parent as any)._id || newUser.parent).toString(), name: (newUser.parent as any).name, phone: (newUser.parent as any).phone } : undefined,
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
    const { role, isActive, includeStudents } = req.query;
    const { page, limit, search } = parsePaginationParams(req.query);

    const filter: any = {};
    if (role && role !== 'ALL' && Object.values(UserRole).includes(role as UserRole)) {
      filter.role = role;
    } else if (includeStudents !== 'true') {
      // Exclude students from general staff & accounts view
      filter.role = { $ne: UserRole.STUDENT };
    }

    if (isActive !== undefined && isActive !== '') {
      filter.isActive = isActive === 'true';
    }

    // Role counts & active counts for summary cards and tabs
    const [roleCountsGroup, totalActiveCount] = await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      User.countDocuments(filter.role ? { isActive: true, role: filter.role } : { isActive: true, role: { $ne: UserRole.STUDENT } }),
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

    let allStaffCount = 0;
    roleCountsGroup.forEach((item: { _id: string; count: number }) => {
      if (item._id && roleCounts[item._id] !== undefined) {
        roleCounts[item._id] = item.count;
      }
      if (item._id !== UserRole.STUDENT) {
        allStaffCount += item.count;
      }
    });
    roleCounts.ALL = allStaffCount;

    // Use universal paginateModel utility
    const paginatedResult = await paginateModel(User, {
      page,
      limit,
      search,
      searchFields: ['name', 'email', 'phone'],
      filters: filter,
      select: '-passwordHash',
      populate: [{ path: 'parent', select: 'name email phone' }],
      itemKey: 'users',
      transform: (u: any) => {
        return {
          id: u._id.toString(),
          name: u.name,
          email: u.email,
          role: u.role,
          phone: u.phone,
          studentPin: u.studentPin || undefined,
          parent: u.parent
            ? {
                id: ((u.parent as any)._id || u.parent).toString(),
                name: (u.parent as any).name,
                phone: (u.parent as any).phone,
              }
            : undefined,
          isActive: u.isActive,
          mustChangePassword: u.mustChangePassword,
          createdAt: u.createdAt,
        };
      },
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
    const user = await User.findById(id).select('-passwordHash').populate('parent', 'name email phone');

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
        studentPin: user.studentPin || undefined,
        parent: user.parent
          ? {
              id: ((user.parent as any)._id || user.parent).toString(),
              name: (user.parent as any).name,
              phone: (user.parent as any).phone,
            }
          : undefined,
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

    // Policy: deactivation ends existing sessions immediately; the bump also
    // prevents old sessions from resurrecting if the account is reactivated.
    if (!user.isActive) {
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    }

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
    const { name, role, phone, email, studentPin, parentId, resetPasswordToDefault } = req.body;

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود',
      });
      return;
    }

    if (name) user.name = name.trim();
    if (role && Object.values(UserRole).includes(role as UserRole) && user.role !== (role as UserRole)) {
      user.role = role as UserRole;

      // Policy: role change forces a clean re-login so the UI matches the new
      // permissions instead of fighting backend 403s with a stale token.
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    }
    if (phone !== undefined) user.phone = phone.trim();

    // Student PIN update
    if (user.role === UserRole.STUDENT && studentPin !== undefined && studentPin !== null) {
      const cleanPin = String(studentPin).trim();
      if (cleanPin) {
        if (!/^\d{4}$/.test(cleanPin)) {
          res.status(400).json({
            success: false,
            message: 'رمز الدخول (PIN) يجب أن يتكون من 4 أرقام عددية فقط (مثال: 1234)',
          });
          return;
        }

        const existingWithPin = await User.findOne({
          studentPin: cleanPin,
          _id: { $ne: id },
        });

        if (existingWithPin) {
          res.status(409).json({
            success: false,
            message: `رمز الـ PIN (${cleanPin}) مسجل بالفعل لطالب آخر، يرجى اختيار رمز آخر`,
          });
          return;
        }

        user.studentPin = cleanPin;
        const salt = await bcrypt.genSalt(10);
        user.passwordHash = await bcrypt.hash(cleanPin, salt);
        user.mustChangePassword = false;

        // Policy: admin credential reset invalidates the student's live sessions
        // (same semantics as the parent quick-PIN reset).
        user.tokenVersion = (user.tokenVersion || 0) + 1;
      }
    }

    // Student parent update
    if (user.role === UserRole.STUDENT && parentId !== undefined) {
      user.parent = parentId ? (parentId as any) : undefined;
      const stDoc = await Student.findOne({ user: id });
      if (stDoc) {
        stDoc.parent = parentId ? (parentId as any) : undefined;
        await stDoc.save();
      } else {
        const defaultHalaqah =
          (await Halaqah.findOne({ status: 'ACTIVE' })) || (await Halaqah.findOne());
        await Student.create({
          user: id,
          parent: parentId || undefined,
          currentHalaqah: defaultHalaqah?._id || undefined,
          gender: StudentGender.MALE,
          currentLevel: StudentQuranLevel.TALQEEN_BEGINNER,
        }).catch(() => {});
      }
    }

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

    // Reset password / credentials if requested by admin
    let generatedTempPassword: string | undefined = undefined;
    if (resetPasswordToDefault) {
      const salt = await bcrypt.genSalt(10);
      if (user.role === UserRole.STUDENT) {
        const resetPin = user.studentPin || crypto.randomInt(1000, 10000).toString();
        user.studentPin = resetPin;
        user.passwordHash = await bcrypt.hash(resetPin, salt);
        user.mustChangePassword = false;
        generatedTempPassword = resetPin;
      } else {
        generatedTempPassword = `Bayan@${crypto.randomInt(100000, 999999)}`;
        user.passwordHash = await bcrypt.hash(generatedTempPassword, salt);
        user.mustChangePassword = true;
      }

      // Policy: temp-password generation invalidates the user's live sessions.
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    }

    await user.save();
    if (user.parent) {
      await user.populate('parent', 'name email phone');
    }

    res.json({
      success: true,
      message: 'تم تحديث بيانات المستخدم بنجاح',
      data: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        studentPin: user.studentPin,
        temporaryPassword: generatedTempPassword,
        parent: user.parent
          ? {
              id: ((user.parent as any)._id || user.parent).toString(),
              name: (user.parent as any).name,
              phone: (user.parent as any).phone,
            }
          : undefined,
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

    const user = await User.findById(req.user?.id).select('+passwordHash');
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
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    // Policy: rotate the session so the user stays logged in on this device,
    // while every other device holding the old token is rejected (version bump).
    issueSessionCookie(res, generateToken(user._id.toString(), user.role, user.email, user.tokenVersion || 0));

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
    const user = await User.findById(req.user?.id).select('+passwordHash');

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
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    // Policy: rotate the session — current device stays logged in, other devices die.
    issueSessionCookie(res, generateToken(user._id.toString(), user.role, user.email, user.tokenVersion || 0));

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
// If a parent-return cookie exists (parent was impersonating a child), logout
// restores the parent's own session instead of ending it.
export const logout = async (req: Request, res: Response): Promise<void> => {
  const returnToken = readCookie(req, RETURN_COOKIE_NAME);

  if (returnToken) {
    issueSessionCookie(res, returnToken);
    clearReturnCookie(res);
    res.json({
      success: true,
      message: 'تمت العودة إلى حسابك بنجاح',
      data: { restoredParentSession: true },
    });
    return;
  }

  clearSessionCookie(res);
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

    // 1. Verify if email exists or not (prevent account enumeration)
    if (!user) {
      res.json({
        success: true,
        message: 'إذا كان البريد الإلكتروني مسجلاً، فسيتم إرسال رمز التحقق بنجاح.',
        data: {
          email: email.toLowerCase(),
          cooldownSeconds: 60,
        },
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

    // 3. Generate cryptographically secure 6-digit numeric OTP code
    const otp = crypto.randomInt(100000, 1000000).toString();

    // Store OTP, reset attempts to 0, 10-minute expiration, and update lastSentAt
    user.resetPasswordOtp = otp;
    user.resetPasswordOtpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    user.resetPasswordOtpAttempts = 0;
    user.resetPasswordOtpLastSentAt = new Date();
    await user.save();

    if (envConfig.nodeEnv === 'development') {
      console.log(`[AUTH OTP Dev]: OTP generated successfully for ${user.email}`);
    }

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

    // Valid OTP! Hash new password and invalidate previous sessions
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.tokenVersion = (user.tokenVersion || 0) + 1;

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
    user.tokenVersion = (user.tokenVersion || 0) + 1;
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

