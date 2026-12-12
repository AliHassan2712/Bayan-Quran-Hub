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
import {
  issueSessionCookie,
  clearSessionCookie,
  clearReturnCookie,
  readCookie,
  RETURN_COOKIE_NAME,
} from '../utils/sessionCookies.js';


// مخططات التحقق من المدخلات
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

// دالة مساعدة لتوقيع JWT
const generateToken = (userId: string, role: UserRole, email: string, tokenVersion: number = 0): string => {
  return jwt.sign(
    { userId, role, email, tokenVersion },
    envConfig.jwtSecret,
    { expiresIn: envConfig.jwtExpiresIn as any, algorithm: 'HS256' }
  );
};

// 1. متحكم تسجيل الدخول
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
 * 1.5 تسجيل الدخول السريع برمز PIN للطلاب
 * يتيح للأطفال تسجيل الدخول باستخدام معرّف (الاسم أو رقم الهاتف أو البريد الإلكتروني) ورمز PIN من 4 أرقام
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

    // 1. البحث المباشر باستخدام رمز studentPin الفريد المكون من 4 أرقام
    user = await User.findOne({
      role: UserRole.STUDENT,
      studentPin: cleanPin,
    });

    // 2. إذا لم يُعثر عليه برمز PIN وحده، ولكن تم تقديم المعرّف (email أو phone أو name)، تحقق من الطالب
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

// 2. جلب بيانات المستخدم الحالي (GetMe)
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

// 3. إنشاء مستخدم (Admin و Registrar فقط)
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

    // مسار مخصص لحسابات الطلاب
    if (role === UserRole.STUDENT) {
      // 1. تحديد رمز PIN للطالب المكون من 4 أرقام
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
        // توليد رمز PIN فريد من 4 أرقام تلقائيًا باستخدام أعداد صحيحة عشوائية آمنة تشفيريًا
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

      // 2. تحديد البريد الإلكتروني (توليد هوية داخلية تلقائيًا إذا لم يتم توفيره)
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

      // 3. كلمة المرور: استخدام رمز PIN كبيانات اعتماد افتراضية لكلمة مرور الطلاب
      passwordToHash = passwordToHash || finalPin;
    } else {
      // مسار الموظفين وأولياء الأمور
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

    // تجزئة كلمة المرور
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

// 4. عرض قائمة المستخدمين مع التصفح بالصفحات والبحث والتصفية
export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { role, isActive, includeStudents } = req.query;
    const { page, limit, search } = parsePaginationParams(req.query);

    const filter: any = {};
    if (role && role !== 'ALL' && Object.values(UserRole).includes(role as UserRole)) {
      filter.role = role;
    } else if (includeStudents !== 'true') {
      // استبعاد الطلاب من العرض العام للموظفين والحسابات
      filter.role = { $ne: UserRole.STUDENT };
    }

    if (isActive !== undefined && isActive !== '') {
      filter.isActive = isActive === 'true';
    }

    // أعداد الأدوار والحسابات النشطة لبطاقات الملخص والتبويبات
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

    // استخدام أداة paginateModel العامة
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

// 4.1 جلب مستخدم واحد بواسطة المعرّف ID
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

// 5. تبديل حالة تفعيل المستخدم (Admin فقط)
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

    // منع تعطيل الحساب الشخصي للمستخدم نفسه
    if (req.user?.id === user._id.toString()) {
      res.status(400).json({
        success: false,
        message: 'لا يمكنك تعطيل حسابك الخاص',
      });
      return;
    }

    user.isActive = !user.isActive;

    // السياسة: ينهي التعطيل الجلسات القائمة فورًا؛ كما تمنع ترقية النسخة
    // عودة الجلسات القديمة للعمل إذا أُعيد تفعيل الحساب.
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

// 5.1. تحديث بيانات المستخدم (Admin و Registrar)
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

      // السياسة: يفرض تغيير الدور إعادة تسجيل دخول نظيفة حتى تتطابق واجهة المستخدم مع
      // الصلاحيات الجديدة بدلًا من مواجهة أخطاء 403 من الخادم الخلفي برمز قديم.
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    }
    if (phone !== undefined) user.phone = phone.trim();

    // تحديث رمز PIN للطالب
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

        // السياسة: تُبطل إعادة تعيين بيانات الاعتماد من قِبل المدير الجلسات النشطة للطالب
        // (نفس دلالة إعادة تعيين رمز PIN السريع من قِبل ولي الأمر).
        user.tokenVersion = (user.tokenVersion || 0) + 1;
      }
    }

    // تحديث ولي أمر الطالب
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

    // إعادة تعيين كلمة المرور / بيانات الاعتماد إذا طلب المدير ذلك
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

      // السياسة: يُبطل توليد كلمة المرور المؤقتة الجلسات النشطة للمستخدم.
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

