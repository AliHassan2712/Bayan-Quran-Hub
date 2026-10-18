import { Document, Types } from 'mongoose';

export enum AttendanceStatus {
  PRESENT = 'PRESENT',   // حاضر
  ABSENT = 'ABSENT',     // غائب
  LATE = 'LATE',         // متأخر
  EXCUSED = 'EXCUSED',   // معذور (غياب مبرر)
}

export interface IAttendanceRecord extends Document {
  student: Types.ObjectId;
  halaqah: Types.ObjectId;
  date: Date;
  status: AttendanceStatus;
  notes?: string;
  recordedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface AttendanceStudentEntry {
  studentId: string;
  status: AttendanceStatus;
  notes?: string;
}

export interface BulkAttendancePayload {
  halaqahId: string;
  date: string | Date;
  records: AttendanceStudentEntry[];
}

export interface UpdateAttendancePayload {
  status?: AttendanceStatus;
  notes?: string;
}

export interface StudentAttendanceStats {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  attendanceRate: number;
}
