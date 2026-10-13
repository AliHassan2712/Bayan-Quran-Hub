import { UserRole } from '@/shared';

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  isActive: boolean;
  createdAt: string;
}

export interface UserFilters {
  role?: UserRole;
  search?: string;
  isActive?: boolean;
}