// 5.2. حذف المستخدم (Admin فقط)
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

    // منع حذف الحساب الشخصي للمستخدم نفسه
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

// 5.3. تغيير كلمة المرور لأول مرة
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

    // السياسة: تدوير الجلسة بحيث يبقى المستخدم مسجلًا للدخول على هذا الجهاز،
    // بينما يتم رفض أي جهاز آخر يحمل الرمز القديم (ترقية النسخة).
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

// 6. تغيير كلمة المرور (ذاتي)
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

    // السياسة: تدوير الجلسة — يبقى الجهاز الحالي مسجلًا للدخول، وتنتهي جلسات الأجهزة الأخرى.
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

// 7. تسجيل الخروج (مسح ملف تعريف الارتباط HttpOnly)
// إذا وُجد ملف تعريف ارتباط لعودة ولي الأمر (كان ولي الأمر ينتحل جلسة طفل)، فإن تسجيل الخروج
// يستعيد جلسة ولي الأمر الخاصة بدلًا من إنهائها.
export const logout = async (req: Request, res: Response): Promise<void> => {
  const returnToken = readCookie(req, RETURN_COOKIE_NAME);

  if (returnToken) {
    try {
      // استعادة رمز العودة فقط إذا كان لا يزال صالحًا تشفيريًا؛
      // أما الرمز المنتهي فيمضي إلى تسجيل خروج عادي بدلًا من الارتداد.
      jwt.verify(returnToken, envConfig.jwtSecret, { algorithms: ['HS256'] });
      issueSessionCookie(res, returnToken);
      clearReturnCookie(res);
      res.json({
        success: true,
        message: 'تمت العودة إلى حسابك بنجاح',
        data: { restoredParentSession: true },
      });
      return;
    } catch {
      clearReturnCookie(res);
    }
  }

  clearSessionCookie(res);
  res.json({
    success: true,
    message: 'تم تسجيل الخروج بنجاح',
  });
};

// 8. نسيت كلمة المرور (طلب رمز تحقق OTP من 6 أرقام مع مؤقت تهدئة وفحص البريد الإلكتروني)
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

    // 1. التحقق من وجود البريد الإلكتروني أم لا (منع تعداد الحسابات)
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

    // 2. مؤقت التهدئة: منع الإرسال المتكرر خلال 60 ثانية
    const RESEND_COOLDOWN_MS = 60 * 1000; // 60 ثانية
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

    // 3. توليد رمز OTP رقمي من 6 أرقام آمن تشفيريًا
    const otp = crypto.randomInt(100000, 1000000).toString();

    // تخزين رمز OTP، وإعادة تعيين المحاولات إلى 0، وصلاحية لمدة 10 دقائق، وتحديث lastSentAt
    user.resetPasswordOtp = otp;
    user.resetPasswordOtpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 دقائق
    user.resetPasswordOtpAttempts = 0;
    user.resetPasswordOtpLastSentAt = new Date();
    await user.save();

    console.log('\n==================================================');
    console.log(`🔑 [AUTH OTP CODE]: ${otp}`);
    console.log(`📧 User Email: ${user.email}`);
    console.log(`⏰ Valid for: 10 minutes`);
    console.log('==================================================\n');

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

// 8.5. التحقق من رمز OTP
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

    // رمز OTP صالح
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

// 9. إعادة تعيين كلمة المرور (التحقق من OTP مع حد المحاولات وتحديث كلمة المرور)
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

    // التحقق مما إذا كان قد تم طلب رمز OTP
    if (!user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
      res.status(400).json({
        success: false,
        message: 'لم يتم طلب رمز تحقق لهذا الحساب، أو انتهت صلاحيته',
      });
      return;
    }

    // التحقق من انتهاء صلاحية رمز OTP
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

    // التحقق من حد المحاولات (بحد أقصى 5 محاولات)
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

    // التحقق من صحة رمز OTP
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

    // رمز OTP صالح! تجزئة كلمة المرور الجديدة وإبطال الجلسات السابقة
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.tokenVersion = (user.tokenVersion || 0) + 1;

    // مسح حقول رمز OTP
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

// 10. إعادة تعيين كلمة مرور المستخدم من قِبل المدير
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

