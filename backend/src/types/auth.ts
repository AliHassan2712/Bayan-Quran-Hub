export enum UserRole {
  ADMIN = 'ADMIN',
  SUPERVISOR = 'SUPERVISOR',
  TEACHER = 'TEACHER',
  STUDENT = 'STUDENT',
  PARENT = 'PARENT',
  REGISTRAR = 'REGISTRAR',
  ACCOUNTANT = 'ACCOUNTANT',
}

export interface JWTPayload {
  userId: string;
  role: UserRole;
  email: string;
  tokenVersion?: number;
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  isActive: boolean;
  mustChangePassword?: boolean;
  halaqahId?: string;
  halaqahName?: string;
}
