'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  X,
  Loader2,
  Bot,
  RotateCcw,
  User,
  ArrowUp,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { useAuthSession } from '@/features/auth';
import { UserRole } from '@/shared';
import {
  bayanAssistantService,
  AssistantChatResult,
} from '../services/bayan-assistant.service';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestedFollowUps?: string[];
  generatedByAI?: boolean;
}

// توليد الأسئلة السريعة المقترحة حسب دور المستخدم الحالي
const getRoleQuickQuestions = (role?: UserRole): string[] => {
  switch (role) {
    case UserRole.ADMIN:
    case UserRole.SUPERVISOR:
      return [
        'كم عدد الطلاب الذين انخفض أداؤهم هذا الشهر؟',
        'ما هو ملخص الأداء العام للحلقات القرآنية؟',
        'هل توجد حالات انقطاع متكرر عن الحضور؟',
      ];
    case UserRole.TEACHER:
      return [
        'من هم الطلاب الذين يحتاجون مراجعة وتثبيت في حلقتي؟',
        'ما هو متوسط درجات آخر جلسات تسميع؟',
        'كيف أحسن التزام الطلاب بالأوراد اليومية؟',
      ];
    case UserRole.PARENT:
      return [
        'كيف كان أداء ابني في آخر جلسة تسميع؟',
        'ما هو الورد القرآني المطلوب هذا الأسبوع؟',
        'كيف أساعد ابني في تثبيت الحفظ بالمنزل؟',
      ];
    case UserRole.STUDENT:
      return [
        'كم جزءاً أتقنت حتى الآن في المصحف الشريف؟',
        'ما هي أفضل طريقة لتثبيت المحفوظ وعدم النسيان؟',
        'ما هو وردي المقرر لليوم؟',
      ];
    case UserRole.ACCOUNTANT:
      return [
        'ما هو صافي الرصيد المالي المتاح في الخزينة؟',
        'ملخص واردات التبرعات وكفالات الحلقات هذا الشهر',
      ];
    default:
      return [
        'ما هي أهداف منصة بَيَان لإدارة الحلقات؟',
        'كيف يعمل محرك الإنذار المبكر بالذكاء الاصطناعي؟',
      ];
  }
};

