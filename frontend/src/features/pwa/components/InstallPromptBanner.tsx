'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Download, X, Share, PlusSquare, Sparkles, CheckCircle2 } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'bayan_pwa_prompt_dismissed_until';
const DISMISS_DURATION_DAYS = 7;

export const InstallPromptBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. التحقق مما إذا كان التطبيق يعمل بالفعل في وضع PWA المستقل
    const isStandaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as any).standalone === true ||
      document.referrer.includes('android-app://');

    if (isStandaloneMode) {
      setIsStandalone(true);
      return;
    }

    // 2. التحقق من فترة التهدئة بعد الإغلاق لمدة 7 أيام
    const dismissedUntil = localStorage.getItem(DISMISS_KEY);
    if (dismissedUntil && Number(dismissedUntil) > Date.now()) {
      setDismissed(true);
      return;
    }

    setDismissed(false);

    // 3. اكتشاف متصفح iOS Safari
    const ua = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(ua);
    const isSafari = ua.includes('safari') && !ua.includes('crios') && !ua.includes('fxios');
    if (isAppleDevice && isSafari) {
      setIsIOS(true);
    }

    // 4. الاستماع لمطالبة التثبيت على Chrome/Android/Desktop
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleDismiss = () => {
    const cooldown = Date.now() + DISMISS_DURATION_DAYS * 24 * 60 * 60 * 1000;
    localStorage.setItem(DISMISS_KEY, cooldown.toString());
    setDismissed(true);
    setShowIosGuide(false);
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDismissed(true);
      }
      setDeferredPrompt(null);
    } else if (isIOS) {
      setShowIosGuide(true);
    }
  };

  // عدم العرض إذا كان التطبيق في الوضع المستقل أو تم تجاهله أو غير مدعوم
  if (isStandalone || dismissed || (!deferredPrompt && !isIOS)) {
    return null;
  }

  return (
    <>
      {/* شريط أو إشعار التثبيت العائم */}
      <aside
        aria-label="تثبيت تطبيق بيان"
        className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-40 bg-white/95 backdrop-blur-md rounded-2xl border border-stone-200/90 shadow-xl p-4 [direction:rtl] transition-all animate-in fade-in slide-in-from-bottom-4 duration-300"
      >
        <div className="flex items-start gap-3">
          {/* أيقونة التطبيق */}
          <div className="w-11 h-11 rounded-xl bg-[#1C4B33] text-[#C28E5C] flex items-center justify-center font-bold text-sm shrink-0 shadow-xs border border-[#143725]">
            <Sparkles className="w-5 h-5 text-[#C28E5C]" />
          </div>

          {/* النص التوضيحي */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-xs text-stone-900 block truncate">
                تطبيق بَيَانٌ على هاتفك
              </span>
              <button
                onClick={handleDismiss}
                className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
              ثبّت التطبيق للوصول السريع بدون متصفح ومتابعة وردك القرآني بسهولة.
            </p>

            {/* أزرار الإجراءات */}
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={handleInstallClick}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1C4B33] text-white text-[11px] font-bold hover:bg-[#153a27] transition-all shadow-xs cursor-pointer active:scale-95"
              >
                <Download className="w-3.5 h-3.5 text-[#C28E5C]" />
                <span>{isIOS ? 'طريقة التثبيت' : 'تثبيت الآن'}</span>
              </button>

              <button
                onClick={handleDismiss}
                className="px-2.5 py-1.5 rounded-xl text-stone-500 hover:text-stone-800 hover:bg-stone-100 text-[11px] font-medium transition-colors cursor-pointer"
              >
                لاحقاً
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* نافذة خطوات التثبيت على iOS خطوة بخطوة */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 [direction:rtl]">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 border border-stone-200 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#1C4B33] text-[#C28E5C] flex items-center justify-center font-bold text-xs">
                  ب
                </div>
                <div>
                  <h3 className="font-bold text-sm text-stone-900">تثبيت بَيَان على آيفون / آيباد</h3>
                  <span className="text-[10px] text-stone-400">خطوتان بسيطتان لإضافته لشاشتك</span>
                </div>
              </div>
              <button
                onClick={() => setShowIosGuide(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3.5 text-xs text-stone-700">
              <li className="flex items-start gap-3 p-3 rounded-2xl bg-stone-50 border border-stone-100">
                <div className="w-6 h-6 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-900 shrink-0 font-bold text-[11px]">
                  1
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-stone-900">اضغط على زر المشاركة</p>
                  <p className="text-[11px] text-stone-500 flex items-center gap-1.5">
                    زر المشاركة <Share className="w-3.5 h-3.5 text-blue-600 inline" /> في شريط متصفح Safari بالأسفل.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 p-3 rounded-2xl bg-stone-50 border border-stone-100">
                <div className="w-6 h-6 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-900 shrink-0 font-bold text-[11px]">
                  2
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-stone-900">إضافة إلى الصفحة الرئيسية</p>
                  <p className="text-[11px] text-stone-500 flex items-center gap-1.5">
                    مرر لأسفل القائمة واختر <PlusSquare className="w-3.5 h-3.5 text-stone-700 inline" /> «إضافة إلى الصفحة الرئيسية».
                  </p>
                </div>
              </li>
            </ol>

            <button
              onClick={() => {
                setShowIosGuide(false);
                handleDismiss();
              }}
              className="w-full py-2.5 rounded-xl bg-[#1C4B33] text-white text-xs font-bold hover:bg-[#153a27] transition-all shadow-xs cursor-pointer active:scale-[0.98] flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-[#C28E5C]" />
              <span>فهمت ذلك</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
