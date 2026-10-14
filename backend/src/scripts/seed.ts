import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { UserRole } from '../types/auth.js';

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
        name: 'الشيخ أحمد (مدرس ومحفّظ)',
        email: 'teacher@bayan.com',
        passwordHash: userPassword,
        role: UserRole.TEACHER,
        phone: '0599000003',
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

    console.log('\n[Seeding Complete]: All initial roles are seeded successfully!');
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
