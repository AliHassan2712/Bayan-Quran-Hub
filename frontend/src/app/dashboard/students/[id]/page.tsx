'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { StudentDetailView } from '@/features/students';

export default function StudentDetailPage() {
  const params = useParams();
  const studentId = params?.id as string;

  return <StudentDetailView id={studentId} />;
}
