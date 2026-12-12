import { Document, Types } from 'mongoose';
import { UserRole } from './auth.js';

export enum NotificationType {
  ALERT = 'ALERT',
  ATTENDANCE = 'ATTENDANCE',
  FINANCE = 'FINANCE',
  STUDENT = 'STUDENT',
  SYSTEM = 'SYSTEM',
}

export interface INotification extends Document {
  recipient?: Types.ObjectId; // مستخدم محدد إذا كان الإشعار مستهدفًا
  targetRole?: UserRole;     // أو دور مستهدف (مثل ADMIN، TEACHER، ACCOUNTANT)
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
  isRead: boolean;
  readBy: Types.ObjectId[];  // قائمة معرفات المستخدمين الذين أقرّوا بقراءة هذا الإشعار إذا كان موجهًا لدور معين
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}
