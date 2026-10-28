import dotenv from 'dotenv';
import mongoose, { Types } from 'mongoose';
import express, { Request, Response } from 'express';
import { Server } from 'http';
import jwt from 'jsonwebtoken';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { Notification } from '../models/Notification.js';
import { CenterSettings } from '../models/CenterSettings.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { UserRole, JWTPayload } from '../types/auth.js';
import { NotificationType } from '../types/notification.js';
import { PlanStatus, DayOfWeek } from '../types/weeklyPlan.js';
import { AttendanceStatus } from '../types/attendance.js';
import {
  getParentChildren,
  updateChildQuickPin,
  submitAbsenceExcuse,
} from '../controllers/parentController.js';
import {
  getStudentJourney,
  toggleSelfPreparation,
} from '../controllers/studentPortalController.js';
import {
  getDashboardStats,
} from '../controllers/dashboardController.js';
import {
  sendCustomNotification,
  markNotificationAsRead,
} from '../controllers/notificationController.js';
import {
  getSettings,
  updateSettings,
  testAiConnection,
} from '../controllers/settingsController.js';
import dashboardRoutes from '../routes/dashboardRoutes.js';
import notificationRoutes from '../routes/notificationRoutes.js';
import settingsRoutes from '../routes/settingsRoutes.js';
import { envConfig } from '../config/env.js';

dotenv.config();

function createAuthHeader(user: any): Record<string, string> {
  const payload: any = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  };
  if (user.tokenVersion !== undefined) {
    payload.tokenVersion = user.tokenVersion;
  }
  const token = jwt.sign(payload, envConfig.jwtSecret, { algorithm: 'HS256', expiresIn: '1h' });
  return { Authorization: `Bearer ${token}` };
}

function createMockReqRes(user: any, params: any = {}, body: any = {}, query: any = {}) {
  let statusCode = 200;
  let responseData: any = null;

  const req: any = {
    user,
    params,
    body,
    query,
  };

  const res: any = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(data: any) {
      responseData = data;
      return this;
    },
    cookie() {
      return this;
    },
  };

  return {
    req,
    res,
    getStatusCode: () => statusCode,
    getData: () => responseData,
  };
}

