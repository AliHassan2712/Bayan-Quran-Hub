'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuthSession, FirstTimePasswordModal } from '@/features/auth';
import { APP_ROUTES, useServiceWorker } from '@/shared';
import { InstallPromptBanner } from '@/features/pwa';
import { DashboardSidebar } from './DashboardSidebar';
import { DashboardNavbar } from './DashboardNavbar';
import { BayanAiAssistantDrawer } from './BayanAiAssistantDrawer';

interface DashboardLayoutClientProps {
  children: React.ReactNode;
}

export const DashboardLayoutClient: React.FC<DashboardLayoutClientProps> = ({
  children,
}) => {
  const router = useRouter();
  const { user, isLoading, logout, refreshUser, sessionEndedNotice } = useAuthSession();
  const { isOnline } = useServiceWorker();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      // By now the 401 path in useAuthSession has already cleared the dead
      // cookie server-side, so this push cannot oscillate with the middleware.
      router.push(
        sessionEndedNotice
          ? `${APP_ROUTES.LOGIN}?notice=${encodeURIComponent(sessionEndedNotice)}`
          : APP_ROUTES.LOGIN
      );
    } else if (user) {
      // Students and child accounts are managed via PIN or parent and should not be forced into complex password changes
      setMustChangePassword(!!user.mustChangePassword && user.role !== 'STUDENT');
    }
  }, [isLoading, user, router, sessionEndedNotice]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2]">
        <div className="text-center p-8">
          <Loader2 className="w-8 h-8 animate-spin text-[#1C4B33] mx-auto mb-3" />
          <p className="text-xs font-bold text-stone-700">جاري التحقق من الجلسة المعتمدة...</p>
          <span className="text-[11px] text-stone-400 mt-1 block">منصة بَيَان — وضوح المتابعة وإتقان التلاوة</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FAF7F2] text-stone-800 antialiased font-sans">
      {/* 1. Persistent Sidebar */}
      <DashboardSidebar
        user={user}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={logout}
      />

      {/* 2. Main Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Persistent Top Navbar */}
        <DashboardNavbar
          user={user}
          onOpenSidebar={() => setSidebarOpen(true)}
          onLogout={logout}
          isOnline={isOnline}
        />

        {/* Dynamic Page Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8">
          {children}
        </main>
      </div>

      {/* 3. PWA In-App Install Prompt Banner */}
      <InstallPromptBanner />

      {/* 4. Obligatory First-Time Password Change Modal */}
      <FirstTimePasswordModal
        isOpen={mustChangePassword}
        onSuccess={async () => {
          setMustChangePassword(false);
          await refreshUser();
        }}
      />

      {/* 5. Conversational AI Assistant Floating Drawer */}

      <BayanAiAssistantDrawer />
    </div>
  );
};
