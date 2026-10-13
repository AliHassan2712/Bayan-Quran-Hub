'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthSession } from '@/features/auth';
import { APP_ROUTES } from '@/shared';

export default function HomePage() {
  const router = useRouter();
  const { user, isLoading } = useAuthSession();

  useEffect(() => {
    if (!isLoading) {
      if (user) {
        router.push(APP_ROUTES.DASHBOARD);
      } else {
        router.push(APP_ROUTES.LOGIN);
      }
    }
  }, [user, isLoading, router]);

  return null;
}
