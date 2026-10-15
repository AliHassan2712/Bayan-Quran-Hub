import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { UserRole } from '../types/auth.js';
import { Halaqah } from '../models/Halaqah.js';
import {
  HalaqahLevel,
  HalaqahStatus,
  HalaqahGender,
  ScheduleDay,
} from '../types/halaqah.js';

dotenv.config();

const seedUsers = async () => {
  try {
    await connectDB();
    console.log('[Seeding]: Starting database seed for Bayan Quran Hub...');

    const salt = await bcrypt.genSalt(10);
    const defaultPassword = await bcrypt.hash('Admin@123456', salt);
    const userPassword = await bcrypt.hash('Bayan@123456', salt);

    const initialUsers = [
      {
        name: 'مدير النظام (Super Admin)',
        email: 'admin@bayan.com',
        passwordHash: defaultPassword,
        role: UserRole.ADMIN,
        phone: '0599000001',
        isActive: true,
        mustChangePassword: false,
      },
      {
        name: 'د. قاسم (مشرف تعليمي)',
        email: 'supervisor@bayan.com',
        passwordHash: userPassword,
        role: UserRole.SUPERVISOR,
        phone: '0599000002',
        isActive: true,
      },
      {
        name: 'الشيخ أحمد محمود (محفّظ)',
        email: 'teacher@bayan.com',
        passwordHash: userPassword,
        role: UserRole.TEACHER,
        phone: '0599000003',
        isActive: true,
      },
      {
        name: 'الشيخ عبد الرحمن يوسف (محفّظ)',
        email: 'teacher2@bayan.com',
        passwordHash: userPassword,
        role: UserRole.TEACHER,
        phone: '0599000010',
        isActive: true,
      },
      {
        name: 'الشيخ بلال الأنصاري (محفّظ)',
        email: 'teacher3@bayan.com',
        passwordHash: userPassword,
        role: UserRole.TEACHER,
        phone: '0599000011',
        isActive: true,
      },
      {
        name: 'الشيخ محمود القيسي (محفّظ)',
        email: 'teacher4@bayan.com',
        passwordHash: userPassword,
        role: UserRole.TEACHER,
        phone: '0599000012',
        isActive: true,
      },
      {
        name: 'الشيخ صهيب الرومي (محفّظ متاح)',
        email: 'teacher5@bayan.com',
        passwordHash: userPassword,
        role: UserRole.TEACHER,
        phone: '0599000013',
        isActive: true,
      },
      {
        name: 'الشيخ مصعب بن عمير (محفّظ متاح)',
        email: 'teacher6@bayan.com',
        passwordHash: userPassword,
        role: UserRole.TEACHER,
        phone: '0599000014',
        isActive: true,
      },
      {
        name: 'عمر خالد (طالب)',
        email: 'student@bayan.com',
        passwordHash: userPassword,
        role: UserRole.STUDENT,
        phone: '0599000004',
        isActive: true,
      },
      {
        name: 'أبو عمر (ولي أمر)',
        email: 'parent@bayan.com',
        passwordHash: userPassword,
        role: UserRole.PARENT,
        phone: '0599000005',
        isActive: true,
      },
      {
        name: 'مسجل المركز (شؤون الطلاب)',
        email: 'registrar@bayan.com',
        passwordHash: userPassword,
        role: UserRole.REGISTRAR,
        phone: '0599000006',
        isActive: true,
      },
      {
        name: 'محاسب المركز (المالية)',
        email: 'accountant@bayan.com',
        passwordHash: userPassword,
        role: UserRole.ACCOUNTANT,
        phone: '0599000007',
        isActive: true,
      },
    ];

    for (const userData of initialUsers) {
      const exists = await User.findOne({ email: userData.email });
      if (!exists) {
        await User.create(userData);
        console.log(`[Created]: User ${userData.name} (${userData.email}) with role: ${userData.role}`);
      } else {
        console.log(`[Skipped]: User ${userData.email} already exists.`);
      }
    }

    // Seed Sample Halaqat with 1:1 Teacher assignment
    const teacher1 = await User.findOne({ email: 'teacher@bayan.com' });
    const teacher2 = await User.findOne({ email: 'teacher2@bayan.com' });
    const teacher3 = await User.findOne({ email: 'teacher3@bayan.com' });
    const supervisorUser = await User.findOne({ email: 'supervisor@bayan.com' });

    if (teacher1 && teacher2 && teacher3) {
      const sampleHalaqat = [
        {
          name: 'حلقة النور الجامعة (حفظ وتلاوة وتسميع لكافة المستويات)',
          teacher: teacher1._id,
          supervisor: supervisorUser?._id,
          level: HalaqahLevel.COMPREHENSIVE,
          gender: HalaqahGender.MALE,
          capacity: 15,
          currentEnrolledCount: 0,
          schedule: {
            days: [ScheduleDay.SATURDAY, ScheduleDay.MONDAY, ScheduleDay.WEDNESDAY],
            startTime: '16:30',
            endTime: '18:30',
            room: 'القاعة الكبرى',
          },
          status: HalaqahStatus.ACTIVE,
          description: 'حلقة قرآنية شاملة تستوعب تفاوت أعمار الطلاب ومستوياتهم؛ من قصار السور حتى الختمة الكاملة، مع سجل تسميع وحفظ وتلاوة مستقل لكل طالب.',
        },
        {
          name: 'حلقة الإمام عاصم (حفظ ومراجعة)',
          teacher: teacher2._id,
          supervisor: supervisorUser?._id,
          level: HalaqahLevel.INTERMEDIATE,
          gender: HalaqahGender.MALE,
          capacity: 15,
          currentEnrolledCount: 0,
          schedule: {
            days: [ScheduleDay.SUNDAY, ScheduleDay.TUESDAY, ScheduleDay.THURSDAY],
            startTime: '16:00',
            endTime: '18:00',
            room: 'قاعة عثمان بن عفان',
          },
          status: HalaqahStatus.ACTIVE,
          description: 'مخصصة للطلاب في مسار حفظ ومراجعة الأجزاء الخمسة الأولى مع العناية بأحكام التجويد الأساسية.',
        },
        {
          name: 'حلقة الفاتحة للبراعم (تلقين وتمهيدي)',
          teacher: teacher3._id,
          supervisor: supervisorUser?._id,
          level: HalaqahLevel.BEGINNER,
          gender: HalaqahGender.MALE,
          capacity: 12,
          currentEnrolledCount: 0,
          schedule: {
            days: [ScheduleDay.SATURDAY, ScheduleDay.MONDAY, ScheduleDay.WEDNESDAY],
            startTime: '15:30',
            endTime: '17:00',
            room: 'المسجد الرئيسي',
          },
          status: HalaqahStatus.ACTIVE,
          description: 'حلقة تمهيدية وتأسيسية لتعليم جزء عم وقصار السور ومخارج الحروف للأطفال والبراعم.',
        },
      ];

      for (const hData of sampleHalaqat) {
        const existing = await Halaqah.findOne({ name: hData.name });
        if (!existing) {
          await Halaqah.create(hData);
          console.log(`[Created]: Halaqah "${hData.name}"`);
        } else {
          // Ensure teacher is updated to the unique teacher
          existing.teacher = hData.teacher as any;
          await existing.save();
          console.log(`[Updated]: Halaqah "${hData.name}" assigned to unique teacher.`);
        }
      }
    }

    console.log('\n[Seeding Complete]: All initial roles and halaqat are seeded successfully!');
    console.log('--------------------------------------------------');
    console.log('Super Admin: admin@bayan.com / Admin@123456');
    console.log('Other Roles: [role]@bayan.com / Bayan@123456');
    console.log('--------------------------------------------------');
    process.exit(0);
  } catch (error) {
    console.error('[Seeding Error]:', error);
    process.exit(1);
  }
};

seedUsers();
