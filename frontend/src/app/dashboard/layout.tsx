import React from 'react';
import { DashboardLayoutClient } from '@/features/dashboard/components/DashboardLayoutClient';

export const metadata = {
  title: 'لوحة التحكم | مَنَصَّةُ بَيَان',
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayoutClient>{children}</DashboardLayoutClient>;
}
