import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Halaqah } from '../models/Halaqah.js';
import { Student } from '../models/Student.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { RecitationSession } from '../models/RecitationSession.js';
import { UserRole } from '../types/auth.js';
import { AttendanceStatus } from '../types/attendance.js';
import {
  recordBulkAttendance,
  updateAttendanceRecord,
} from '../controllers/attendanceController.js';
import {
  createRecitation,
  getRecitationById,
  getStudentRecitationSummary,
  getRecitations,
  computeRecitationScoreAndRating,
} from '../controllers/recitationController.js';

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
  console.log('\n--- 🧪 STARTING MODULE 3 ATTENDANCE & RECITATION VERIFICATION ---\n');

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

  // 1. Fetch seed accounts
  const teacher1 = await User.findOne({ email: 'teacher@bayan.com' });
  const teacher2 = await User.findOne({ email: 'teacher2@bayan.com' });
  const studentUser1 = await User.findOne({ email: 'student@bayan.com' });
  const studentUser2 = await User.findOne({ email: 'student2@bayan.com' });
  const parent1 = await User.findOne({ email: 'parent@bayan.com' });

  const studentDoc1 = await Student.findOne({ user: studentUser1?._id });
  const studentDoc2 = await Student.findOne({ user: studentUser2?._id });
  const halaqah1 = await Halaqah.findOne({ teacher: teacher1?._id });
  const halaqah2 = await Halaqah.findOne({ teacher: teacher2?._id });

  assert(!!studentDoc1 && !!studentDoc2 && !!halaqah1 && !!halaqah2, 'Found required seed data for testing');

  if (!studentDoc1 || !studentDoc2 || !halaqah1 || !halaqah2 || !teacher1 || !teacher2) {
    console.error('Cannot proceed without seed data.');
    process.exit(1);
  }

  const student1UserObj = {
    id: studentUser1!._id.toString(),
    _id: studentUser1!._id,
    role: UserRole.STUDENT,
    email: studentUser1!.email,
  };

  const student2UserObj = {
    id: studentUser2!._id.toString(),
    _id: studentUser2!._id,
    role: UserRole.STUDENT,
    email: studentUser2!.email,
  };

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

  // Find or create a recitation session for student 2
  let session2 = await RecitationSession.findOne({ student: studentDoc2._id });
  if (!session2) {
    session2 = await RecitationSession.create({
      student: studentDoc2._id,
      halaqah: halaqah2._id,
      teacher: teacher2._id,
      fromSurah: 'الفاتحة',
      fromAyah: 1,
      toSurah: 'الفاتحة',
      toAyah: 7,
      score: 95,
      passed: true,
      sessionDate: new Date(),
    });
  }

  // Test 1: Student 1 attempts to read Student 2's recitation by ID -> 403 Forbidden
  {
    const { req, res, getStatusCode } = createMockReqRes(
      student1UserObj,
      { id: session2._id.toString() }
    );
    await getRecitationById(req, res);
    assert(getStatusCode() === 403, 'C1: Student 1 blocked from reading Student 2 recitation (403)');
  }

  // Test 2: Student 1 attempts to read Student 2's recitation summary -> 403 Forbidden
  {
    const { req, res, getStatusCode } = createMockReqRes(
      student1UserObj,
      { studentId: studentDoc2._id.toString() }
    );
    await getStudentRecitationSummary(req, res);
    assert(getStatusCode() === 403, 'C1: Student 1 blocked from reading Student 2 recitation summary (403)');
  }

  // Test 3: Teacher 1 queries getRecitations with halaqahId of Teacher 2 -> Scoped to Teacher 1 only
  {
    const { req, res, getStatusCode, getData } = createMockReqRes(
      teacher1UserObj,
      {},
      {},
      { halaqahId: halaqah2._id.toString() }
    );
    await getRecitations(req, res);
    assert(getStatusCode() === 200, 'C1: Teacher 1 recitation listing returned 200');
    const items = getData()?.data?.sessions || [];
    const hasH2Sessions = items.some((s: any) => s.halaqah?.id === halaqah2._id.toString());
    assert(!hasH2Sessions, 'C1: Teacher 1 query cannot bypass halaqah isolation via query params');
  }

  // Test 4: Teacher 1 attempts to update attendance record in Teacher 2's halaqah -> 403 Forbidden
  {
    // Find or create attendance record in halaqah 2
    let recordH2 = await AttendanceRecord.findOne({ halaqah: halaqah2._id });
    if (!recordH2) {
      recordH2 = await AttendanceRecord.create({
        student: studentDoc2._id,
        halaqah: halaqah2._id,
        date: new Date('2026-10-20'),
        status: AttendanceStatus.PRESENT,
        recordedBy: teacher2._id,
      });
    }

    const { req, res, getStatusCode } = createMockReqRes(
      teacher1UserObj,
      { id: recordH2._id.toString() },
      { status: AttendanceStatus.ABSENT }
    );
    await updateAttendanceRecord(req, res);
    assert(getStatusCode() === 403, 'C2: Teacher 1 blocked from updating attendance in Teacher 2 halaqah (403)');
  }

  // Test 5: Bulk attendance rejects outsider student not in halaqah -> 400 Bad Request
  {
    const outsiderStudent = (await Student.findOne({ currentHalaqah: { $ne: halaqah1._id } })) || {
      _id: '666666666666666666666666',
    };
    const { req, res, getStatusCode } = createMockReqRes(
      teacher1UserObj,
      {},
      {
        halaqahId: halaqah1._id.toString(),
        date: '2026-10-25',
        records: [
          { studentId: outsiderStudent._id.toString(), status: AttendanceStatus.PRESENT },
        ],
      }
    );
    await recordBulkAttendance(req, res);
    assert(getStatusCode() === 400, 'H2: Bulk attendance rejected student not enrolled in halaqah (400)');
  }

  // Test 6: Bulk attendance rejects future dates -> 400 Bad Request
  {
    const { req, res, getStatusCode } = createMockReqRes(
      teacher1UserObj,
      {},
      {
        halaqahId: halaqah1._id.toString(),
        date: '2028-01-01', // Far in future!
        records: [
          { studentId: studentDoc1._id.toString(), status: AttendanceStatus.PRESENT },
        ],
      }
    );
    await recordBulkAttendance(req, res);
    assert(getStatusCode() === 400, 'H1: Bulk attendance rejected future date (400)');
  }

  // Test 7: Recitation creation rejects fake Surah name -> 400 Bad Request
  {
    const { req, res, getStatusCode } = createMockReqRes(
      teacher1UserObj,
      {},
      {
        studentId: studentDoc1._id.toString(),
        halaqahId: halaqah1._id.toString(),
        fromSurah: 'سورة غير موجودة',
        fromAyah: 1,
        toSurah: 'الفاتحة',
        toAyah: 7,
      }
    );
    await createRecitation(req, res);
    assert(getStatusCode() === 400, 'H4: Recitation rejected invalid/fake Surah name (400)');
  }

  // Test 8: Recitation creation rejects impossible ayah number -> 400 Bad Request
  {
    const { req, res, getStatusCode } = createMockReqRes(
      teacher1UserObj,
      {},
      {
        studentId: studentDoc1._id.toString(),
        halaqahId: halaqah1._id.toString(),
        fromSurah: 'الفاتحة',
        fromAyah: 1,
        toSurah: 'الفاتحة',
        toAyah: 100, // Al-Fatiha only has 7 ayahs!
      }
    );
    await createRecitation(req, res);
    assert(getStatusCode() === 400, 'H4: Recitation rejected Ayah number (100) exceeding totalAyahs (7) (400)');
  }

  // Test 9: Score clamping in computeRecitationScoreAndRating
  {
    const overScore = computeRecitationScoreAndRating(0, 0, 0, 150);
    const underScore = computeRecitationScoreAndRating(0, 0, 0, -25);
    assert(overScore.score === 100, 'M1: Explicit score 150 clamped strictly to 100');
    assert(underScore.score === 0, 'M1: Explicit score -25 clamped strictly to 0');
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
