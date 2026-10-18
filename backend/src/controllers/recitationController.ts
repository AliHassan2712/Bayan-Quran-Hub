import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { RecitationSession } from '../models/RecitationSession.js';
import { Student } from '../models/Student.js';
import { Halaqah } from '../models/Halaqah.js';
import { User } from '../models/User.js';
import { UserRole } from '../types/auth.js';
import {
  RecitationType,
  RecitationRating,
  CreateRecitationPayload,
  UpdateRecitationPayload,
} from '../types/recitation.js';
import { getSurahByNameOrNumber } from '../constants/quranData.js';

/**
 * Helper to compute score and rating based on mistakes if not explicitly provided
 */
export const computeRecitationScoreAndRating = (
  memorizationMistakes: number = 0,
  tajweedMistakes: number = 0,
  alertMistakes: number = 0,
  explicitScore?: number,
  explicitRating?: RecitationRating
): { score: number; rating: RecitationRating; passed: boolean } => {
  let score = explicitScore;

  if (score === undefined || score === null) {
    // 3 points deducted per memorization mistake, 1.5 per tajweed mistake, 0.5 per alert
    const deductions = memorizationMistakes * 3 + tajweedMistakes * 1.5 + alertMistakes * 0.5;
    score = Math.max(0, Math.min(100, Math.round(100 - deductions)));
  }

  let rating = explicitRating;
  if (!rating) {
    if (score >= 95) rating = RecitationRating.EXCELLENT;
    else if (score >= 85) rating = RecitationRating.VERY_GOOD;
    else if (score >= 75) rating = RecitationRating.GOOD;
    else if (score >= 65) rating = RecitationRating.ACCEPTABLE;
    else rating = RecitationRating.NEEDS_REPETITION;
  }

  const passed = rating !== RecitationRating.NEEDS_REPETITION && score >= 65;

  return { score, rating, passed };
};

/**
 * POST /api/recitations
 * Create a new recitation session and automatically update student progress
 */
