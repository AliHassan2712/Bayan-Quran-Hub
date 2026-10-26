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
import { Student } from '../models/Student.js';
import {
  StudentQuranLevel,
  EnrollmentStatus,
  StudentGender,
} from '../types/student.js';
import { RecitationSession } from '../models/RecitationSession.js';
import {
  RecitationType,
  RecitationRating,
  MistakeType,
} from '../types/recitation.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { AttendanceStatus } from '../types/attendance.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { PlanStatus, TargetPace } from '../types/weeklyPlan.js';
import { generateAdaptiveWeeklyTargets } from '../services/adaptivePlanService.js';
import { FinancialTransaction } from '../models/FinancialTransaction.js';
import {
  TransactionType,
  IncomeCategory,
  ExpenseCategory,
  PaymentMethod,
} from '../types/finance.js';
import { Notification } from '../models/Notification.js';
import { NotificationType } from '../types/notification.js';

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
        studentPin: '1234',
        isActive: true,
      },
      {
        name: 'زياد أحمد النجار (طالب)',
        email: 'student2@bayan.com',
        passwordHash: userPassword,
        role: UserRole.STUDENT,
        phone: '0599000021',
        studentPin: '5678',
        isActive: true,
      },
      {
        name: 'يوسف عبد الله المصري (طالب)',
        email: 'student3@bayan.com',
        passwordHash: userPassword,
        role: UserRole.STUDENT,
        phone: '0599000022',
        isActive: true,
      },
      {
        name: 'حمزة مصطفى رضوان (طالب برعم)',
        email: 'student4@bayan.com',
        passwordHash: userPassword,
        role: UserRole.STUDENT,
        phone: '0599000023',
        isActive: true,
      },
      {
        name: 'إبراهيم خليل شاهين (طالب متاح)',
        email: 'student5@bayan.com',
        passwordHash: userPassword,
        role: UserRole.STUDENT,
        phone: '0599000024',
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

    // Seed Sample Student Profiles
    const halaqahNour = await Halaqah.findOne({ name: { $regex: 'حلقة النور الجامعة' } });
    const halaqahAsim = await Halaqah.findOne({ name: { $regex: 'حلقة الإمام عاصم' } });
    const halaqahBaraem = await Halaqah.findOne({ name: { $regex: 'حلقة الفاتحة للبراعم' } });
    const parentUser = await User.findOne({ email: 'parent@bayan.com' });

    const studentUser1 = await User.findOne({ email: 'student@bayan.com' });
    const studentUser2 = await User.findOne({ email: 'student2@bayan.com' });
    const studentUser3 = await User.findOne({ email: 'student3@bayan.com' });
    const studentUser4 = await User.findOne({ email: 'student4@bayan.com' });

    if (halaqahNour && halaqahAsim && halaqahBaraem) {
      const sampleStudents = [
        {
          user: studentUser1?._id,
          parent: parentUser?._id,
          currentHalaqah: halaqahNour._id,
          gender: StudentGender.MALE,
          birthDate: new Date('2010-05-14'),
          currentLevel: StudentQuranLevel.TEN_AJZAA,
          memorizedJuzCount: 10,
          currentProgress: { surah: 'سورة التوبة', ayah: 40, juz: 10 },
          enrollmentStatus: EnrollmentStatus.ACTIVE,
          emergencyPhone: '0599111222',
          address: 'غزة - حي الرمال',
          notes: 'طالب متميز في الترتيل والمخارج، حريص على الحضور.',
        },
        {
          user: studentUser2?._id,
          parent: null,
          currentHalaqah: halaqahNour._id,
          gender: StudentGender.MALE,
          birthDate: new Date('2008-09-20'),
          currentLevel: StudentQuranLevel.KHATMAH,
          memorizedJuzCount: 30,
          currentProgress: { surah: 'سورة الناس', ayah: 6, juz: 30 },
          enrollmentStatus: EnrollmentStatus.ACTIVE,
          emergencyPhone: '0599222333',
          address: 'غزة - تل الهوا',
          notes: 'أتم حفظ القرآن الكريم كاملاً ويستعد لمسار الإجازة بالسند المتصل.',
        },
        {
          user: studentUser3?._id,
          parent: null,
          currentHalaqah: halaqahAsim._id,
          gender: StudentGender.MALE,
          birthDate: new Date('2012-01-10'),
          currentLevel: StudentQuranLevel.FIVE_AJZAA,
          memorizedJuzCount: 5,
          currentProgress: { surah: 'سورة النساء', ayah: 24, juz: 5 },
          enrollmentStatus: EnrollmentStatus.ACTIVE,
          emergencyPhone: '0599333444',
          address: 'غزة - الشيخ رضوان',
          notes: 'مواظب على مراجعة الأجزاء الخمسة الأولى.',
        },
        {
          user: studentUser4?._id,
          parent: parentUser?._id,
          currentHalaqah: halaqahBaraem._id,
          gender: StudentGender.MALE,
          birthDate: new Date('2017-03-25'),
          currentLevel: StudentQuranLevel.TALQEEN_BEGINNER,
          memorizedJuzCount: 1,
          currentProgress: { surah: 'سورة الإخلاص', ayah: 1, juz: 30 },
          enrollmentStatus: EnrollmentStatus.ACTIVE,
          emergencyPhone: '0599444555',
          address: 'غزة - حي النصر',
          notes: 'برعم صغير سريع الاستيعاب في التلقين.',
        },
      ];

      for (const sData of sampleStudents) {
        if (!sData.user) continue;
        const exists = await Student.findOne({ user: sData.user });
        if (!exists) {
          await Student.create(sData);
          console.log(`[Created]: Student record for user ID: ${sData.user}`);
        } else {
          console.log(`[Skipped]: Student record already exists for user ID: ${sData.user}`);
        }
      }

      // Sync active student counts to halaqat
      const allHalaqat = await Halaqah.find();
      for (const h of allHalaqat) {
        const count = await Student.countDocuments({
          currentHalaqah: h._id,
          enrollmentStatus: EnrollmentStatus.ACTIVE,
        });
        h.currentEnrolledCount = count;
        await h.save();
        console.log(`[Synced]: Halaqah "${h.name}" active students: ${count}/${h.capacity}`);
      }

      // Seed sample recitation sessions
      const teacher1 = await User.findOne({ email: 'teacher@bayan.com' });
      const teacher2 = await User.findOne({ email: 'teacher2@bayan.com' });
      const seededStudents = await Student.find().populate('user');

      if (seededStudents.length > 0 && teacher1) {
        const student1 = seededStudents[0];
        const student2 = seededStudents[1] || seededStudents[0];
        const student3 = seededStudents[2] || seededStudents[0];
        const student4 = seededStudents[3] || seededStudents[0];

        const sampleSessions = [
          {
            student: student1._id,
            halaqah: student1.currentHalaqah,
            teacher: teacher1._id,
            sessionType: RecitationType.NEW_MEMORIZATION,
            fromSurah: 'الإسراء',
            fromAyah: 1,
            toSurah: 'الإسراء',
            toAyah: 25,
            memorizationMistakes: 0,
            tajweedMistakes: 1,
            alertMistakes: 1,
            score: 98,
            rating: RecitationRating.EXCELLENT,
            passed: true,
            notes: 'تلاوة متقنة وصوت ندي، مع الانتباه لترقيق الراء المكسورة.',
            sessionDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
          },
          {
            student: student1._id,
            halaqah: student1.currentHalaqah,
            teacher: teacher1._id,
            sessionType: RecitationType.MINOR_REVIEW,
            fromSurah: 'النحل',
            fromAyah: 1,
            toSurah: 'النحل',
            toAyah: 50,
            memorizationMistakes: 1,
            tajweedMistakes: 2,
            alertMistakes: 0,
            score: 94,
            rating: RecitationRating.VERY_GOOD,
            passed: true,
            notes: 'مراجعة طيبة، بحاجة لتثبيت الآيات المتشابهة.',
            sessionDate: new Date(),
          },
          {
            student: student2._id,
            halaqah: student2.currentHalaqah,
            teacher: teacher1._id,
            sessionType: RecitationType.MAJOR_REVIEW,
            fromSurah: 'البقرة',
            fromAyah: 1,
            toSurah: 'البقرة',
            toAyah: 141,
            memorizationMistakes: 0,
            tajweedMistakes: 0,
            alertMistakes: 0,
            score: 100,
            rating: RecitationRating.EXCELLENT,
            passed: true,
            notes: 'سرد متقن متصل بدون أي تردد ما شاء الله.',
            sessionDate: new Date(),
          },
          {
            student: student3._id,
            halaqah: student3.currentHalaqah,
            teacher: teacher2 ? teacher2._id : teacher1._id,
            sessionType: RecitationType.NEW_MEMORIZATION,
            fromSurah: 'النساء',
            fromAyah: 1,
            toSurah: 'النساء',
            toAyah: 24,
            memorizationMistakes: 2,
            tajweedMistakes: 3,
            alertMistakes: 1,
            score: 89,
            rating: RecitationRating.VERY_GOOD,
            passed: true,
            notes: 'الحفظ جيد، يحتاج تدريب على إظهار الغنة بمقدار حركتين.',
            sessionDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          },
          {
            student: student4._id,
            halaqah: student4.currentHalaqah,
            teacher: teacher2 ? teacher2._id : teacher1._id,
            sessionType: RecitationType.NEW_MEMORIZATION,
            fromSurah: 'الفلق',
            fromAyah: 1,
            toSurah: 'الناس',
            toAyah: 6,
            memorizationMistakes: 0,
            tajweedMistakes: 1,
            alertMistakes: 0,
            score: 98,
            rating: RecitationRating.EXCELLENT,
            passed: true,
            notes: 'ما شاء الله تبارك الله، تلقين ممتاز للأشبال والبراعم.',
            sessionDate: new Date(),
          },
        ];

        for (const s of sampleSessions) {
          const exists = await RecitationSession.findOne({
            student: s.student,
            fromSurah: s.fromSurah,
            toSurah: s.toSurah,
            fromAyah: s.fromAyah,
            toAyah: s.toAyah,
          });
          if (!exists) {
            await RecitationSession.create(s);
            console.log(`[Created]: Recitation session for student ${s.student}`);
          }
        }

        // 7. Seed Sample Attendance Records
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);

        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        yesterday.setUTCHours(0, 0, 0, 0);

        const teacherUser = teacher1;

        const sampleAttendance = [
          {
            student: student1._id,
            halaqah: student1.currentHalaqah,
            date: today,
            status: AttendanceStatus.PRESENT,
            notes: 'حاضر في الموعد المحدد ومشارك بفاعلية',
            recordedBy: teacherUser._id,
          },
          {
            student: student2._id,
            halaqah: student2.currentHalaqah,
            date: today,
            status: AttendanceStatus.PRESENT,
            notes: 'حاضر مبكراً',
            recordedBy: teacherUser._id,
          },
          {
            student: student3._id,
            halaqah: student3.currentHalaqah,
            date: today,
            status: AttendanceStatus.LATE,
            notes: 'تأخر 15 دقيقة بعذر الازدحام',
            recordedBy: teacherUser._id,
          },
          {
            student: student4._id,
            halaqah: student4.currentHalaqah,
            date: today,
            status: AttendanceStatus.EXCUSED,
            notes: 'عذر مرضي مقدم مسبقاً من ولي الأمر',
            recordedBy: teacherUser._id,
          },
          // Yesterday records
          {
            student: student1._id,
            halaqah: student1.currentHalaqah,
            date: yesterday,
            status: AttendanceStatus.PRESENT,
            notes: '',
            recordedBy: teacherUser._id,
          },
          {
            student: student2._id,
            halaqah: student2.currentHalaqah,
            date: yesterday,
            status: AttendanceStatus.PRESENT,
            notes: '',
            recordedBy: teacherUser._id,
          },
          {
            student: student3._id,
            halaqah: student3.currentHalaqah,
            date: yesterday,
            status: AttendanceStatus.PRESENT,
            notes: '',
            recordedBy: teacherUser._id,
          },
          {
            student: student4._id,
            halaqah: student4.currentHalaqah,
            date: yesterday,
            status: AttendanceStatus.ABSENT,
            notes: 'غياب بدون إشعار مسبق',
            recordedBy: teacherUser._id,
          },
        ];

        for (const att of sampleAttendance) {
          const exists = await AttendanceRecord.findOne({
            student: att.student,
            halaqah: att.halaqah,
            date: att.date,
          });
          if (!exists) {
            await AttendanceRecord.create(att);
            console.log(`[Created]: Attendance record for student ${att.student} (${att.status})`);
          }
        }
      }

      // 8. Seed Adaptive Weekly Plans for enrolled students
      console.log('\n[Seeding]: Seeding Adaptive Weekly Plans...');
      const adminUser = await User.findOne({ role: UserRole.ADMIN });
      const sundayThisWeek = new Date();
      sundayThisWeek.setDate(sundayThisWeek.getDate() - sundayThisWeek.getDay());
      sundayThisWeek.setUTCHours(0, 0, 0, 0);

      const activeStudentsForPlans = await Student.find({
        enrollmentStatus: EnrollmentStatus.ACTIVE,
        currentHalaqah: { $ne: null },
      }).populate('currentHalaqah');

      for (const st of activeStudentsForPlans) {
        const planExists = await WeeklyPlan.findOne({
          student: st._id,
          weekStartDate: sundayThisWeek,
        });

        if (!planExists) {
          const halaqahObj = st.currentHalaqah as any;
          const { dailyTargets, weekEndDate } = generateAdaptiveWeeklyTargets({
            weekStartDate: sundayThisWeek,
            targetPace: TargetPace.ONE_PAGE,
            startSurahNumber: 2, // Al-Baqarah
            startAyahNumber: 1,
            currentLevel: st.currentLevel,
            memorizedJuzCount: st.memorizedJuzCount || 0,
          });

          const creatorId = halaqahObj.teacher || adminUser?._id;
          if (!creatorId) continue;

          await WeeklyPlan.create({
            student: st._id,
            halaqah: halaqahObj._id,
            teacher: creatorId,
            weekStartDate: sundayThisWeek,
            weekEndDate,
            title: `خطة الحفظ والمراجعة الأسبوعية - ${st.currentLevel}`,
            targetPace: TargetPace.ONE_PAGE,
            dailyTargets,
            status: PlanStatus.ACTIVE,
            notes: 'خطة حفظ ومراجعة تكيفية منتظمة ومعتمدة من المحفّظ.',
            createdBy: creatorId,
          });
          console.log(`[Created]: Weekly plan for student ${st._id}`);
        }
      }
    }

    // 9. Seed Sample Financial Transactions (Mosque Donations & Halaqat Expenses)
    console.log('\n[Seeding]: Seeding Mosque Financial Transactions & Budgets...');
    const accountantUser = await User.findOne({ role: UserRole.ACCOUNTANT }) || await User.findOne({ role: UserRole.ADMIN });
    const halaqatList = await Halaqah.find();

    if (accountantUser && halaqatList.length > 0) {
      const h1 = halaqatList[0];
      const h2 = halaqatList[1] || halaqatList[0];
      const h3 = halaqatList[2] || halaqatList[0];

      const sampleFinance = [
        {
          receiptNumber: 'DON-2026-0001',
          type: TransactionType.INCOME,
          incomeCategory: IncomeCategory.MOSQUE_WAQF,
          amount: 5000,
          donorName: 'وقف أهل الخير لخدمة القرآن',
          donorPhone: '0599100200',
          targetHalaqah: null,
          paymentMethod: PaymentMethod.BANK_TRANSFER,
          notes: 'مخصص دعم وقفي عام لتشغيل حلقات القرآن بالمسجد',
          recordedBy: accountantUser._id,
          transactionDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
        },
        {
          receiptNumber: 'DON-2026-0002',
          type: TransactionType.INCOME,
          incomeCategory: IncomeCategory.HALAQAH_SPONSORSHIP,
          amount: 1800,
          donorName: 'الحاج عبد الله السعيد',
          donorPhone: '0599300400',
          targetHalaqah: h1._id,
          paymentMethod: PaymentMethod.CASH,
          notes: `كفالة ورعاية سنوية لـ ${h1.name}`,
          recordedBy: accountantUser._id,
          transactionDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        },
        {
          receiptNumber: 'DON-2026-0003',
          type: TransactionType.INCOME,
          incomeCategory: IncomeCategory.COMPETITION_SUPPORT,
          amount: 1200,
          donorName: 'فاعل خير',
          donorPhone: '',
          targetHalaqah: h2._id,
          paymentMethod: PaymentMethod.CASH,
          notes: 'دعم جوائز مسابقة إتقان سورة البقرة في المسجد',
          recordedBy: accountantUser._id,
          transactionDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        },
        {
          receiptNumber: 'DON-2026-0004',
          type: TransactionType.INCOME,
          incomeCategory: IncomeCategory.HALAQAH_SPONSORSHIP,
          amount: 1500,
          donorName: 'أم محمد (فاعلة خير)',
          donorPhone: '0599555666',
          targetHalaqah: h3._id,
          paymentMethod: PaymentMethod.BANK_TRANSFER,
          notes: `كفالة خاصة لحلقة البراعم والأشبال - ${h3.name}`,
          recordedBy: accountantUser._id,
          transactionDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        },
        // Expenses
        {
          receiptNumber: 'EXP-2026-0001',
          type: TransactionType.EXPENSE,
          expenseCategory: ExpenseCategory.TEACHER_HONORARIUM,
          amount: 600,
          beneficiaryName: 'الشيخ أحمد محمود (محفّظ)',
          targetHalaqah: h1._id,
          paymentMethod: PaymentMethod.CASH,
          notes: 'صرف إكرامية ومكافأة شهرية لمحفّظ حلقة النور الجامعة',
          recordedBy: accountantUser._id,
          transactionDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        },
        {
          receiptNumber: 'EXP-2026-0002',
          type: TransactionType.EXPENSE,
          expenseCategory: ExpenseCategory.STUDENT_PRIZES,
          amount: 350,
          beneficiaryName: 'مكتبة ومطبعة القدس',
          targetHalaqah: h2._id,
          paymentMethod: PaymentMethod.CASH,
          notes: 'شراء جوائز تكريمية ومصاحف مذهبة للمتفوقين في حلقة الإمام عاصم',
          recordedBy: accountantUser._id,
          transactionDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        },
        {
          receiptNumber: 'EXP-2026-0003',
          type: TransactionType.EXPENSE,
          expenseCategory: ExpenseCategory.HOSPITALITY_ACTIVITIES,
          amount: 180,
          beneficiaryName: 'تموينات المسجد والضيافة',
          targetHalaqah: h3._id,
          paymentMethod: PaymentMethod.CASH,
          notes: 'توفير مياه وضيافة تمر وعصائر للأشبال والبراعم بالحلقة',
          recordedBy: accountantUser._id,
          transactionDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        },
        {
          receiptNumber: 'EXP-2026-0004',
          type: TransactionType.EXPENSE,
          expenseCategory: ExpenseCategory.ROOM_EQUIPMENT,
          amount: 400,
          beneficiaryName: 'شركة الإيمان للصوتيات والتكييف',
          targetHalaqah: null,
          paymentMethod: PaymentMethod.CASH,
          notes: 'صيانة مكبرات الصوت والتكييف في قاعات الحلقات بالمسجد',
          recordedBy: accountantUser._id,
          transactionDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
      ];

      for (const ft of sampleFinance) {
        const exists = await FinancialTransaction.findOne({ receiptNumber: ft.receiptNumber });
        if (!exists) {
          await FinancialTransaction.create(ft);
          console.log(`[Created]: Financial Transaction ${ft.receiptNumber} (${ft.type}: ${ft.amount})`);
        }
      }
    }

    // 10. Seed Sample System & Role Notifications
    const existingNotificationCount = await Notification.countDocuments();
    if (existingNotificationCount === 0) {
      const sampleNotifications = [
        {
          title: 'إنذار تعثر ذكي (تراجع في الإتقان)',
          message: 'رصد محرك الذكاء الاصطناعي تراجعاً في نسبة إتقان الطالب عمر خالد إلى 68%، يُرجى الاطلاع على خطة الاستدراك.',
          type: NotificationType.ALERT,
          targetRole: UserRole.ADMIN,
          link: '/dashboard/alerts',
          isRead: false,
          readBy: [],
          createdAt: new Date(Date.now() - 15 * 60 * 1000), // 15 mins ago
        },
        {
          title: 'عذر غياب مقدم من ولي أمر',
          message: 'قدّم ولي أمر الطالب زياد النجار عذراً مسبقاً لغيابه عن جلسة الغد بسبب موعد طبي.',
          type: NotificationType.ATTENDANCE,
          targetRole: UserRole.TEACHER,
          link: '/dashboard/attendance',
          isRead: false,
          readBy: [],
          createdAt: new Date(Date.now() - 45 * 60 * 1000), // 45 mins ago
        },
        {
          title: 'قيد تبرع جديد لصندوق الحلقات',
          message: 'تم قيد تبرع كريم بقيمة 5,000 شيكل لكفالة حلقة الفجر المباركة برقم سند DON-2026-0002.',
          type: NotificationType.FINANCE,
          targetRole: UserRole.ACCOUNTANT,
          link: '/dashboard/finance',
          isRead: false,
          readBy: [],
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        },
        {
          title: 'اعتماد خطة حفظ أسبوعية جديدة',
          message: 'تم توليد خطة حفظ مخصصة جديدة للطالب يوسف المصري (بمعدل صفحتين أسبوعياً) وهي بانتظار المراجعة.',
          type: NotificationType.SYSTEM,
          targetRole: UserRole.TEACHER,
          link: '/dashboard/plans',
          isRead: true,
          readBy: [],
          createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
        },
      ];

      for (const notif of sampleNotifications) {
        await Notification.create(notif);
      }
      console.log(`[Created]: Seeded ${sampleNotifications.length} interactive notifications for bell testing.`);
    }

    console.log('\n[Seeding Complete]: All initial roles, halaqat, and student profiles are seeded successfully!');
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
