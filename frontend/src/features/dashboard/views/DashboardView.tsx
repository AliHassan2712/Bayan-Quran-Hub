'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuthSession } from '@/features/auth';
import { useUsersManagement, UsersManagementSection, CreateUserModal } from '@/features/users';
import { UserRole, APP_ROUTES } from '@/shared';
import { DashboardHeader } from '../components/DashboardHeader';
import { RoleWelcomeBanner } from '../components/RoleWelcomeBanner';
import { SystemCapabilitiesGrid } from '../components/SystemCapabilitiesGrid';

export const DashboardView: React.FC = () => {
  const router = useRouter();
  const { user, isLoading, logout } = useAuthSession();

  const isManagementRole =
    user?.role === UserRole.ADMIN || user?.role === UserRole.REGISTRAR;
  const isAdmin = user?.role === UserRole.ADMIN;

  const {
    users,
    isLoading: isUsersLoading,
    errorMessage,
    successMessage,
    isModalOpen,
    openModal,
    closeModal,
    toggleStatus,
    onUserCreated,
  } = useUsersManagement(isManagementRole);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push(APP_ROUTES.LOGIN);
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bayan-ivory">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-bayan-olive-800 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600">جاري التحقق من الجلسة المعتمدة...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-bayan-ivory text-slate-900">
      <DashboardHeader user={user} onLogout={logout} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <RoleWelcomeBanner user={user} />

        <SystemCapabilitiesGrid />

        {isManagementRole && (
          <UsersManagementSection
            users={users}
            isLoading={isUsersLoading}
            errorMessage={errorMessage}
            successMessage={successMessage}
            isAdmin={isAdmin}
            onOpenCreateModal={openModal}
            onToggleStatus={toggleStatus}
          />
        )}
      </main>

      {isManagementRole && (
        <CreateUserModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onSuccess={onUserCreated}
        />
      )}
    </div>
  );
};
