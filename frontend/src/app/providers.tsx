'use client';

import React from 'react';
import { AuthSessionProvider } from '@/features/auth';

export function Providers({ children }: { children: React.ReactNode }) {
  return <AuthSessionProvider>{children}</AuthSessionProvider>;
}
