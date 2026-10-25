import { UserRole, PaginationMeta, PaginatedResult } from '@/shared';

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  studentPin?: string;
  parent?: { id: string; name: string; phone?: string } | string;
  isActive: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
}

export type { PaginationMeta };

export interface RoleCounts {
  ALL: number;
  TEACHER: number;
  SUPERVISOR: number;
  STUDENT: number;
  PARENT: number;
  ADMIN: number;
  REGISTRAR?: number;
  active: number;
  [key: string]: number | undefined;
}

export interface PaginatedUsersResponse extends PaginatedResult<ManagedUser> {
  users: ManagedUser[];
  counts?: RoleCounts;
}

export interface UserFilters {
  role?: string;
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface UpdateUserData {
  name: string;
  role: UserRole;
  phone?: string;
  email?: string;
  studentPin?: string;
  parentId?: string;
  resetPasswordToDefault?: boolean;
}
