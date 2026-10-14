'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { UserDetailView } from '@/features/users';

export default function UserDetailPage() {
  const params = useParams();
  const userId = params?.id as string;

  return <UserDetailView userId={userId} />;
}
