/**
 * التحقق الشامل من دورة حياة الجلسة (Session Lifecycle Horizontal Sweep)
 * --------------------------------------------------------------------
 * يغطي كل حدث لتغيير الهوية في مصفوفة سياسة الجلسات على مستوى طبقة HTTP
 * (ملفات تعريف ارتباط حقيقية، وسلوك Set-Cookie/Clear-Cookie الفعلي):
 *   1. تغيير كلمة المرور للمرة الأولى يدوّر الجلسة (تنتهي الجلسة القديمة وتعمل الجديدة)
 *   2. تغيير كلمة المرور الذاتي يدوّر الجلسة
 *   3. إعادة تعيين كلمة المرور عبر OTP تبطل الجلسات السابقة
 *   4. رمز تبديل ولي الأمر (switch-token) يحمل tokenVersion مع استعادة ملف تعريف الارتباط للعودة لولي الأمر
 *   5. إعادة تعيين رمز PIN السريع تبطل رموز التبديل المعلّقة
 *   6. إعادة تعيين كلمة المرور من الإدارة / التعطيل / تغيير الدور / إعادة تعيين PIN / كلمة المرور المؤقتة
 *
 * التشغيل: npm run build && node dist/scripts/verifySessionLifecycle.js
 * يتطلب قاعدة بيانات MongoDB متاحة (يستخدم connectDB) — ولا يمس بيانات الإنتاج
 * باستثناء إنشاء وحذف مستخدمي verify.* المزروعين خاصته.
 */
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import { Server } from 'http';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Student } from '../models/Student.js';
import authRoutes from '../routes/authRoutes.js';
import parentRoutes from '../routes/parentRoutes.js';
import { UserRole } from '../types/auth.js';
import { StudentGender, StudentQuranLevel } from '../types/student.js';
import { envConfig } from '../config/env.js';

/**
 * عميل HTTP مزوّد بمخزن ملفات تعريف ارتباط (cookie jar) حقيقي، بحيث يتصرف
 * التدوير (Set-Cookie) والإنهاء (Clear-Cookie) تمامًا مثل جلسة المتصفح.
 */
class HttpCookieClient {
  private jar = new Map<string, string>();
  private callCount = 0;

  constructor(private baseUrl: string) {}

  snapshot(): Record<string, string> {
    return Object.fromEntries(this.jar);
  }

  restore(snapshot: Record<string, string>): void {
    this.jar = new Map(Object.entries(snapshot));
  }

  clear(): void {
    this.jar.clear();
  }

  get(name: string): string | undefined {
    return this.jar.get(name);
  }

