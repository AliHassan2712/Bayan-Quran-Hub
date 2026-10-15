'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { HalaqahDetailView } from '@/features/halaqat';

export default function HalaqahDetailPage() {
  const params = useParams();
  const halaqahId = params?.id as string;

  return <HalaqahDetailView halaqahId={halaqahId} />;
}