export const BayanAiAssistantDrawer: React.FC = () => {
  const { user } = useAuthSession();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // الاستماع لحدث فتح المساعد الذكي من شريط التنقل أو القائمة الجانبية
  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-bayan-assistant', handleOpen);
    return () => window.removeEventListener('open-bayan-assistant', handleOpen);
  }, []);

  // تهيئة رسالة الترحيب الأولى عند توفر بيانات المستخدم
  useEffect(() => {
    if (user && messages.length === 0) {
      const firstName = user.name ? user.name.split(' ')[0] : 'أخي الكريم';
      setMessages([
        {
          id: 'welcome',
          sender: 'assistant',
          text: `السلام عليكم ورحمة الله وبركاته يا ${firstName}. أهلاً بك في «مُساعد بَيَان الذكي». أنا متصل بسجلات المركز الحقيقية ومستعد للإجابة عن استفساراتك حول الطلاب، الحلقات، درجات التسميع، والخطط القرآنية.`,
          timestamp: new Date().toLocaleTimeString('ar-EG', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          suggestedFollowUps: getRoleQuickQuestions(user.role),
        },
      ]);
    }
  }, [user, messages.length]);

  // التمرير التلقائي لأسفل عند وصول رسائل جديدة
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  // التركيز التلقائي على حقل الإدخال عند فتح النافذة
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const handleSend = async (questionText?: string) => {
    const q = (questionText || input).trim();
    if (!q || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: q,
      timestamp: new Date().toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    // التحقق الفوري من اتصال الإنترنت قبل استدعاء المساعد الذكي
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setMessages((prev) => [
        ...prev,
        {
          id: `offline-${Date.now()}`,
          sender: 'assistant',
          text: 'لا يوجد اتصال بالإنترنت حالياً. يتطلب «مُساعد بَيَان الذكي» اتصالاً نشطاً للوصول إلى محرك Gemini AI.',
          timestamp: new Date().toLocaleTimeString('ar-EG', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
      return;
    }

    setLoading(true);

    try {
      const response: AssistantChatResult = await bayanAssistantService.askQuestion(q);
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: response.answer,
        timestamp: new Date().toLocaleTimeString('ar-EG', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        suggestedFollowUps: response.suggestedFollowUps,
        generatedByAI: response.generatedByAI,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        sender: 'assistant',
        text:
          err?.message ||
          'تعذر الحصول على إجابة من الذكاء الاصطناعي في الوقت الحالي، يرجى التأكد من اتصال الإنترنت والمحاولة لاحقاً.',
        timestamp: new Date().toLocaleTimeString('ar-EG', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    const firstName = user?.name ? user.name.split(' ')[0] : 'أخي الكريم';
    setMessages([
      {
        id: 'welcome-reset',
        sender: 'assistant',
        text: `تم بدء جلسة جديدة يا ${firstName}. تفضل بطرح أي سؤال أو اختر من الاستفسارات السريعة.`,
        timestamp: new Date().toLocaleTimeString('ar-EG', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        suggestedFollowUps: getRoleQuickQuestions(user?.role),
      },
    ]);
  };

  const quickQuestions = getRoleQuickQuestions(user?.role);

  return (
    <>
      {/* الزر الدائري العائم لفتح المساعد الذكي */}
      <div className="fixed bottom-6 left-6 z-40 [direction:rtl]">
        {!isOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="group relative w-14 h-14 rounded-full bg-gradient-to-tr from-[#1C4B33] via-[#245b3e] to-[#2D5A27] text-white shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer border-2 border-[#C28E5C] hover:scale-110 active:scale-95 flex items-center justify-center"
            title="مساعد بَيَان الذكي (Google Gemini)"
            aria-label="فتح مساعد بَيَان الذكي"
          >
            {/* حلقة نبض محيطية */}
            <span className="absolute -inset-1 rounded-full bg-[#C28E5C]/30 animate-ping opacity-60 pointer-events-none" />

            {/* أيقونة المساعد */}
            <div className="relative flex items-center justify-center">
              <Bot className="w-7 h-7 text-white transition-transform group-hover:scale-110" />
              <Sparkles className="w-3.5 h-3.5 text-[#C28E5C] absolute -top-1 -right-1 animate-pulse" />
            </div>

            {/* مؤشر الجاهزية */}
            <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-[#1C4B33] shadow-xs" />

            {/* تلميح نصي عند التحويم */}
            <span className="pointer-events-none absolute right-full ml-0 mr-3 px-3 py-1.5 rounded-xl bg-stone-900/95 text-white text-xs font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg border border-stone-700/50 flex items-center gap-1.5">
              <span>مساعد بَيَان الذكي</span>
              <span className="text-[10px] py-0.5 px-1.5 rounded-md bg-[#C28E5C]/30 text-[#C28E5C] font-semibold">
                AI
              </span>
            </span>
          </button>
        )}
      </div>

      {/* نافذة المحادثة العائمة */}
      {isOpen && (
        <div
          className={`fixed z-50 transition-all duration-300 ease-out [direction:rtl] flex flex-col bg-white border border-stone-200/90 shadow-2xl rounded-2xl sm:rounded-3xl overflow-hidden ${
            isExpanded
              ? 'inset-3 sm:inset-6 max-w-4xl mx-auto'
              : 'bottom-4 left-4 right-4 sm:right-auto sm:left-6 w-auto sm:w-[440px] h-[82vh] max-h-[640px]'
          }`}
        >
          {/* رأس نافذة المحادثة */}
          <div className="bg-[#1C4B33] text-white px-4 py-3.5 flex items-center justify-between shrink-0 border-b border-[#143725]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center border border-white/15">
                <Sparkles className="w-4 h-4 text-[#C28E5C]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-white tracking-tight">
                    مساعد بَيَان الذكي
                  </h3>
                  <span className="text-[10px] font-bold py-0.5 px-1.5 rounded-full bg-[#C28E5C]/30 text-[#C28E5C] border border-[#C28E5C]/50">
                    Gemini AI
                  </span>
                </div>
                <p className="text-[10px] text-stone-300 font-medium">
                  مدعوم بسياق المركز الحي ومحرك الإنذار المبكر
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearChat}
                className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="بدء محادثة جديدة"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer hidden sm:block"
                title={isExpanded ? 'تصغير' : 'توسيع'}
              >
                {isExpanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* تدفق رسائل المحادثة */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-stone-50/50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${
                  msg.sender === 'user' ? 'justify-start flex-row-reverse' : 'justify-start'
                }`}
              >
                {/* الصورة الرمزية للمرسل */}
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                    msg.sender === 'user'
                      ? 'bg-[#C28E5C] text-white'
                      : 'bg-[#1C4B33] text-[#C28E5C]'
                  }`}
                >
                  {msg.sender === 'user' ? (
                    <User className="w-3.5 h-3.5" />
                  ) : (
                    <Bot className="w-3.5 h-3.5" />
                  )}
                </div>

                {/* فقاعة الرسالة */}
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed transition-all shadow-2xs ${
                    msg.sender === 'user'
                      ? 'bg-[#1C4B33] text-white rounded-tr-none font-medium'
                      : 'bg-white text-stone-800 border border-stone-200/90 rounded-tl-none font-normal'
                  }`}
                >
                  <p className={`whitespace-pre-line leading-relaxed break-words ${msg.sender === 'user' ? 'text-white' : 'text-stone-900'}`}>
                    {msg.text}
                  </p>

                  <div className="flex items-center justify-between gap-3 mt-1.5 pt-1 border-t border-black/5 text-[9px] text-stone-400">
                    <span>{msg.timestamp}</span>
                    {msg.generatedByAI && (
                      <span className="text-[#1C4B33] font-bold">إجابة مولدة بالذكاء الاصطناعي ✨</span>
                    )}
                  </div>

                  {/* أسئلة المتابعة المقترحة */}
                  {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-stone-100 space-y-1.5">
                      <span className="text-[10px] font-bold text-stone-500 block">
                        أسئلة ومتابعات مقترحة:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.suggestedFollowUps.map((q, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSend(q)}
                            disabled={loading}
                            className="text-[11px] font-semibold text-[#1C4B33] bg-[#1C4B33]/5 hover:bg-[#1C4B33]/15 border border-[#1C4B33]/20 px-2.5 py-1 rounded-lg transition-colors text-right cursor-pointer disabled:opacity-50"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* مؤشر الكتابة والتحليل */}
            {loading && (
              <div className="flex gap-2.5 justify-start">
                <div className="w-7 h-7 rounded-xl bg-[#1C4B33] text-[#C28E5C] flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="bg-white border border-stone-200/90 rounded-2xl rounded-tl-none px-4 py-3 text-xs text-stone-500 flex items-center gap-2 shadow-2xs">
                  <Loader2 className="w-3.5 h-3.5 text-[#1C4B33] animate-spin" />
                  <span>المساعد الذكي يقوم بتحليل بيانات المركز وصياغة الإجابة...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* شريط الأسئلة السريعة في بداية المحادثة */}
          {messages.length <= 1 && quickQuestions.length > 0 && (
            <div className="px-4 py-2 bg-stone-100/70 border-t border-stone-200/80 overflow-x-auto">
              <span className="text-[10px] font-bold text-stone-500 block mb-1">
                استفسارات شائعة لـ ({user?.role}):
              </span>
              <div className="flex items-center gap-1.5 flex-nowrap whitespace-nowrap">
                {quickQuestions.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSend(q)}
                    disabled={loading}
                    className="text-[10px] font-semibold text-stone-700 bg-white border border-stone-200 px-2.5 py-1 rounded-full hover:bg-stone-50 hover:border-stone-300 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* منطقة إدخال السؤال */}
          <div className="p-3 bg-white border-t border-stone-200/90 shrink-0 space-y-1.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="اسأل المساعد الذكي عن الطلاب، الحلقات، التقارير..."
                disabled={loading}
                className="flex-1 text-xs bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-stone-800 placeholder-stone-400 focus:outline-hidden focus:ring-2 focus:ring-[#1C4B33]/20 focus:border-[#1C4B33] transition-all disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="p-2.5 bg-[#1C4B33] hover:bg-[#143725] text-white rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0 shadow-xs"
                title="إرسال"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowUp className="w-4 h-4" />
                )}
              </button>
            </form>

            <p className="text-[9px] text-stone-400 text-center font-normal">
              يستند «مُساعد بَيَان» إلى أحدث بيانات الحلقات وسجلات التسميع الموثقة في المنصة.
            </p>
          </div>
        </div>
      )}
    </>
  );
};