  async call(method: string, path: string, body?: any) {
    // تدوير عنوان IP اصطناعي للعميل حتى لا يقيّد محدد معدل المصادقة عملية المسح الشامل
    this.callCount += 1;
    const syntheticIp = `10.77.${Math.floor(this.callCount / 20) % 250}.${(this.callCount % 20) + 1}`;
    const cookieHeader = [...this.jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');

    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': syntheticIp,
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    for (const setCookie of res.headers.getSetCookie()) {
      const [pair] = setCookie.split(';');
      const eq = pair.indexOf('=');
      if (eq > 0) {
        const name = pair.slice(0, eq).trim();
        const value = pair.slice(eq + 1).trim();
        const expired = /expires=Thu, 01 Jan 1970/i.test(setCookie);
        if (!value || expired) {
          this.jar.delete(name);
        } else {
          this.jar.set(name, value);
        }
      }
    }

    const data: any = await res.json().catch(() => null);
    return { status: res.status, data, code: (data?.code as string | undefined) ?? undefined };
  }
}

async function runTests() {
  await connectDB();
  console.log('\n--- 🧪 STARTING SESSION LIFECYCLE HORIZONTAL SWEEP VERIFICATION ---\n');

  let passed = 0;
  let failed = 0;
  let server!: Server;
  let baseUrl = '';
  const createdUserIds: string[] = [];
  let createdStudentId: string | null = null;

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

  const suffix = Date.now();
  const parentEmail = `verify.parent.${suffix}@bayan.test`;
  const adminEmail = `verify.admin.${suffix}@bayan.test`;
  const childEmail = `verify.child.${suffix}@bayan.test`;

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/parent', parentRoutes);

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr: any = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
  const client = new HttpCookieClient(baseUrl);

  try {
    // ----------------------------------------------------
    // البذر (SEED): مستخدمو verify.* مخصصون (يتم تنظيفهم في النهاية)
    // ----------------------------------------------------
    const adminUser = await User.create({
      name: 'مدير التحقق الآلي',
      email: adminEmail,
      phone: `050${Math.floor(1000000 + Math.random() * 9000000)}`,
      role: UserRole.ADMIN,
      passwordHash: await bcrypt.hash('Admin@Verify123', 10),
      isActive: true,
      tokenVersion: 0,
    });
    createdUserIds.push(adminUser._id.toString());

    const parentUser = await User.create({
      name: 'ولي أمر التحقق الآلي',
      email: parentEmail,
      phone: `050${Math.floor(1000000 + Math.random() * 9000000)}`,
      role: UserRole.PARENT,
      passwordHash: await bcrypt.hash('Temp@1234', 10),
      isActive: true,
      mustChangePassword: true,
      tokenVersion: 0,
    });
    createdUserIds.push(parentUser._id.toString());

    const childUser = await User.create({
      name: 'طالب التحقق الآلي',
      email: childEmail,
      phone: `050${Math.floor(1000000 + Math.random() * 9000000)}`,
      role: UserRole.STUDENT,
      studentPin: '4321',
      passwordHash: await bcrypt.hash('4321', 10),
      isActive: true,
      mustChangePassword: false,
      parent: parentUser._id,
      tokenVersion: 0,
    });
    createdUserIds.push(childUser._id.toString());

    const studentDoc = await Student.create({
      user: childUser._id,
      parent: parentUser._id,
      gender: StudentGender.MALE,
      currentLevel: StudentQuranLevel.TALQEEN_BEGINNER,
    });
    createdStudentId = studentDoc._id.toString();

    // =====================================================
    // المرحلة 1: تغيير كلمة المرور للمرة الأولى يدوّر الجلسة (الخطأ المُبلّغ عنه)
    // =====================================================
    console.log('\n[PHASE 1] First-time password change rotation');
    const login1 = await client.call('POST', '/api/auth/login', {
      email: parentEmail,
      password: 'Temp@1234',
    });
    assert('parent logs in with temp password (200 + session cookie)', login1.status === 200 && !!client.get('bayan_token'));
    const preRotation = client.snapshot();

    const firstChange = await client.call('POST', '/api/auth/first-time-change-password', {
      currentPassword: 'Temp@1234',
      newPassword: 'New@123456',
    });
    assert('first-time change succeeds (200)', firstChange.status === 200, firstChange.data);
    assert('first-time change ROTATES the session cookie', !!client.get('bayan_token') && client.get('bayan_token') !== preRotation.bayan_token);
    const rotated = client.snapshot();

    client.restore(preRotation);
    const meOld = await client.call('GET', '/api/auth/me');
    assert('OLD cookie is rejected after rotation (401 SESSION_INVALIDATED)', meOld.status === 401 && meOld.code === 'SESSION_INVALIDATED', meOld);

    client.restore(rotated);
    const meNew = await client.call('GET', '/api/auth/me');
    assert('NEW cookie accepted (200) and mustChangePassword cleared', meNew.status === 200 && meNew.data?.data?.mustChangePassword === false, meNew);

    // =====================================================
    // المرحلة 2: تغيير كلمة المرور الذاتي من الإعدادات يدوّر الجلسة
    // =====================================================
    console.log('\n[PHASE 2] Self password change rotation');
    const preSelfChange = client.snapshot();
    const selfChange = await client.call('POST', '/api/auth/change-password', {
      currentPassword: 'New@123456',
      newPassword: 'New2@123456',
    });
    assert('self change succeeds (200)', selfChange.status === 200, selfChange.data);
    assert('self change ROTATES the session cookie', !!client.get('bayan_token') && client.get('bayan_token') !== preSelfChange.bayan_token);
    const afterSelfChange = client.snapshot();

    client.restore(preSelfChange);
    const meOld2 = await client.call('GET', '/api/auth/me');
    assert('OLD cookie rejected after self change (401)', meOld2.status === 401 && meOld2.code === 'SESSION_INVALIDATED', meOld2);

    client.restore(afterSelfChange);
    const meNew2 = await client.call('GET', '/api/auth/me');
    assert('NEW cookie accepted after self change (200)', meNew2.status === 200, meNew2);

    // =====================================================
    // المرحلة 3: إعادة تعيين كلمة المرور عبر OTP تبطل الجلسات السابقة
    // =====================================================
    console.log('\n[PHASE 3] OTP reset invalidation');
    const preOtp = client.snapshot();
    const forgot = await client.call('POST', '/api/auth/forgot-password', { email: parentEmail });
    assert('forgot-password accepts the request (200)', forgot.status === 200, forgot.data);

    const withOtp = await User.findOne({ email: parentEmail }).select('+resetPasswordOtp');
    assert('OTP persisted in DB', !!withOtp?.resetPasswordOtp);
    const otpReset = await client.call('POST', '/api/auth/reset-password', {
      email: parentEmail,
      otp: withOtp?.resetPasswordOtp,
      newPassword: 'New3@123456',
    });
    assert('OTP reset succeeds (200)', otpReset.status === 200, otpReset.data);
    assert('OTP reset issues no session cookie (ends at the login page)', client.get('bayan_token') === preOtp.bayan_token);

    client.restore(preOtp);
    const meOld3 = await client.call('GET', '/api/auth/me');
    assert('pre-reset session rejected after OTP reset (401)', meOld3.status === 401, meOld3);

    // =====================================================
    // المرحلة 4: الانتحال (Impersonation) — رمز التبديل يحمل tokenVersion، وملف تعريف العودة يستعيد جلسة ولي الأمر
    // =====================================================
    console.log('\n[PHASE 4] Impersonation hardening + parent return flow');
    client.clear();
    const parentRelogin = await client.call('POST', '/api/auth/login', {
      email: parentEmail,
      password: 'New3@123456',
    });
    assert('parent re-login after OTP reset (200)', parentRelogin.status === 200, parentRelogin);
    const parentCookies = client.snapshot();

    const switchRes = await client.call('POST', `/api/parent/children/${createdStudentId}/switch-token`);
    assert('switch-token issued (200 + child session cookie)', switchRes.status === 200 && !!client.get('bayan_token'), switchRes.data);
    assert('parent return cookie stored (bayan_return_token)', !!client.get('bayan_return_token'));
    const switchSnapshot = client.snapshot();

    const meChild = await client.call('GET', '/api/auth/me');
    assert('impersonated session active as STUDENT (200)', meChild.status === 200 && meChild.data?.data?.role === 'STUDENT', meChild);

    const switchPayload: any = jwt.decode(client.get('bayan_token') ?? '');
    const childFresh = await User.findById(childUser._id);
    assert('switch token carries tokenVersion claim', !!switchPayload && typeof switchPayload.tokenVersion === 'number' && switchPayload.tokenVersion === childFresh?.tokenVersion, switchPayload);

    // ولي الأمر يعيد تعيين رمز PIN السريع للابن -> يجب أن تنتهي رموز التبديل المعلّقة
    client.restore(parentCookies);
    const quickPin = await client.call('PATCH', `/api/parent/children/${createdStudentId}/quick-pin`, { newPin: '8765' });
    assert('parent quick-PIN reset succeeds (200)', quickPin.status === 200, quickPin.data);

    client.restore(switchSnapshot);
    const meDeadSwitch = await client.call('GET', '/api/auth/me');
    assert('outstanding switch token invalidated by quick-PIN (401)', meDeadSwitch.status === 401 && meDeadSwitch.code === 'SESSION_INVALIDATED', meDeadSwitch);

    // انتهت جلسة الابن -> مسار 401 في الواجهة الأمامية يستدعي logout -> استعادة جلسة ولي الأمر
    client.restore({
      bayan_token: switchSnapshot.bayan_token,
      bayan_return_token: switchSnapshot.bayan_return_token,
    });
    const restoreLogout = await client.call('POST', '/api/auth/logout');
    assert('logout while impersonating restores the parent session', restoreLogout.status === 200 && restoreLogout.data?.data?.restoredParentSession === true, restoreLogout);
    assert('return cookie cleared after restore, active cookie is the parent token', !client.get('bayan_return_token') && client.get('bayan_token') === switchSnapshot.bayan_return_token);
    const meParent = await client.call('GET', '/api/auth/me');
    assert('restored parent session is live (200, role PARENT)', meParent.status === 200 && meParent.data?.data?.role === 'PARENT', meParent);
    const parentSession2 = client.snapshot();

    // =====================================================
    // المرحلة 5: تسجيل دخول الابن باستخدام رمز PIN الجديد
    // =====================================================
    console.log('\n[PHASE 5] Student PIN login');
    client.clear();
    const childLogin = await client.call('POST', '/api/auth/student-pin-login', { pin: '8765' });
    assert('child PIN login with the new PIN works (200)', childLogin.status === 200, childLogin.data);
    const childSession = client.snapshot();

    // =====================================================
    // المرحلة 6: إجراءات الإدارة — إعادة التعيين / تغيير الدور / التعطيل / إعادة تعيين PIN / كلمة المرور المؤقتة
    // =====================================================
    console.log('\n[PHASE 6] Admin events');
    client.clear();
    const adminLogin = await client.call('POST', '/api/auth/login', {
      email: adminEmail,
      password: 'Admin@Verify123',
    });
    assert('admin logs in (200)', adminLogin.status === 200, adminLogin.data);
    const adminSession = client.snapshot();

    // 6أ. إعادة تعيين كلمة المرور من قبل الإدارة
    const adminReset = await client.call('POST', `/api/auth/users/${parentUser._id}/reset-password`, { newPassword: 'Admin@Reset123' });
    assert('admin reset of parent password succeeds (200)', adminReset.status === 200, adminReset.data);

    client.restore(parentSession2);
    const meAfterAdminReset = await client.call('GET', '/api/auth/me');
    assert('parent live session rejected after admin reset (401 SESSION_INVALIDATED)', meAfterAdminReset.status === 401 && meAfterAdminReset.code === 'SESSION_INVALIDATED', meAfterAdminReset);

    client.clear();
    const parentRelogin2 = await client.call('POST', '/api/auth/login', { email: parentEmail, password: 'Admin@Reset123' });
    assert('parent re-login with admin-set password (200)', parentRelogin2.status === 200, parentRelogin2.data);
    const parentSession3 = client.snapshot();

    // 6ب. تغيير الدور يفرض إعادة تسجيل الدخول
    client.restore(adminSession);
    const roleChange = await client.call('PUT', `/api/auth/users/${parentUser._id}`, { role: 'SUPERVISOR' });
    assert('admin role change succeeds (200)', roleChange.status === 200, roleChange.data);

    client.restore(parentSession3);
    const meAfterRole = await client.call('GET', '/api/auth/me');
    assert('parent session rejected after role change (401 ROLE_CHANGED)', meAfterRole.status === 401 && meAfterRole.code === 'ROLE_CHANGED', meAfterRole);

    // 6ج. التعطيل ينهي الجلسات وتبقى منتهية حتى بعد إعادة التفعيل
    client.restore(adminSession);
    const deactivate = await client.call('PATCH', `/api/auth/users/${childUser._id}/toggle-status`);
    assert('admin deactivates the child (200)', deactivate.status === 200, deactivate.data);

    client.restore(childSession);
    const meDeactivated = await client.call('GET', '/api/auth/me');
    assert('deactivated child session rejected with ACCOUNT_DISABLED', meDeactivated.status === 401 && meDeactivated.code === 'ACCOUNT_DISABLED', meDeactivated);

    client.restore(adminSession);
    await client.call('PATCH', `/api/auth/users/${childUser._id}/toggle-status`);
    client.restore(childSession);
    const meReactivated = await client.call('GET', '/api/auth/me');
    assert('old session stays dead after reactivation (401 SESSION_INVALIDATED)', meReactivated.status === 401 && meReactivated.code === 'SESSION_INVALIDATED', meReactivated);

    // الرمز المميز القديم الذي يفتقر إلى حقل tokenVersion يجب أن ينتهي أيضًا بعد أي رفع للنسخة
    const legacyToken = jwt.sign(
      { id: childUser._id.toString(), userId: childUser._id.toString(), email: childEmail, role: UserRole.STUDENT },
      envConfig.jwtSecret,
      { expiresIn: '1h', algorithm: 'HS256' }
    );
    client.restore({ bayan_token: legacyToken });
    const meLegacy = await client.call('GET', '/api/auth/me');
    assert('legacy token without tokenVersion claim is rejected after a bump', meLegacy.status === 401, meLegacy);

    client.clear();
    const childRelogin = await client.call('POST', '/api/auth/student-pin-login', { pin: '8765' });
    assert('child can log in again after reactivation (200)', childRelogin.status === 200, childRelogin.data);
    const childSession2 = client.snapshot();

    // 6د. التغيير المباشر لرمز PIN من الإدارة يبطل الجلسات النشطة
    client.restore(adminSession);
    const pinChange = await client.call('PUT', `/api/auth/users/${childUser._id}`, { studentPin: '1357' });
    assert('admin direct PIN change succeeds (200)', pinChange.status === 200, pinChange.data);

    client.restore(childSession2);
    const meAfterPin = await client.call('GET', '/api/auth/me');
    assert('child live session rejected after admin PIN change (401)', meAfterPin.status === 401 && meAfterPin.code === 'SESSION_INVALIDATED', meAfterPin);

    client.clear();
    const childRelogin2 = await client.call('POST', '/api/auth/student-pin-login', { pin: '1357' });
    assert('child PIN login with admin-set PIN works (200)', childRelogin2.status === 200, childRelogin2.data);
    const childSession3 = client.snapshot();

    // 6هـ. توليد كلمة مرور مؤقتة يبطل الجلسات النشطة
    client.restore(adminSession);
    const tempPwd = await client.call('PUT', `/api/auth/users/${childUser._id}`, { resetPasswordToDefault: true });
    assert('admin temp-password generation succeeds and returns the credential', tempPwd.status === 200 && !!tempPwd.data?.data?.temporaryPassword, tempPwd.data);

    client.restore(childSession3);
    const meAfterTemp = await client.call('GET', '/api/auth/me');
    assert('child live session rejected after temp-password generation (401)', meAfterTemp.status === 401 && meAfterTemp.code === 'SESSION_INVALIDATED', meAfterTemp);

    client.clear();
    const childRelogin3 = await client.call('POST', '/api/auth/student-pin-login', {
      pin: tempPwd.data?.data?.temporaryPassword,
    });
    assert('child PIN login with the regenerated credential works (200)', childRelogin3.status === 200, childRelogin3.data);
  } catch (error) {
    console.error('\n💥 UNEXPECTED ERROR DURING SWEEP:', error);
    failed++;
  } finally {
    // ----------------------------------------------------
    // التنظيف: حذف جميع سجلات verify.* المزروعة
    // ----------------------------------------------------
    try {
      if (createdStudentId) {
        await Student.deleteOne({ _id: createdStudentId });
      }
      if (createdUserIds.length > 0) {
        await User.deleteMany({ _id: { $in: createdUserIds } });
      }
      console.log('\n🧹 Cleanup done (verify.* users + student record removed).');
    } catch (cleanupError) {
      console.error('⚠️ Cleanup failed:', cleanupError);
    }

    console.log(`\n--- 🏁 SWEEP COMPLETE: ${passed} passed, ${failed} failed ---\n`);
    server.close();
    await mongoose.disconnect();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests().catch((error) => {
  console.error('Fatal:', error);
  process.exit(1);
});
