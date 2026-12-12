'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCheck,
  ShieldAlert,
  CalendarCheck2,
  Wallet,
  GraduationCap,
  Info,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { notificationService } from '../services/notification.service';
import { AppNotification, NotificationType } from '../types/dashboard.types';
import { SendNotificationModal } from './SendNotificationModal';
import { useAuthSession } from '@/features/auth';
import { UserRole } from '@/shared';
import { Send } from 'lucide-react';

export const NotificationBell: React.FC = () => {
  const { user } = useAuthSession();
  const [isOpen, setIsOpen] = useState(false);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const canSend =
    user?.role === UserRole.ADMIN ||
    user?.role === UserRole.SUPERVISOR ||
    user?.role === UserRole.TEACHER ||
    user?.role === UserRole.ACCOUNTANT ||
    user?.role === UserRole.REGISTRAR;

  const fetchNotifications = async () => {
    try {
      const data = await notificationService.getNotifications();
      if (data) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      // تجاهل الأخطاء بصمت أثناء التحديث الدوري في الخلفية لتجنب مقاطعة الواجهة
      console.warn('[Notification Polling Notice]:', err);
    }
  };

  // الجلب الأولي ودورة التحديث كل 30 ثانية
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // تحديث دوري كل 30 ثانية
    return () => clearInterval(interval);
  }, []);

  // معالجة النقر خارج القائمة لإغلاقها
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleMarkAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    setLoading(true);
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeAgo = (dateStr: string) => {
    try {
      const diffMs = Date.now() - new Date(dateStr).getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      if (diffMins < 1) return 'الآن';
      if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `منذ ${diffHours} ساعة`;
      const diffDays = Math.floor(diffHours / 24);
      return `منذ ${diffDays} يوم`;
    } catch {
      return '';
    }
  };

  const getIcon = (type: NotificationType) => {
    switch (type) {
      case 'ALERT':
        return <ShieldAlert className="w-5 h-5 text-rose-600" />;
      case 'ATTENDANCE':
        return <CalendarCheck2 className="w-5 h-5 text-amber-600" />;
      case 'FINANCE':
        return <Wallet className="w-5 h-5 text-emerald-600" />;
      case 'STUDENT':
        return <GraduationCap className="w-5 h-5 text-purple-600" />;
      default:
        return <Info className="w-5 h-5 text-blue-600" />;
    }
  };

  const getBadgeBg = (type: NotificationType) => {
    switch (type) {
      case 'ALERT':
        return 'bg-rose-50 border-rose-200';
      case 'ATTENDANCE':
        return 'bg-amber-50 border-amber-200';
      case 'FINANCE':
        return 'bg-emerald-50 border-emerald-200';
      case 'STUDENT':
        return 'bg-purple-50 border-purple-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* زر أيقونة الجرس */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        title="التنبيهات والإشعارات"
        className="relative p-2 rounded-xl text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer select-none active:scale-95"
        aria-label="الإشعارات"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 left-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-xs">
            {unreadCount > 9 ? '+9' : unreadCount}
          </span>
        )}
      </button>

      {/* القائمة المنسدلة */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-xl border border-stone-200/90 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* الترويسة */}
          <div className="px-4 py-3 bg-stone-50/80 border-b border-stone-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-stone-900">التنبيهات المباشرة</span>
              {unreadCount > 0 && (
                <span className="text-[11px] font-semibold bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full border border-rose-200/60">
                  {unreadCount} جديد
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  disabled={loading}
                  className="text-xs text-bayan-olive-900 hover:text-bayan-olive-700 font-bold flex items-center gap-1 cursor-pointer hover:underline disabled:opacity-50"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>تحديد الكل كمقروء</span>
                </button>
              )}
              <button
                onClick={fetchNotifications}
                title="تحديث فوري"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* إجراء سريع للموظفين: إرسال إشعار */}
          {canSend && (
            <div className="px-4 py-2 bg-gradient-to-r from-bayan-olive/10 to-amber-50/60 border-b border-slate-100 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700">
                إرسال إشعار موجه لطالب أو ولي أمر أو للإدارة:
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsSendModalOpen(true);
                }}
                className="px-2.5 py-1 rounded-lg bg-bayan-olive hover:bg-bayan-olive-900 text-white text-[11px] font-bold flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
              >
                <Send className="w-3 h-3" />
                <span>إشعار جديد</span>
              </button>
            </div>
          )}

          {/* قائمة الإشعارات */}
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100/80">
            {notifications.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-30 text-slate-400" />
                <p className="text-sm font-medium">لا توجد إشعارات حالياً</p>
                <p className="text-xs text-slate-400 mt-1">ستصلك هنا تنبيهات الغياب والإنذارات والمعاملات</p>
              </div>
            ) : (
              notifications.map((notif) => {
                const ContentWrapper = notif.link ? Link : 'div';
                const wrapperProps = notif.link
                  ? { href: notif.link, onClick: () => setIsOpen(false) }
                  : {};

                return (
                  <div
                    key={notif.id}
                    className={`p-3.5 hover:bg-slate-50 transition-colors flex items-start gap-3 relative group ${
                      !notif.isRead ? 'bg-amber-50/20' : ''
                    }`}
                  >
                    {/* شارة الأيقونة */}
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${getBadgeBg(
                        notif.type
                      )}`}
                    >
                      {getIcon(notif.type)}
                    </div>

                    {/* المحتوى */}
                    <ContentWrapper
                      {...(wrapperProps as any)}
                      className="flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4
                          className={`text-xs font-bold truncate ${
                            !notif.isRead ? 'text-slate-900 font-extrabold' : 'text-slate-700'
                          }`}
                        >
                          {notif.title}
                        </h4>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatTimeAgo(notif.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>
                      {notif.link && (
                        <div className="flex items-center gap-1 text-[11px] font-bold text-bayan-olive-900 mt-1 hover:underline">
                          <span>انتقال سريع</span>
                          <ExternalLink className="w-3 h-3" />
                        </div>
                      )}
                    </ContentWrapper>

                    {/* نقطة غير مقروء / زر تحديد كمقروء */}
                    {!notif.isRead && (
                      <button
                        onClick={(e) => handleMarkAsRead(notif.id, e)}
                        title="تحديد كمقروء"
                        className="w-2.5 h-2.5 rounded-full bg-bayan-gold-500 shrink-0 mt-1.5 hover:scale-125 transition-transform cursor-pointer"
                        aria-label="تحديد كمقروء"
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* التذييل */}
          <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium">
            <span>تحديث تلقائي • منصة بَيَان</span>
            {canSend && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsSendModalOpen(true);
                }}
                className="text-bayan-olive font-bold hover:underline cursor-pointer"
              >
                + إنشاء إشعار
              </button>
            )}
          </div>
        </div>
      )}

      {/* نافذة إرسال إشعار مخصص */}
      <SendNotificationModal
        isOpen={isSendModalOpen}
        onClose={() => setIsSendModalOpen(false)}
        onSuccess={fetchNotifications}
      />
    </div>
  );
};