export const createRecitation = async (req: Request, res: Response): Promise<void> => {
  try {
    const currentUserId = (req as any).user?.id || (req as any).user?._id?.toString() || (req as any).user?.userId;
    const currentUserRole = (req as any).user?.role;

    const payload: CreateRecitationPayload = req.body;

    if (!payload.studentId || !payload.halaqahId || !payload.fromSurah || !payload.toSurah) {
      res.status(400).json({
        success: false,
        message: 'بيانات التسميع غير مكتملة (الطالب، الحلقة، وسور البداية والنهاية مطلوبة)',
      });
      return;
    }

    if (!payload.fromAyah || payload.fromAyah < 1 || !payload.toAyah || payload.toAyah < 1) {
      res.status(400).json({
        success: false,
        message: 'أرقام آيات البداية والنهاية يجب أن تكون أرقاماً موجبة (1 فما فوق)',
      });
      return;
    }

    // Verify student exists
    const student = await Student.findById(payload.studentId);
    if (!student) {
      res.status(404).json({
        success: false,
        message: 'لم يتم العثور على سجل الطالب المحدد',
      });
      return;
    }

    // Verify halaqah exists
    const halaqah = await Halaqah.findById(payload.halaqahId);
    if (!halaqah) {
      res.status(404).json({
        success: false,
        message: 'لم يتم العثور على الحلقة القرآنية المحددة',
      });
      return;
    }

    // Resolve teacher:
    // 1. If payload explicitly specifies teacherId, use it.
    // 2. If current user is a TEACHER, teacher is current user.
    // 3. Otherwise, use halaqah.teacher.
    // 4. Fallback to current user.
    let resolvedTeacherId = payload.teacherId;
    if (!resolvedTeacherId) {
      if (currentUserRole === 'TEACHER' && currentUserId) {
        resolvedTeacherId = currentUserId;
      } else if (halaqah.teacher) {
        resolvedTeacherId = halaqah.teacher.toString();
      } else if (currentUserId) {
        resolvedTeacherId = currentUserId;
      }
    }

    if (!resolvedTeacherId) {
      res.status(400).json({
        success: false,
        message: 'تعذر تحديد معرّف المحفّظ لهذه الجلسة',
      });
      return;
    }

    // Compute score & rating
    const memMistakes = Math.max(0, payload.memorizationMistakes || 0);
    const tajMistakes = Math.max(0, payload.tajweedMistakes || 0);
    const alertMistakes = Math.max(0, payload.alertMistakes || 0);

    const { score, rating, passed } = computeRecitationScoreAndRating(
      memMistakes,
      tajMistakes,
      alertMistakes,
      payload.score,
      payload.rating
    );

    // Final passed decision: explicit if provided, otherwise computed
    const finalPassed = payload.passed !== undefined ? Boolean(payload.passed) : passed;

    const session = new RecitationSession({
      student: student._id,
      halaqah: halaqah._id,
      teacher: resolvedTeacherId,
      sessionType: payload.sessionType || RecitationType.NEW_MEMORIZATION,
      fromSurah: payload.fromSurah.trim(),
      fromAyah: Number(payload.fromAyah),
      toSurah: payload.toSurah.trim(),
      toAyah: Number(payload.toAyah),
      memorizationMistakes: memMistakes,
      tajweedMistakes: tajMistakes,
      alertMistakes: alertMistakes,
      mistakesDetails: payload.mistakesDetails || [],
      score,
      rating,
      passed: finalPassed,
      notes: payload.notes?.trim() || '',
      sessionDate: payload.sessionDate ? new Date(payload.sessionDate) : new Date(),
    });

    await session.save();

    // Automatic Student Progress Sync:
    // If the student passed a NEW_MEMORIZATION session, update their currentProgress
    if (finalPassed && session.sessionType === RecitationType.NEW_MEMORIZATION) {
      const toSurahMeta = getSurahByNameOrNumber(session.toSurah);
      const computedJuz = toSurahMeta?.juzStart || student.currentProgress?.juz || 1;

      student.currentProgress = {
        surah: session.toSurah,
        ayah: session.toAyah,
        juz: computedJuz,
      };

      // Check if student's memorized Juz count should be updated
      // If student was at Juz 29 and passed Amma (Juz 30), or similar milestone
      if (computedJuz > (student.memorizedJuzCount || 0)) {
        student.memorizedJuzCount = computedJuz;
      }

      await student.save();
    }

    const populatedSession = await RecitationSession.findById(session._id)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email phone' },
      })
      .populate('halaqah', 'name level room')
      .populate('teacher', 'name phone email');

    res.status(201).json({
      success: true,
      message: 'تم رصد وتوثيق جلسة التسميع بنجاح وتحديث تقدم الطالب',
      data: populatedSession,
    });
  } catch (error: any) {
    console.error('[Create Recitation Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في حفظ وتوثيق جلسة التسميع',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * GET /api/recitations
 * Fetch recitation sessions with pagination and filters
 */
export const getRecitations = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      studentId,
      halaqahId,
      teacherId,
      sessionType,
      rating,
      passed,
      startDate,
      endDate,
      search,
      page = 1,
      limit = 15,
    } = req.query;

    const query: any = {};

    if (studentId && mongoose.Types.ObjectId.isValid(studentId as string)) {
      query.student = studentId;
    }

    if (halaqahId && mongoose.Types.ObjectId.isValid(halaqahId as string)) {
      query.halaqah = halaqahId;
    }

    if (teacherId && mongoose.Types.ObjectId.isValid(teacherId as string)) {
      query.teacher = teacherId;
    }

    if (sessionType && Object.values(RecitationType).includes(sessionType as RecitationType)) {
      query.sessionType = sessionType;
    }

    if (rating && Object.values(RecitationRating).includes(rating as RecitationRating)) {
      query.rating = rating;
    }

    if (passed !== undefined && passed !== 'ALL') {
      query.passed = passed === 'true';
    }

    if (startDate || endDate) {
      query.sessionDate = {};
      if (startDate) {
        query.sessionDate.$gte = new Date(startDate as string);
      }
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        query.sessionDate.$lte = end;
      }
    }

    const pageNum = Math.max(1, parseInt(page as string, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [sessions, total] = await Promise.all([
      RecitationSession.find(query)
        .populate({
          path: 'student',
          select: 'currentLevel memorizedJuzCount user',
          populate: { path: 'user', select: 'name email' },
        })
        .populate('halaqah', 'name level')
        .populate('teacher', 'name')
        .sort({ sessionDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      RecitationSession.countDocuments(query),
    ]);

    const formattedSessions = sessions.map((s) => ({
      id: s._id.toString(),
      student: s.student
        ? {
            id: (s.student as any)._id.toString(),
            name: (s.student as any).user?.name || 'غير معروف',
            level: (s.student as any).currentLevel,
            memorizedJuzCount: (s.student as any).memorizedJuzCount,
          }
        : null,
      halaqah: s.halaqah
        ? {
            id: (s.halaqah as any)._id.toString(),
            name: (s.halaqah as any).name,
            level: (s.halaqah as any).level,
          }
        : null,
      teacher: s.teacher
        ? {
            id: (s.teacher as any)._id.toString(),
            name: (s.teacher as any).name,
          }
        : null,
      sessionType: s.sessionType,
      fromSurah: s.fromSurah,
      fromAyah: s.fromAyah,
      toSurah: s.toSurah,
      toAyah: s.toAyah,
      memorizationMistakes: s.memorizationMistakes,
      tajweedMistakes: s.tajweedMistakes,
      alertMistakes: s.alertMistakes,
      score: s.score,
      rating: s.rating,
      passed: s.passed,
      notes: s.notes,
      sessionDate: s.sessionDate,
      createdAt: s.createdAt,
    }));

    res.json({
      success: true,
      data: {
        sessions: formattedSessions,
        pagination: {
          totalItems: total,
          currentPage: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1,
          hasNextPage: pageNum < (Math.ceil(total / limitNum) || 1),
          hasPrevPage: pageNum > 1,
        },
      },
    });
  } catch (error: any) {
    console.error('[Get Recitations Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب سجل جلسات التسميع',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * GET /api/recitations/:id
 * Retrieve details of a specific recitation session
 */
export const getRecitationById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'معرّف الجلسة غير صالح' });
      return;
    }

    const session = await RecitationSession.findById(id)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email phone' },
      })
      .populate('halaqah', 'name level room schedule')
      .populate('teacher', 'name phone email');

    if (!session) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على جلسة التسميع' });
      return;
    }

    res.json({
      success: true,
      data: session,
    });
  } catch (error: any) {
    console.error('[Get Recitation By Id Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب تفاصيل جلسة التسميع',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * PUT /api/recitations/:id
 * Update an existing recitation session
 */
export const updateRecitation = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const payload: UpdateRecitationPayload = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'معرّف الجلسة غير صالح' });
      return;
    }

    const session = await RecitationSession.findById(id);
    if (!session) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على جلسة التسميع' });
      return;
    }

    if (payload.sessionType) session.sessionType = payload.sessionType;
    if (payload.fromSurah) session.fromSurah = payload.fromSurah.trim();
    if (payload.fromAyah) session.fromAyah = Number(payload.fromAyah);
    if (payload.toSurah) session.toSurah = payload.toSurah.trim();
    if (payload.toAyah) session.toAyah = Number(payload.toAyah);

    if (payload.memorizationMistakes !== undefined) {
      session.memorizationMistakes = Math.max(0, payload.memorizationMistakes);
    }
    if (payload.tajweedMistakes !== undefined) {
      session.tajweedMistakes = Math.max(0, payload.tajweedMistakes);
    }
    if (payload.alertMistakes !== undefined) {
      session.alertMistakes = Math.max(0, payload.alertMistakes);
    }

    if (payload.notes !== undefined) session.notes = payload.notes.trim();
    if (payload.mistakesDetails) session.mistakesDetails = payload.mistakesDetails;

    // Recalculate score & rating
    const { score, rating, passed } = computeRecitationScoreAndRating(
      session.memorizationMistakes,
      session.tajweedMistakes,
      session.alertMistakes,
      payload.score,
      payload.rating
    );

    session.score = score;
    session.rating = rating;
    if (payload.passed !== undefined) {
      session.passed = Boolean(payload.passed);
    } else {
      session.passed = passed;
    }

    await session.save();

    res.json({
      success: true,
      message: 'تم تحديث جلسة التسميع بنجاح',
      data: session,
    });
  } catch (error: any) {
    console.error('[Update Recitation Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث جلسة التسميع',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * DELETE /api/recitations/:id
 * Delete a recitation session
 */
export const deleteRecitation = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'معرّف الجلسة غير صالح' });
      return;
    }

    const session = await RecitationSession.findByIdAndDelete(id);
    if (!session) {
      res.status(404).json({ success: false, message: 'لم يتم العثور على جلسة التسميع' });
      return;
    }

    res.json({
      success: true,
      message: 'تم حذف جلسة التسميع بنجاح',
    });
  } catch (error: any) {
    console.error('[Delete Recitation Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في حذف جلسة التسميع',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * GET /api/recitations/student/:studentId/summary
 * Detailed analytics summary for a student's recitation progress
 */
export const getStudentRecitationSummary = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const studentId = req.params.studentId as string;

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      res.status(400).json({ success: false, message: 'معرّف الطالب غير صالح' });
      return;
    }

    const [sessions, totalCount] = await Promise.all([
      RecitationSession.find({ student: studentId }).sort({ sessionDate: -1 }),
      RecitationSession.countDocuments({ student: studentId }),
    ]);

    if (totalCount === 0) {
      res.json({
        success: true,
        data: {
          totalSessions: 0,
          passedSessions: 0,
          passRate: 0,
          averageScore: 0,
          totalMemorizationMistakes: 0,
          totalTajweedMistakes: 0,
          totalAlerts: 0,
          newMemorizationCount: 0,
          reviewCount: 0,
          latestSession: null,
          recentSessions: [],
        },
      });
      return;
    }

    let totalScore = 0;
    let passedCount = 0;
    let totalMemMistakes = 0;
    let totalTajMistakes = 0;
    let totalAlerts = 0;
    let newMemCount = 0;
    let reviewCount = 0;

    sessions.forEach((s) => {
      totalScore += s.score || 0;
      if (s.passed) passedCount++;
      totalMemMistakes += s.memorizationMistakes || 0;
      totalTajMistakes += s.tajweedMistakes || 0;
      totalAlerts += s.alertMistakes || 0;

      if (s.sessionType === RecitationType.NEW_MEMORIZATION) newMemCount++;
      else reviewCount++;
    });

    const averageScore = Math.round(totalScore / totalCount);
    const passRate = Math.round((passedCount / totalCount) * 100);

    res.json({
      success: true,
      data: {
        totalSessions: totalCount,
        passedSessions: passedCount,
        passRate,
        averageScore,
        totalMemorizationMistakes: totalMemMistakes,
        totalTajweedMistakes: totalTajMistakes,
        totalAlerts,
        newMemorizationCount: newMemCount,
        reviewCount,
        latestSession: sessions[0] || null,
        recentSessions: sessions.slice(0, 5),
      },
    });
  } catch (error: any) {
    console.error('[Student Recitation Summary Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استخراج ملخص إحصائيات تسميع الطالب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * GET /api/recitations/halaqah/:halaqahId/today
 * Retrieve today's recitation sessions for a halaqah
 */
export const getHalaqahTodayRecitations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const halaqahId = req.params.halaqahId as string;

    if (!mongoose.Types.ObjectId.isValid(halaqahId)) {
      res.status(400).json({ success: false, message: 'معرّف الحلقة غير صالح' });
      return;
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const sessions = await RecitationSession.find({
      halaqah: halaqahId,
      sessionDate: { $gte: startOfDay, $lte: endOfDay },
    })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name' },
      })
      .sort({ sessionDate: -1 });

    res.json({
      success: true,
      data: sessions,
    });
  } catch (error: any) {
    console.error('[Halaqah Today Recitations Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب جلسات التسميع لليوم',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
