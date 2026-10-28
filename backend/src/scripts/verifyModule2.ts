import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import { UserRole } from '../types/auth.js';
import { HalaqahStatus } from '../types/halaqah.js';
import { getStudentsByHalaqah, getStudentsByParent } from '../controllers/studentController.js';
import { getEligibleStudentsForHalaqah, updateHalaqah } from '../controllers/halaqahController.js';
import { createRecitation, getHalaqahTodayRecitations } from '../controllers/recitationController.js';

dotenv.config();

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
  console.log('\n--- 🧪 STARTING MODULE 2 ISOLATION & BUSINESS LOGIC VERIFICATION ---\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName} ${detail ? `(${detail})` : ''}`);
      failed++;
    }
  }

  // 1. Fetch seed users and halaqat
  const teacher1 = await User.findOne({ email: 'teacher@bayan.com' });
  const teacher2 = await User.findOne({ email: 'teacher2@bayan.com' });
  const parent1 = await User.findOne({ email: 'parent@bayan.com' });
  const studentUser = await User.findOne({ email: 'student@bayan.com' });
  const halaqah1 = await Halaqah.findOne({ teacher: teacher1?._id });
  const halaqah2 = await Halaqah.findOne({ teacher: teacher2?._id });

  assert(!!teacher1 && !!teacher2 && !!halaqah1 && !!halaqah2, 'Found required seed data (2 teachers, 2 halaqat)');

  if (!teacher1 || !teacher2 || !halaqah1 || !halaqah2) {
    console.error('Cannot proceed without seed data.');
    process.exit(1);
  }

  const teacher1UserObj = {
    id: teacher1._id.toString(),
    _id: teacher1._id,
    role: UserRole.TEACHER,
    email: teacher1.email,
  };

  const teacher2UserObj = {
    id: teacher2._id.toString(),
    _id: teacher2._id,
    role: UserRole.TEACHER,
    email: teacher2.email,
  };

  // Test 1: Teacher 1 queries roster of Teacher 2's halaqah -> 403 Forbidden
  {
    const { req, res, getStatusCode } = createMockReqRes(
      teacher1UserObj,
      { halaqahId: halaqah2._id.toString() }
    );
    await getStudentsByHalaqah(req, res);
    assert(getStatusCode() === 403, 'C1: Teacher 1 blocked from fetching Teacher 2 halaqah roster (403)');
  }

  // Test 2: Teacher 1 queries roster of their OWN halaqah -> 200 OK
  {
    const { req, res, getStatusCode, getData } = createMockReqRes(
      teacher1UserObj,
      { halaqahId: halaqah1._id.toString() }
    );
    await getStudentsByHalaqah(req, res);
    assert(getStatusCode() === 200 && getData()?.success === true, 'C1: Teacher 1 allowed to fetch their own roster (200)');
  }

  // Test 3: Teacher 1 queries eligible students for Teacher 2's halaqah -> 403 Forbidden
  {
    const { req, res, getStatusCode } = createMockReqRes(
      teacher1UserObj,
      { id: halaqah2._id.toString() }
    );
    await getEligibleStudentsForHalaqah(req, res);
    assert(getStatusCode() === 403, 'C2: Teacher 1 blocked from inspecting Teacher 2 eligible students (403)');
  }

  // Test 4: Teacher 1 queries eligible students for their own halaqah -> studentPin is scrubbed
  {
    const { req, res, getStatusCode, getData } = createMockReqRes(
      teacher1UserObj,
      { id: halaqah1._id.toString() }
    );
    await getEligibleStudentsForHalaqah(req, res);
    assert(getStatusCode() === 200, 'C2: Teacher 1 gets eligible students for own halaqah (200)');
    const students = getData()?.data?.students || [];
    const hasPin = students.some((s: any) => s.user?.studentPin !== undefined);
    assert(!hasPin, 'C2: studentPin is strictly NOT projected/leaked in eligible students response');
  }

  // Test 5: Parent IDOR check in getStudentsByParent
  {
    const fakeParentId = '666666666666666666666666';
    const parentUserObj = {
      id: parent1?._id.toString(),
      _id: parent1?._id,
      role: UserRole.PARENT,
      email: parent1?.email,
    };
    const { req, res, getStatusCode } = createMockReqRes(
      parentUserObj,
      { parentId: fakeParentId }
    );
    await getStudentsByParent(req, res);
    assert(getStatusCode() === 403, 'H4: Parent blocked from querying students of another parent (403)');
  }

  // Test 6: Teacher 1 recording recitation for Teacher 2's halaqah -> 403 Forbidden
  {
    const studentInH2 = await Student.findOne({ currentHalaqah: halaqah2._id });
    if (studentInH2) {
      const { req, res, getStatusCode } = createMockReqRes(
        teacher1UserObj,
        {},
        {
          studentId: studentInH2._id.toString(),
          halaqahId: halaqah2._id.toString(),
          fromSurah: 'الفاتحة',
          fromAyah: 1,
          toSurah: 'الفاتحة',
          toAyah: 7,
        }
      );
      await createRecitation(req, res);
      assert(getStatusCode() === 403, 'H5: Teacher 1 blocked from recording recitation in Teacher 2 halaqah (403)');
    }
  }

  // Test 7: Teacher 1 attempting to record recitation for student outside their halaqah -> 400 Bad Request
  {
    const studentInH2 = await Student.findOne({ currentHalaqah: halaqah2._id });
    if (studentInH2) {
      const { req, res, getStatusCode } = createMockReqRes(
        teacher1UserObj,
        {},
        {
          studentId: studentInH2._id.toString(),
          halaqahId: halaqah1._id.toString(), // Teacher 1 halaqah, but student belongs to H2
          fromSurah: 'الفاتحة',
          fromAyah: 1,
          toSurah: 'الفاتحة',
          toAyah: 7,
        }
      );
      await createRecitation(req, res);
      assert(getStatusCode() === 400, 'H5: Blocked recording recitation for student not enrolled in halaqah (400)');
    }
  }

  // Test 8: Teacher 1 inspecting today recitations for Teacher 2 halaqah -> 403 Forbidden
  {
    const { req, res, getStatusCode } = createMockReqRes(
      teacher1UserObj,
      { halaqahId: halaqah2._id.toString() }
    );
    await getHalaqahTodayRecitations(req, res);
    assert(getStatusCode() === 403, 'H5: Teacher 1 blocked from viewing today recitations of Teacher 2 halaqah (403)');
  }

  console.log(`\n================================`);
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log(`================================\n`);

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