async function runTests() {
  await connectDB();
  console.log('\n--- 🧪 STARTING MODULE 8 HORIZONTAL SWEEP VERIFICATION ---\n');

  let passed = 0;
  let failed = 0;

  function assert(description: string, condition: boolean, extraInfo: any = '') {
    if (condition) {
      console.log(`  ✅ PASS: ${description}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${description}`);
      if (extraInfo) console.error('     Details:', extraInfo);
      failed++;
    }
  }

  // Set up an express app for route-level middleware checks
  const app = express();
  app.use(express.json());

  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/settings', settingsRoutes);

  let server: Server;
  let baseUrl = '';

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr: any = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  try {
    // ----------------------------------------------------
    // PREPARATION & SEED DATA RETRIEVAL
    // ----------------------------------------------------
    const [teacher1, teacher2] = await User.find({ role: UserRole.TEACHER }).limit(2);
    if (!teacher1 || !teacher2) {
      throw new Error('Seed data required: at least two teachers');
    }

    let halaqah1 = await Halaqah.findOne({ teacher: teacher1._id });
    let halaqah2 = await Halaqah.findOne({ teacher: teacher2._id });

    if (!halaqah1) {
      halaqah1 = await Halaqah.create({
        name: 'حلقة الاختبار أ',
        teacher: teacher1._id,
        level: 'BEGINNER',
        schedule: 'Daily',
        room: '101',
        capacity: 15,
        currentEnrolledCount: 0,
      });
    }

    if (!halaqah2) {
      halaqah2 = await Halaqah.create({
        name: 'حلقة الاختبار ب',
        teacher: teacher2._id,
        level: 'INTERMEDIATE',
        schedule: 'Daily',
        room: '102',
        capacity: 15,
        currentEnrolledCount: 0,
      });
    }

    // Ensure students in halaqah 1 and halaqah 2
    let studentH1 = await Student.findOne({ currentHalaqah: halaqah1._id });
    if (!studentH1) {
      studentH1 = await Student.findOne();
      if (studentH1) {
        studentH1.currentHalaqah = halaqah1._id as any;
        await studentH1.save();
      }
    }

    let studentH2 = await Student.findOne({ _id: { $ne: studentH1?._id } });
    if (studentH2) {
      studentH2.currentHalaqah = halaqah2._id as any;
      await studentH2.save();
    }

    // Clean Parent user with NO linked children
    const cleanParentUser = await User.create({
      name: 'ولي أمر جديد تجريبي',
      email: `clean.parent.${Date.now()}@bayan.com`,
      phone: `050${Math.floor(1000000 + Math.random() * 9000000)}`,
      role: UserRole.PARENT,
      passwordHash: '$2a$10$wT0XhP2D6hL8e4m8w2b0..f9Gj2j0O3rZ6eKq4fT9e6f3b0c1d2e3',
      isActive: true,
      tokenVersion: 1,
    });

    // Parent user with ONE linked child
    const parentWithChildUser = await User.create({
      name: 'ولي أمر مرتبط',
      email: `linked.parent.${Date.now()}@bayan.com`,
      phone: `050${Math.floor(1000000 + Math.random() * 9000000)}`,
      role: UserRole.PARENT,
      passwordHash: '$2a$10$wT0XhP2D6hL8e4m8w2b0..f9Gj2j0O3rZ6eKq4fT9e6f3b0c1d2e3',
      isActive: true,
      tokenVersion: 1,
    });

    if (studentH1) {
      studentH1.parent = parentWithChildUser._id as any;
      await studentH1.save();
    }

    let adminUser = await User.findOne({ role: UserRole.ADMIN, isActive: true });
    if (!adminUser) {
      adminUser = await User.create({
        name: 'المشرف العام التجريبي',
        email: `admin.test.${Date.now()}@bayan.com`,
        phone: `050${Math.floor(1000000 + Math.random() * 9000000)}`,
        role: UserRole.ADMIN,
        passwordHash: '$2a$10$wT0XhP2D6hL8e4m8w2b0..f9Gj2j0O3rZ6eKq4fT9e6f3b0c1d2e3',
        isActive: true,
        tokenVersion: 1,
      });
    }

    let studentUser = studentH1?.user ? await User.findById(studentH1.user) : null;
    if (!studentUser) {
      studentUser = await User.create({
        name: 'طالب تجريبي للاختبار',
        email: `student.test.${Date.now()}@bayan.com`,
        phone: `050${Math.floor(1000000 + Math.random() * 9000000)}`,
        role: UserRole.STUDENT,
        passwordHash: '$2a$10$wT0XhP2D6hL8e4m8w2b0..f9Gj2j0O3rZ6eKq4fT9e6f3b0c1d2e3',
        isActive: true,
        tokenVersion: 1,
      });
    }

    console.log('--- 1️⃣ DOMAIN 1: PARENT PORTAL SECURITY & PIN SAFETY ---');

    // 1.1: Parent with 0 children must receive [] and NOT hijack existing students
    {
      const initialStudentH2Parent = studentH2?.parent;
      const { req, res, getStatusCode, getData } = createMockReqRes({
        id: cleanParentUser._id.toString(),
        role: UserRole.PARENT,
      });

      await getParentChildren(req, res);
      const statusCode = getStatusCode();
      const data = getData();

      assert(
        'getParentChildren returns 200 with empty array for parent with no children',
        statusCode === 200 && Array.isArray(data.data) && data.data.length === 0,
        { statusCode, data }
      );

      // Verify that no student in DB had their parent modified to cleanParentUser
      const hijackedStudents = await Student.countDocuments({ parent: cleanParentUser._id });
      assert(
        'Zero students were hijacked or adopted by the childless parent',
        hijackedStudents === 0,
        { hijackedStudents }
      );

      // Double-check studentH2 was not modified
      if (studentH2) {
        const recheckH2 = await Student.findById(studentH2._id);
        assert(
          'Student H2 parent linkage remains completely untouched',
          String(recheckH2?.parent) === String(initialStudentH2Parent)
        );
      }
    }

    // 1.2: updateChildQuickPin validation & tokenVersion invalidation
    {
      // Invalid ObjectId returns 400
      const { req: req1, res: res1, getStatusCode: getCode1 } = createMockReqRes(
        { id: parentWithChildUser._id.toString(), role: UserRole.PARENT },
        { studentId: 'invalid-id' },
        { newPin: '1234' }
      );
      await updateChildQuickPin(req1, res1);
      assert('updateChildQuickPin rejects invalid ObjectId with 400', getCode1() === 400);

      // Invalid PIN format returns 400
      const { req: req2, res: res2, getStatusCode: getCode2 } = createMockReqRes(
        { id: parentWithChildUser._id.toString(), role: UserRole.PARENT },
        { studentId: studentH1?._id.toString() },
        { newPin: 'abc' }
      );
      await updateChildQuickPin(req2, res2);
      assert('updateChildQuickPin rejects non-numeric or non-4-digit PIN with 400', getCode2() === 400);

      // Valid update increments tokenVersion
      if (studentH1 && studentH1.user) {
        const studentUserBefore = await User.findById(studentH1.user);
        const initialVersion = studentUserBefore?.tokenVersion || 0;

        const uniquePin = `${Math.floor(1000 + Math.random() * 8999)}`;
        const { req: req3, res: res3, getStatusCode: getCode3 } = createMockReqRes(
          { id: parentWithChildUser._id.toString(), role: UserRole.PARENT },
          { studentId: studentH1._id.toString() },
          { newPin: uniquePin }
        );
        await updateChildQuickPin(req3, res3);
        assert('updateChildQuickPin succeeds with 200 for valid child PIN', getCode3() === 200);

        const studentUserAfter = await User.findById(studentH1.user);
        assert(
          'updateChildQuickPin increments child User tokenVersion to invalidate existing sessions',
          (studentUserAfter?.tokenVersion || 0) === initialVersion + 1,
          { before: initialVersion, after: studentUserAfter?.tokenVersion }
        );
      }
    }

    // 1.3: submitAbsenceExcuse date bounds & validation
    {
      // Invalid ObjectId
      const { req: req1, res: res1, getStatusCode: getCode1 } = createMockReqRes(
        { id: parentWithChildUser._id.toString(), role: UserRole.PARENT },
        { studentId: 'not-an-id' },
        { date: '2026-10-25', reason: 'سفر عائلي' }
      );
      await submitAbsenceExcuse(req1, res1);
      assert('submitAbsenceExcuse rejects invalid ObjectId with 400', getCode1() === 400);

      // Date more than 30 days in the past
      const pastDate = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const { req: req2, res: res2, getStatusCode: getCode2 } = createMockReqRes(
        { id: parentWithChildUser._id.toString(), role: UserRole.PARENT },
        { studentId: studentH1?._id.toString() },
        { date: pastDate, reason: 'مرض قديم' }
      );
      await submitAbsenceExcuse(req2, res2);
      assert('submitAbsenceExcuse rejects date older than 30 days with 400', getCode2() === 400);

      // Date more than 14 days in the future
      const futureDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const { req: req3, res: res3, getStatusCode: getCode3 } = createMockReqRes(
        { id: parentWithChildUser._id.toString(), role: UserRole.PARENT },
        { studentId: studentH1?._id.toString() },
        { date: futureDate, reason: 'سفر بعيد' }
      );
      await submitAbsenceExcuse(req3, res3);
      assert('submitAbsenceExcuse rejects date beyond 14 days future with 400', getCode3() === 400);

      // Valid absence excuse
      const validDate = new Date().toISOString().split('T')[0];
      const { req: req4, res: res4, getStatusCode: getCode4, getData: getData4 } = createMockReqRes(
        { id: parentWithChildUser._id.toString(), role: UserRole.PARENT },
        { studentId: studentH1?._id.toString() },
        { date: validDate, reason: 'وعكة صحية طارئة' }
      );
      await submitAbsenceExcuse(req4, res4);
      assert('submitAbsenceExcuse succeeds with 200 within valid date window', getCode4() === 200);
      assert(
        'Attendance record created with status EXCUSED',
        getData4()?.data?.status === AttendanceStatus.EXCUSED
      );
    }

    console.log('\n--- 2️⃣ DOMAIN 2: STUDENT PORTAL JOURNEY ISOLATION & PREPARATION ---');

    // 2.1: Parent journey isolation
    {
      // Parent with 0 children
      const { req: req1, res: res1, getStatusCode: getCode1 } = createMockReqRes(
        { id: cleanParentUser._id.toString(), role: UserRole.PARENT },
        {},
        {},
        {}
      );
      await getStudentJourney(req1, res1);
      assert(
        'Parent with 0 children requesting journey receives 404 (no demo fallback)',
        getCode1() === 404
      );

      // Parent requesting stranger child
      if (studentH2) {
        const { req: req2, res: res2, getStatusCode: getCode2 } = createMockReqRes(
          { id: parentWithChildUser._id.toString(), role: UserRole.PARENT },
          {},
          {},
          { studentId: studentH2._id.toString() }
        );
        await getStudentJourney(req2, res2);
        assert(
          'Parent requesting stranger student journey receives 404',
          getCode2() === 404
        );
      }
    }

    // 2.2: Teacher journey isolation
    {
      if (studentH2) {
        // Teacher 1 requesting student H2 (who is in Teacher 2's halaqah)
        const { req: req1, res: res1, getStatusCode: getCode1, getData: getData1 } = createMockReqRes(
          { id: teacher1._id.toString(), role: UserRole.TEACHER },
          {},
          {},
          { studentId: studentH2._id.toString() }
        );
        await getStudentJourney(req1, res1);
        assert(
          'Teacher requesting journey of student outside their halaqat receives 404',
          getCode1() === 404 && getData1()?.message?.includes('غير موجود ضمن حلقاتك'),
          { status: getCode1(), message: getData1()?.message }
        );
      }

      // Teacher 1 requesting own student
      if (studentH1) {
        const { req: req2, res: res2, getStatusCode: getCode2, getData: getData2 } = createMockReqRes(
          { id: teacher1._id.toString(), role: UserRole.TEACHER },
          {},
          {},
          { studentId: studentH1._id.toString() }
        );
        await getStudentJourney(req2, res2);
        assert(
          'Teacher requesting own halaqah student journey succeeds with 200',
          getCode2() === 200
        );

        // Teacher switcher list must NOT contain studentH2
        const switcherStudents = getData2()?.data?.availableStudents || [];
        const hasOutsider = switcherStudents.some((s: any) => s.id === studentH2?._id.toString());
        assert(
          'Teacher switcher list is strictly filtered to teacher halaqat students',
          !hasOutsider,
          { switcherCount: switcherStudents.length }
        );
      }
    }

    // 2.3: toggleSelfPreparation strict isolation
    {
      // Create a weekly plan for studentH1
      let testPlan = await WeeklyPlan.findOne({ student: studentH1?._id });
      if (!testPlan && studentH1) {
        testPlan = await WeeklyPlan.create({
          student: studentH1._id,
          halaqah: halaqah1._id,
          createdByType: 'TEACHER',
          createdByTeacher: teacher1._id,
          weekStartDate: new Date(),
          weekEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          status: PlanStatus.ACTIVE,
          dailyTargets: [
            {
              dayOfWeek: DayOfWeek.SUNDAY,
              targetType: 'MEMORIZATION',
              fromSurah: 'الفاتحة',
              toSurah: 'الفاتحة',
              fromAyah: 1,
              toAyah: 7,
              targetPagesCount: 1,
              status: 'PENDING',
            },
          ],
        });
      }

      if (testPlan) {
        // Teacher 2 (outsider) attempting to toggle preparation on studentH1
        const { req: req1, res: res1, getStatusCode: getCode1 } = createMockReqRes(
          { id: teacher2._id.toString(), role: UserRole.TEACHER },
          {},
          {
            planId: testPlan._id.toString(),
            studentId: studentH1?._id.toString(),
            dayOfWeek: DayOfWeek.SUNDAY,
            prepared: true,
          }
        );
        await toggleSelfPreparation(req1, res1);
        assert(
          'Teacher 2 cannot toggle self-preparation for student in Teacher 1 halaqah (404)',
          getCode1() === 404
        );

        // Parent with clean account (childless) attempting to toggle preparation on studentH1
        const { req: req2, res: res2, getStatusCode: getCode2 } = createMockReqRes(
          { id: cleanParentUser._id.toString(), role: UserRole.PARENT },
          {},
          {
            planId: testPlan._id.toString(),
            studentId: studentH1?._id.toString(),
            dayOfWeek: DayOfWeek.SUNDAY,
            prepared: true,
          }
        );
        await toggleSelfPreparation(req2, res2);
        assert(
          'Unrelated parent cannot toggle self-preparation for stranger student (404)',
          getCode2() === 404
        );

        // Student H1 user toggling their own preparation
        if (studentH1?.user) {
          const { req: req3, res: res3, getStatusCode: getCode3, getData: getData3 } = createMockReqRes(
            { id: studentH1.user.toString(), role: UserRole.STUDENT },
            {},
            {
              planId: testPlan._id.toString(),
              dayOfWeek: DayOfWeek.SUNDAY,
              prepared: true,
            }
          );
          await toggleSelfPreparation(req3, res3);
          assert(
            'Student can successfully toggle their own daily self-preparation (200)',
            getCode3() === 200 && getData3()?.data?.notes?.includes('[تم التحضير المنزلي من الطالب بنجاح]')
          );
        }
      }
    }

    console.log('\n--- 3️⃣ DOMAIN 3: DASHBOARD STATS ACCESS CONTROL & PII SAFETY ---');

    // 3.1: Dashboard stats route protection
    {
      const freshStudent = await User.findById(studentUser._id);
      const freshTeacher = await User.findById(teacher1._id);

      const resParent = await fetch(`${baseUrl}/api/dashboard/stats`, {
        headers: { ...createAuthHeader(cleanParentUser) },
      });
      assert(
        'Parent receives 403 Forbidden on GET /api/dashboard/stats',
        resParent.status === 403,
        { status: resParent.status }
      );

      const resStudent = await fetch(`${baseUrl}/api/dashboard/stats`, {
        headers: { ...createAuthHeader(freshStudent) },
      });
      assert(
        'Student receives 403 Forbidden on GET /api/dashboard/stats',
        resStudent.status === 403,
        { status: resStudent.status }
      );

      const resTeacher = await fetch(`${baseUrl}/api/dashboard/stats`, {
        headers: { ...createAuthHeader(freshTeacher) },
      });
      assert(
        'Teacher receives 200 OK on GET /api/dashboard/stats',
        resTeacher.status === 200,
        { status: resTeacher.status }
      );

      // Verify no teacher phone/email leaked in topHalaqat
      const teacherJson: any = await resTeacher.json();
      const topHalaqat = teacherJson?.data?.topHalaqat || [];
      const hasLeakedContact = topHalaqat.some(
        (h: any) => h.email !== undefined || h.phone !== undefined
      );
      assert(
        'Dashboard topHalaqat does not expose teacher email or phone',
        !hasLeakedContact && topHalaqat.length > 0
      );
    }

    console.log('\n--- 4️⃣ DOMAIN 4: NOTIFICATIONS SCOPING & SANITIZATION ---');

    // 4.1: POST /api/notifications/send route guard
    {
      const resParentSend = await fetch(`${baseUrl}/api/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...createAuthHeader(cleanParentUser),
        },
        body: JSON.stringify({
          targetType: 'ADMINISTRATION',
          title: 'رسالة تجريبية',
          message: 'نص تجريبي',
        }),
      });
      assert(
        'Parent receives 403 Forbidden on POST /api/notifications/send',
        resParentSend.status === 403
      );
    }

    // 4.2: Teacher scoping in notificationController
    {
      // Teacher 1 sending notification to studentH2 (who is in Teacher 2's halaqah)
      if (studentH2) {
        const { req: req1, res: res1, getStatusCode: getCode1 } = createMockReqRes(
          { id: teacher1._id.toString(), name: teacher1.name, role: UserRole.TEACHER },
          {},
          {
            targetType: 'STUDENT',
            recipientId: studentH2._id.toString(),
            title: 'تنبيه تسميع',
            message: 'يرجى مراجعة الورد اليومي',
          }
        );
        await sendCustomNotification(req1, res1);
        assert(
          'Teacher receives 403 when trying to notify a student outside their halaqat',
          getCode1() === 403
        );
      }

      // Teacher 1 sending notification to cleanParentUser (who has no child in teacher 1 halaqat)
      {
        const { req: req2, res: res2, getStatusCode: getCode2 } = createMockReqRes(
          { id: teacher1._id.toString(), name: teacher1.name, role: UserRole.TEACHER },
          {},
          {
            targetType: 'PARENT',
            recipientId: cleanParentUser._id.toString(),
            title: 'رسالة لولي أمر',
            message: 'متابعة أداء الطالب',
          }
        );
        await sendCustomNotification(req2, res2);
        assert(
          'Teacher receives 403 when trying to notify a parent with no children in their halaqat',
          getCode2() === 403
        );
      }

      // Teacher 1 sending notification to parentWithChildUser (has child in halaqah 1)
      {
        const { req: req3, res: res3, getStatusCode: getCode3 } = createMockReqRes(
          { id: teacher1._id.toString(), name: teacher1.name, role: UserRole.TEACHER },
          {},
          {
            targetType: 'PARENT',
            recipientId: parentWithChildUser._id.toString(),
            title: 'تقرير إتقان الطالب',
            message: 'أداء ابنكم ممتاز اليوم في حلقة القرآن',
            link: '/dashboard/recitations',
          }
        );
        await sendCustomNotification(req3, res3);
        assert(
          'Teacher successfully sends notification to parent with child in their halaqah (200)',
          getCode3() === 200
        );
      }
    }

    // 4.3: Private notification read protection
    {
      const privateNotif = await Notification.create({
        recipient: teacher1._id,
        targetRole: null,
        title: 'رسالة خاصة بالمعلم 1',
        message: 'محتوى سري',
        type: NotificationType.SYSTEM,
      });

      // Teacher 2 attempting to mark Teacher 1's private notification as read
      const { req: req1, res: res1, getStatusCode: getCode1 } = createMockReqRes(
        { id: teacher2._id.toString(), role: UserRole.TEACHER },
        { id: privateNotif._id.toString() }
      );
      await markNotificationAsRead(req1, res1);
      assert(
        'User cannot mark another user private notification as read (403 Forbidden)',
        getCode1() === 403
      );

      // Teacher 1 (recipient) marking it as read
      const { req: req2, res: res2, getStatusCode: getCode2 } = createMockReqRes(
        { id: teacher1._id.toString(), role: UserRole.TEACHER },
        { id: privateNotif._id.toString() }
      );
      await markNotificationAsRead(req2, res2);
      assert(
        'Target recipient can successfully mark their private notification as read (200)',
        getCode2() === 200
      );
    }

    // 4.4: Title, message, and URL validation
    {
      // Title > 200 chars
      const longTitle = 'أ'.repeat(205);
      const { req: req1, res: res1, getStatusCode: getCode1 } = createMockReqRes(
        { id: adminUser._id.toString(), name: adminUser.name, role: UserRole.ADMIN },
        {},
        { targetType: 'ADMINISTRATION', title: longTitle, message: 'اختبار' }
      );
      await sendCustomNotification(req1, res1);
      assert('Notification title exceeding 200 characters rejected with 400', getCode1() === 400);

      // Unsafe external link
      const { req: req2, res: res2, getStatusCode: getCode2 } = createMockReqRes(
        { id: adminUser._id.toString(), name: adminUser.name, role: UserRole.ADMIN },
        {},
        {
          targetType: 'ADMINISTRATION',
          title: 'رابط غير آمن',
          message: 'تفقد هذا',
          link: 'javascript:alert(1)',
        }
      );
      await sendCustomNotification(req2, res2);
      assert(
        'Unsafe javascript/external protocol link in notification rejected with 400',
        getCode2() === 400
      );
    }

    console.log('\n--- 5️⃣ DOMAIN 5: SETTINGS PROTECTION, MASS-ASSIGNMENT & AI TEST ---');

    // 5.1: Settings route authorization
    {
      const freshAdmin = await User.findById(adminUser._id);
      const resParentSettings = await fetch(`${baseUrl}/api/settings`, {
        headers: { ...createAuthHeader(cleanParentUser) },
      });
      assert(
        'Parent receives 403 Forbidden on GET /api/settings',
        resParentSettings.status === 403
      );

      const resAdminSettings = await fetch(`${baseUrl}/api/settings`, {
        headers: { ...createAuthHeader(freshAdmin) },
      });
      assert(
        'Admin receives 200 OK on GET /api/settings',
        resAdminSettings.status === 200,
        { status: resAdminSettings.status }
      );
    }

    // 5.2: updateSettings mass-assignment protection with Zod
    {
      // Attempting mass assignment of arbitrary field
      const { req: req1, res: res1, getStatusCode: getCode1 } = createMockReqRes(
        { id: adminUser._id.toString(), role: UserRole.ADMIN },
        {},
        { centerName: 'مركز بَيَان القرآني المطور', maliciousInjection: true }
      );
      await updateSettings(req1, res1);
      assert(
        'updateSettings rejects unrecognized mass-assignment fields with 400',
        getCode1() === 400
      );

      // Attempting invalid academic policy score
      const { req: req2, res: res2, getStatusCode: getCode2 } = createMockReqRes(
        { id: adminUser._id.toString(), role: UserRole.ADMIN },
        {},
        { academicPolicy: { minimumPassingScore: 30 } }
      );
      await updateSettings(req2, res2);
      assert(
        'updateSettings rejects minimumPassingScore < 50 with 400',
        getCode2() === 400
      );

      // Valid update
      const { req: req3, res: res3, getStatusCode: getCode3, getData: getData3 } = createMockReqRes(
        { id: adminUser._id.toString(), role: UserRole.ADMIN },
        {},
        {
          centerName: 'مَرْكَزُ بَيَانٍ المعتمد',
          slogan: 'تعليم القرآن الكريم وغرس مبادئه',
          academicPolicy: {
            minimumPassingScore: 85,
            maxMemorizationMistakesAllowed: 2,
            maxTajweedMistakesAllowed: 4,
          },
        }
      );
      await updateSettings(req3, res3);
      assert(
        'updateSettings succeeds with 200 for valid schema payload',
        getCode3() === 200 && getData3()?.data?.centerName === 'مَرْكَزُ بَيَانٍ المعتمد'
      );
    }

    // 5.3: testAiConnection verification
    {
      // When GEMINI_API_KEY is not set or testAiConnection is executed
      const originalKey = envConfig.geminiApiKey;
      (envConfig as any).geminiApiKey = '';
      delete process.env.GEMINI_API_KEY;

      const { req: req1, res: res1, getStatusCode: getCode1 } = createMockReqRes(
        { id: adminUser._id.toString(), role: UserRole.ADMIN }
      );
      await testAiConnection(req1, res1);
      assert(
        'testAiConnection returns 400 gracefully if GEMINI_API_KEY is missing',
        getCode1() === 400
      );

      (envConfig as any).geminiApiKey = originalKey;
      process.env.GEMINI_API_KEY = originalKey;
    }

    // CLEANUP TEMPORARY TEST USERS
    await User.deleteMany({
      _id: { $in: [cleanParentUser._id, parentWithChildUser._id] },
    });

  } catch (err: any) {
    console.error('Test Suite Fatal Error:', err);
    failed++;
  } finally {
    if (server!) {
      server.close();
    }
    await mongoose.disconnect();
  }

  console.log('\n======================================================');
  console.log(`📊 MODULE 8 VERIFICATION SUMMARY:`);
  console.log(`   Passed: ${passed}`);
  console.log(`   Failed: ${failed}`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests();
