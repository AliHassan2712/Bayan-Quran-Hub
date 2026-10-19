'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Sparkles,
  Delete,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { authService } from '../services/auth.service';
import { APP_ROUTES } from '@/shared';

export const StudentPinLoginView: React.FC = () => {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [welcomeName, setWelcomeName] = useState<string | null>(null);

  const executeLogin = useCallback(
    async (pinToSubmit: string) => {
      if (pinToSubmit.length !== 4) return;

      setLoading(true);
      setError(null);

      try {
        const result = await authService.studentPinLogin({
          pin: pinToSubmit,
        });

        setWelcomeName(result.user.name);

        setTimeout(() => {
          window.location.href = APP_ROUTES.STUDENT_PORTAL;
        }, 1100);
      } catch (err: any) {
        setError(
          err?.message ||
            'رمز الدخول (PIN) غير صحيح أو غير مسجل، تأكد من ولي أمرك أو معلم الحلقة'
        );
        setLoading(false);
        setPin('');
      }
    },
    []
  );

  // Keyboard number listener for direct typing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (loading || welcomeName) return;

      if (e.key >= '0' && e.key <= '9') {
        if (pin.length < 4) {
          const nextPin = pin + e.key;
          setPin(nextPin);
          setError(null);
          if (nextPin.length === 4) {
            executeLogin(nextPin);
          }
        }
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
        setError(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin, loading, welcomeName, executeLogin]);

  const handleKeypadPress = (num: string) => {
    if (loading || welcomeName) return;
    if (pin.length < 4) {
      const nextPin = pin + num;
      setPin(nextPin);
      setError(null);
      if (nextPin.length === 4) {
        executeLogin(nextPin);
      }
    }
  };

  const handleBackspace = () => {
    if (loading || welcomeName) return;
    setPin((prev) => prev.slice(0, -1));
    setError(null);
  };

  const handleClear = () => {
    if (loading || welcomeName) return;
    setPin('');
    setError(null);
  };

  return (
    <main className="min-h-screen bg-[#FAF7F2] text-stone-900 flex flex-col justify-between p-4 sm:p-6 lg:p-8 select-none [direction:rtl]">
      {/* Top Header Bar */}
      <header className="w-full max-w-md mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#1C4B33] text-[#F5DEB3] flex items-center justify-center font-black shadow-xs border border-[#C28E5C]/30">
            <BookOpen className="w-5 h-5 text-[#C28E5C]" />
          </div>
          <span className="font-black text-xl text-[#1C4B33]">بَيَانٌ</span>
        </Link>

        <Link
          href={APP_ROUTES.LOGIN}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-[#1C4B33] bg-white px-3.5 py-2 rounded-xl border border-stone-200 shadow-2xs transition-all"
        >
          <span>دخول الكادر والأسرة</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </header>

      {/* Center Interactive Kid-Friendly Portal Box */}
      <div className="w-full max-w-md mx-auto my-auto py-4">
        <div className="bg-white rounded-3xl border border-[#C28E5C]/35 p-6 sm:p-8 shadow-md text-center relative overflow-hidden">
          {/* Top Golden Quranic Ribbon */}
          <div className="absolute top-0 right-0 left-0 h-1.5 bg-linear-to-r from-[#1C4B33] via-[#C28E5C] to-[#1C4B33]" />

          {/* Cheerful Avatar Emblem */}
          <div className="w-16 h-16 rounded-2xl bg-linear-to-b from-[#FAF5EB] to-[#F5EEDB] border border-[#C28E5C]/35 text-3xl flex items-center justify-center mx-auto mb-3 shadow-2xs">
            👦🌟
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-[#1C4B33] tracking-tight mb-1">
            روضة القرآن — دخول الأبطال
          </h1>
          <p className="text-xs text-stone-700 font-medium mb-6">
            أدخل رمزك السريع (PIN) المكون من ٤ أرقام للدخول مباشرة إلى مصحفك
          </p>

          {/* Success Banner */}
          {welcomeName && (
            <div className="p-4 rounded-2xl bg-[#FAF5EB] border border-[#C28E5C]/40 text-[#5C4321] text-xs font-black flex items-center justify-center gap-2 mb-4 animate-in fade-in duration-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>أهلاً بك يا بطل القرآن {welcomeName}! جاري فتح مصحفك...</span>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2 mb-4 animate-in fade-in duration-200 text-right">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 4-Digit PIN Visual Display */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2.5 px-2">
              <span className="text-xs font-black text-[#1C4B33] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#C28E5C]" />
                <span>رمز الدخول السريع:</span>
              </span>
              <span className="text-xs font-mono text-[#8A633B] font-black">
                {pin.length} / 4
              </span>
            </div>

            <div className="flex items-center justify-center gap-4 py-4 px-6 bg-[#FAF7F2] rounded-2xl border border-stone-200 shadow-inner">
              {[0, 1, 2, 3].map((idx) => {
                const filled = pin.length > idx;
                return (
                  <div
                    key={idx}
                    className={`w-5 h-5 rounded-full transition-all duration-200 flex items-center justify-center ${
                      filled
                        ? 'bg-[#1C4B33] border-2 border-[#C28E5C] shadow-sm scale-110'
                        : 'border-2 border-stone-300 bg-white'
                    }`}
                  >
                    {filled && (
                      <span className="w-2 h-2 rounded-full bg-[#F5DEB3]" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tactile Kid-Friendly Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto mb-4">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleKeypadPress(digit)}
                disabled={loading || !!welcomeName}
                className="h-14 rounded-2xl bg-[#FAF5EB] hover:bg-[#F2E8D3] active:scale-95 border border-[#C28E5C]/30 text-stone-900 font-mono font-black text-xl transition-all shadow-2xs cursor-pointer flex items-center justify-center"
              >
                {digit}
              </button>
            ))}

            {/* Clear Button */}
            <button
              type="button"
              onClick={handleClear}
              disabled={loading || pin.length === 0 || !!welcomeName}
              className="h-14 rounded-2xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-40 flex items-center justify-center"
            >
              مسح
            </button>

            {/* Zero Digit */}
            <button
              type="button"
              onClick={() => handleKeypadPress('0')}
              disabled={loading || !!welcomeName}
              className="h-14 rounded-2xl bg-[#FAF5EB] hover:bg-[#F2E8D3] active:scale-95 border border-[#C28E5C]/30 text-stone-900 font-mono font-black text-xl transition-all shadow-2xs cursor-pointer flex items-center justify-center"
            >
              0
            </button>

            {/* Backspace Button */}
            <button
              type="button"
              onClick={handleBackspace}
              disabled={loading || pin.length === 0 || !!welcomeName}
              className="h-14 rounded-2xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-700 transition-all cursor-pointer disabled:opacity-40 flex items-center justify-center"
              aria-label="حذف رقم"
            >
              <Delete className="w-6 h-6 text-stone-600" />
            </button>
          </div>

          {/* Submit Action Button */}
          <button
            type="button"
            onClick={() => executeLogin(pin)}
            disabled={loading || pin.length !== 4 || !!welcomeName}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#1C4B33] hover:bg-[#153826] active:scale-98 text-white rounded-2xl text-xs font-black shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#C28E5C]" />
                <span>جاري التحقق والدخول...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#F5DEB3]" />
                <span>دخول واجهة القرآن</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Bottom Footer */}
      <footer className="w-full max-w-md mx-auto text-center text-xs text-stone-700 font-medium">
        <span>© ٢٠٢٦ مَنَصَّةُ بَيَانٍ لِحِلَقِ القُرْآنِ الكَرِيمِ</span>
      </footer>
    </main>
  );
};
