import { Document, Types } from 'mongoose';

export enum HalaqahLevel {
  COMPREHENSIVE = 'COMPREHENSIVE', // حلقة شاملة (تسميع، حفظ، وتلاوة لكافة المستويات والأعمار)
  BEGINNER = 'BEGINNER',           // تلقين وتأسيس
  INTERMEDIATE = 'INTERMEDIATE',   // حفظ ومراجعة
  ADVANCED = 'ADVANCED',           // تثبيت وإتقان
  IJAZAH = 'IJAZAH',               // إجازة وقراءات
}

export enum HalaqahStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  COMPLETED = 'COMPLETED',
}

export enum HalaqahGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  MIXED = 'MIXED',
}

export enum ScheduleDay {
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY',
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
}

export interface IHalaqahSchedule {
  days: ScheduleDay[];
  startTime: string; // e.g. "16:00"
  endTime: string;   // e.g. "18:00"
  room: string;      // e.g. "قاعة عثمان بن عفان" أو "Zoom - عن بعد"
}

export interface IHalaqah extends Document {
  _id: Types.ObjectId;
  name: string;
  teacher: Types.ObjectId;
  supervisor?: Types.ObjectId;
  level: HalaqahLevel;
  gender: HalaqahGender;
  capacity: number;
  currentEnrolledCount: number;
  schedule: IHalaqahSchedule;
  status: HalaqahStatus;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}
