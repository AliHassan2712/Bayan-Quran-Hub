'use client';

import React from 'react';
import { useAuthSession } from '@/features/auth';
import {
  useUsersManagement,
  UsersManagementSection,
  CreateUserModal,
  EditUserModal,
  DeleteUserModal,
} from '@/features/users';
import { UserRole } from '@/shared';

export default function UsersManagementPage() {
  const { user } = useAuthSession();

  const isManagementRole =
    user?.role === UserRole.ADMIN || user?.role === UserRole.REGISTRAR;
  const isAdmin = user?.role === UserRole.ADMIN;

  const {
    users,
    pagination,
    counts,
    isLoading,
    errorMessage,
    successMessage,
    searchTerm,
    setSearchTerm,
    selectedRole,
    setSelectedRole,
    currentPage,
    setPage,
    isModalOpen,
    openModal,
    closeModal,
    toggleStatus,
    onUserCreated,
    // Edit Modal
    userToEdit,
    openEditModal,
    closeEditModal,
    onUpdateUser,
    // Delete Modal
    userToDelete,
    openDeleteModal,
    closeDeleteModal,
    onDeleteUser,
  } = useUsersManagement(isManagementRole);

  if (!isManagementRole) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-base font-bold text-slate-800">غير مصرح لك بالوصول</h2>
        <p className="text-xs text-slate-500 mt-1">
          هذه الصفحة مخصصة لمدير النظام ومسجل شؤون المركز فقط
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Users Management Section */}
      <UsersManagementSection
        users={users}
        pagination={pagination}
        counts={counts}
        isLoading={isLoading}
        errorMessage={errorMessage}
        successMessage={successMessage}
        isAdmin={isAdmin}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedRole={selectedRole}
        onRoleChange={setSelectedRole}
        onPageChange={setPage}
        onOpenCreateModal={openModal}
        onToggleStatus={toggleStatus}
        onEdit={openEditModal}
        onDelete={isAdmin ? openDeleteModal : undefined}
      />

      {/* 1. Create User Modal */}
      <CreateUserModal
        isOpen={isModalOpen}
        onClose={closeModal}
        onSuccess={onUserCreated}
      />

      {/* 2. Edit User Modal */}
      <EditUserModal
        user={userToEdit}
        isOpen={!!userToEdit}
        onClose={closeEditModal}
        onUpdate={onUpdateUser}
      />

      {/* 3. Delete User Modal */}
      <DeleteUserModal
        user={userToDelete}
        isOpen={!!userToDelete}
        onClose={closeDeleteModal}
        onConfirm={onDeleteUser}
      />
    </div>
  );
}
