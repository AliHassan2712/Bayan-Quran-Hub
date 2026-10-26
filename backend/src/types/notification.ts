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
  recipient?: Types.ObjectId; // Specific user if targeted
  targetRole?: UserRole;     // Or target role (e.g., ADMIN, TEACHER, ACCOUNTANT)
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
  isRead: boolean;
  readBy: Types.ObjectId[];  // List of user IDs who acknowledged this if role-targeted
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}
