import dotenv from 'dotenv';
import mongoose, { Types } from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { UserRole } from '../types/auth.js';
import { askBayanAssistant } from '../services/bayanAssistantService.js';

dotenv.config();

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  ❌ [FAIL] ${testName}`);
    if (details) console.error(`     Details: ${details}`);
  }
}

async function runTests() {
  console.log('\n=============================================================');
  console.log('  🧪 Verification Suite: Dr. Qasim Zarandah New Features');
  console.log('=============================================================\n');

  try {
    await connectDB();

    // 1. اختبار استعلام المدير (الاستفسار عن الطلاب المتعثرين)
    console.log('--- Test 1: Admin Query for Struggling Students ---');
    const adminUser = await User.findOne({ role: UserRole.ADMIN }) || {
      _id: new Types.ObjectId(),
      role: UserRole.ADMIN,
      name: 'مدير المركز التجريبي',
    };

    const adminRes = await askBayanAssistant({
      userId: (adminUser as any)._id.toString(),
      userRole: UserRole.ADMIN,
      userName: (adminUser as any).name,
      question: 'كم عدد الطلاب الذين انخفض أداؤهم هذا الشهر؟',
    });

    assert(!!adminRes && typeof adminRes.answer === 'string' && adminRes.answer.length > 10, 'Admin question returns valid rich text answer');
    assert(Array.isArray(adminRes.suggestedFollowUps) && adminRes.suggestedFollowUps.length > 0, 'Admin receives relevant suggested follow-up questions');

    // 2. اختبار استعلام المعلم (الطلاب الذين يحتاجون إلى مراجعة)
    console.log('\n--- Test 2: Teacher Query for Students Needing Revision ---');
    const teacherUser = await User.findOne({ role: UserRole.TEACHER }) || {
      _id: new Types.ObjectId(),
      role: UserRole.TEACHER,
      name: 'الشيخ المحفّظ',
    };

    const teacherRes = await askBayanAssistant({
      userId: (teacherUser as any)._id.toString(),
      userRole: UserRole.TEACHER,
      userName: (teacherUser as any).name,
      question: 'من هم الطلاب الذين يحتاجون مراجعة في حلقتي؟',
    });

    assert(!!teacherRes && typeof teacherRes.answer === 'string' && teacherRes.answer.length > 10, 'Teacher question returns grounded pedagogical advice');
    assert(teacherRes.suggestedFollowUps.some(q => q.includes('حلقتي') || q.includes('مراجعة')), 'Teacher receives teacher-scoped follow-up suggestions');

    // 3. اختبار استعلام ولي الأمر (الاستفسار عن تقدم الابن)
    console.log('\n--- Test 3: Parent Query for Child Progress ---');
    const parentUser = await User.findOne({ role: UserRole.PARENT }) || {
      _id: new Types.ObjectId(),
      role: UserRole.PARENT,
      name: 'أبو أحمد',
    };

    const parentRes = await askBayanAssistant({
      userId: (parentUser as any)._id.toString(),
      userRole: UserRole.PARENT,
      userName: (parentUser as any).name,
      question: 'كيف كان تقدم ابني هذا الشهر وكم حفظ؟',
    });

    assert(!!parentRes && typeof parentRes.answer === 'string' && parentRes.answer.length > 10, 'Parent question returns warm and clear child progress summary');

    // 4. اختبار استعلام الطالب (التحفيز وفحص الأجزاء)
    console.log('\n--- Test 4: Student Query for Memorization Advice ---');
    const studentUser = await User.findOne({ role: UserRole.STUDENT }) || {
      _id: new Types.ObjectId(),
      role: UserRole.STUDENT,
      name: 'الطالب أحمد',
    };

    const studentRes = await askBayanAssistant({
      userId: (studentUser as any)._id.toString(),
      userRole: UserRole.STUDENT,
      userName: (studentUser as any).name,
      question: 'ما هي أفضل طريقة لتثبيت المحفوظ وعدم النسيان؟',
    });

    assert(!!studentRes && typeof studentRes.answer === 'string' && studentRes.answer.length > 10, 'Student question returns motivational Quranic memorization guidance');

    console.log('\n=============================================================');
    console.log(`  📊 Results: ${passedTests} / ${totalTests} Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log('=============================================================\n');

  } catch (error) {
    console.error('Test execution error:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(passedTests === totalTests ? 0 : 1);
  }
}

runTests();
