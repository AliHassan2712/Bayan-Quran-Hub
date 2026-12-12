import { Document, Types } from 'mongoose';

export enum StudentQuranLevel {
  TALQEEN_BEGINNER = 'TALQEEN_BEGINNER',   // تلقين وبراعم (جزء عم)
  JUZ_AMMA_TABARAK = 'JUZ_AMMA_TABARAK',   // عم وتبارك (جزئين)
  FIVE_AJZAA = 'FIVE_AJZAA',               // خمسة أجزاء
  TEN_AJZAA = 'TEN_AJZAA',                 // عشرة أجزاء
  FIFTEEN_AJZAA = 'FIFTEEN_AJZAA',         // خمسة عشر جزءاً
  TWENTY_AJZAA = 'TWENTY_AJZAA',           // عشرون جزءاً
  KHATMAH = 'KHATMAH',                     // خاتم للقرآن الكريم
  IJAZAH_SEEKER = 'IJAZAH_SEEKER',         // تأهيل وإجازة بالسند
}

export enum EnrollmentStatus {
  ACTIVE = 'ACTIVE',         // منتظم ومستمر
  SUSPENDED = 'SUSPENDED',   // منقطع / موقوف مؤقتاً
  GRADUATED = 'GRADUATED',   // خريج / حاصل على إجازة
}

export enum StudentGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}

export interface IStudentProgress {
  surah: string;
  ayah?: number;
  juz: number;
}

export interface IPreviousHalaqah {
  halaqah: Types.ObjectId;
  joinedAt: Date;
  leftAt: Date;
  reason?: string;
}

export interface IStudent extends Document {
  _id: Types.ObjectId;
  user: Types.ObjectId;          // الحساب في نموذج User (UserRole.STUDENT)
  parent?: Types.ObjectId;       // الحساب في نموذج User (UserRole.PARENT)
  currentHalaqah?: Types.ObjectId;// حلقة نشطة واحدة معيّنة (اختيارية إذا كان التسجيل قيد الانتظار)
  gender: StudentGender;
  birthDate?: Date;
  currentLevel: StudentQuranLevel;
  memorizedJuzCount: number;     // من 0 إلى 30
  currentProgress?: IStudentProgress;
  enrollmentStatus: EnrollmentStatus;
  enrollmentDate: Date;
  emergencyPhone?: string;
  address?: string;
  notes?: string;
  previousHalaqat: IPreviousHalaqah[];
  createdAt: Date;
  updatedAt: Date;
}
