'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  GraduationCap,
  Sparkles,
  Lock,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Sliders,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { settingsService } from '../services/settings.service';
import { ICenterSettings, AiTestResult } from '../types/settings.types';

export const SettingsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'profile' | 'academic' | 'ai' | 'security'>('profile');
  const [settings, setSettings] = useState<ICenterSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // حالة اختبار الاتصال بالذكاء الاصطناعي
  const [testingAi, setTestingAi] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<AiTestResult | null>(null);
  const [aiTestError, setAiTestError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    settingsService
      .getSettings()
      .then((data) => {
        if (mounted) {
          setSettings(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err?.message || 'فشل في تحميل إعدادات المركز');
          setLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    setSaving(true);
    setError(null);
    setSaveSuccess(null);

    try {
      const result = await settingsService.updateSettings(settings);
      setSettings(result.settings);
      setSaveSuccess('تم حفظ وتحديث إعدادات المركز بنجاح');
      setTimeout(() => setSaveSuccess(null), 3000);
    } catch (err: any) {
      setError(err?.message || 'فشل في حفظ التغييرات');
    } finally {
      setSaving(false);
    }
  };

  const handleTestAi = async () => {
    setTestingAi(true);
    setAiTestResult(null);
    setAiTestError(null);
    try {
      const result = await settingsService.testAiConnection(settings?.aiSettings?.modelName);
      setAiTestResult(result);
    } catch (err: any) {
      setAiTestError(err?.message || 'تعذر الاتصال بـ Google Gemini API');
    } finally {
      setTestingAi(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center bg-white rounded-3xl border border-stone-200 shadow-xs [direction:rtl]">
        <Loader2 className="w-8 h-8 animate-spin text-[#1C4B33] mx-auto mb-3" />
        <span className="text-xs font-bold text-stone-700">جاري تحميل إعدادات المركز...</span>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-stone-200 [direction:rtl]">
        <p className="text-sm font-bold text-rose-700">تعذر تحميل الإعدادات</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 [direction:rtl]">
      {/* الترويسة العلوية */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#1C4B33] tracking-tight">
            إعدادات المنظومة والمركز
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 font-medium mt-1">
            إدارة الهوية الرسمية، السياسات الأكاديمية للتسميع، تكامل الذكاء الاصطناعي، وأمان الطلاب
          </p>
        </div>

        {/* زر الحفظ العام */}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#1C4B33] hover:bg-[#153826] active:scale-98 text-white rounded-2xl text-xs font-black shadow-md transition-all cursor-pointer disabled:opacity-50"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#C28E5C]" />
              <span>جاري الحفظ...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4 text-[#F5DEB3]" />
              <span>حفظ كافة التغييرات</span>
            </>
          )}
        </button>
      </div>

      {/* لافتات النجاح / الخطأ */}
      {saveSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-black flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
          <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* شريط التبويبات */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-[#1C4B33] text-white shadow-xs'
              : 'bg-white text-stone-700 hover:bg-[#FAF5EB] border border-stone-200'
          }`}
        >
          <Building2 className="w-4 h-4 text-[#C28E5C]" />
          <span>هوية وبيانات المركز</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('academic')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
            activeTab === 'academic'
              ? 'bg-[#1C4B33] text-white shadow-xs'
              : 'bg-white text-stone-700 hover:bg-[#FAF5EB] border border-stone-200'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-[#C28E5C]" />
          <span>المعايير الأكاديمية والتسميع</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ai')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
            activeTab === 'ai'
              ? 'bg-[#1C4B33] text-white shadow-xs'
              : 'bg-white text-stone-700 hover:bg-[#FAF5EB] border border-stone-200'
          }`}
        >
          <Sparkles className="w-4 h-4 text-[#C28E5C]" />
          <span>محرك الذكاء الاصطناعي (Gemini)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
            activeTab === 'security'
              ? 'bg-[#1C4B33] text-white shadow-xs'
              : 'bg-white text-stone-700 hover:bg-[#FAF5EB] border border-stone-200'
          }`}
        >
          <Lock className="w-4 h-4 text-[#C28E5C]" />
          <span>أمان الدخول السريع (PIN)</span>
        </button>
      </div>

      {/* التبويب 1: هوية المركز وملفه التعريفي */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-2xs space-y-6">
          <div className="border-b border-stone-100 pb-4">
            <h2 className="text-base font-black text-[#1C4B33] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#C28E5C]" />
              <span>البيانات الأساسية لمركز تحفيظ القرآن</span>
            </h2>
            <p className="text-xs text-stone-600 mt-1">
              تظهر هذه البيانات في ترويسة التقارير الرسمية وشهادات الإنجاز الصادرة من المنظومة
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* اسم المركز */}
            <div>
              <label className="block text-xs font-black text-stone-800 mb-1.5">
                اسم المركز القرآني الرسمي:
              </label>
              <input
                type="text"
                value={settings.centerName}
                onChange={(e) => setSettings({ ...settings, centerName: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-stone-900 font-bold text-xs focus:ring-2 focus:ring-[#1C4B33] focus:outline-none"
              />
            </div>

            {/* الشعار اللفظي */}
            <div>
              <label className="block text-xs font-black text-stone-800 mb-1.5">
                الشعار اللفظي أو الرؤية:
              </label>
              <input
                type="text"
                value={settings.slogan}
                onChange={(e) => setSettings({ ...settings, slogan: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-stone-900 font-bold text-xs focus:ring-2 focus:ring-[#1C4B33] focus:outline-none"
              />
            </div>

            {/* رقم الهاتف */}
            <div>
              <label className="block text-xs font-black text-stone-800 mb-1.5">
                رقم هاتف المركز / الواتساب:
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
                <input
                  type="text"
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="w-full pr-10 pl-4 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-stone-900 font-mono font-bold text-xs focus:ring-2 focus:ring-[#1C4B33] focus:outline-none"
                />
              </div>
            </div>

            {/* البريد الإلكتروني */}
            <div>
              <label className="block text-xs font-black text-stone-800 mb-1.5">
                البريد الإلكتروني الرسمي:
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="w-full pr-10 pl-4 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-stone-900 font-bold text-xs focus:ring-2 focus:ring-[#1C4B33] focus:outline-none"
                />
              </div>
            </div>

            {/* العنوان */}
            <div className="md:col-span-2">
              <label className="block text-xs font-black text-stone-800 mb-1.5">
                مقر المركز والعنوان:
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full pr-10 pl-4 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-stone-900 font-bold text-xs focus:ring-2 focus:ring-[#1C4B33] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* التبويب 2: السياسات الأكاديمية والقرآنية */}
      {activeTab === 'academic' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-2xs space-y-6">
          <div className="border-b border-stone-100 pb-4">
            <h2 className="text-base font-black text-[#1C4B33] flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#C28E5C]" />
              <span>معايير التقييم والإنذار المبكر</span>
            </h2>
            <p className="text-xs text-stone-600 mt-1">
              تحدد هذه القيم نسب النجاح ورصد أخطاء التجويد والحفظ وشروط إطلاق التنبيهات الأكاديمية
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* الحد الأدنى لدرجة النجاح */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200 space-y-2">
              <label className="block text-xs font-black text-[#1C4B33]">
                درجة الاجتياز الصغرى في جلسات التسميع (%):
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="50"
                  max="95"
                  step="5"
                  value={settings.academicPolicy.minimumPassingScore}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      academicPolicy: {
                        ...settings.academicPolicy,
                        minimumPassingScore: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[#1C4B33]"
                />
                <span className="font-mono font-black text-sm text-[#1C4B33] bg-white px-2.5 py-1 rounded-xl border border-stone-300">
                  {settings.academicPolicy.minimumPassingScore}%
                </span>
              </div>
              <span className="text-[11px] text-stone-600 block">
                الحصول على أقل من هذه النسبة يعتبر الجلسة غير مجتازة ويستلزم إعادة التسميع.
              </span>
            </div>

            {/* الحد الأقصى لأخطاء الحفظ */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200 space-y-2">
              <label className="block text-xs font-black text-[#1C4B33]">
                الحد الأقصى لأخطاء الحفظ المسموحة بالجلسة:
              </label>
              <input
                type="number"
                min="0"
                max="10"
                value={settings.academicPolicy.maxMemorizationMistakesAllowed}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    academicPolicy: {
                      ...settings.academicPolicy,
                      maxMemorizationMistakesAllowed: Number(e.target.value),
                    },
                  })
                }
                className="w-full px-4 py-2 bg-white border border-stone-300 rounded-xl text-stone-900 font-mono font-bold text-xs focus:ring-2 focus:ring-[#1C4B33] focus:outline-none"
              />
              <span className="text-[11px] text-stone-600 block">
                تجاوز هذا العدد يعتبر مؤشراً لضعف الربط والاسترجاع.
              </span>
            </div>

            {/* الحد الأقصى لأخطاء التجويد */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200 space-y-2">
              <label className="block text-xs font-black text-[#1C4B33]">
                الحد الأقصى لأخطاء التجويد والمخارج المسموحة:
              </label>
              <input
                type="number"
                min="0"
                max="20"
                value={settings.academicPolicy.maxTajweedMistakesAllowed}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    academicPolicy: {
                      ...settings.academicPolicy,
                      maxTajweedMistakesAllowed: Number(e.target.value),
                    },
                  })
                }
                className="w-full px-4 py-2 bg-white border border-stone-300 rounded-xl text-stone-900 font-mono font-bold text-xs focus:ring-2 focus:ring-[#1C4B33] focus:outline-none"
              />
              <span className="text-[11px] text-stone-600 block">
                يشمل أحكام النون الساكنة والمدود ومخارج الحروف.
              </span>
            </div>

            {/* عتبة تنبيه الإخفاقات المتتالية */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200 space-y-2">
              <label className="block text-xs font-black text-[#1C4B33]">
                مرات الرسوب المتتالية لإطلاق إنذار التعثر:
              </label>
              <input
                type="number"
                min="1"
                max="5"
                value={settings.academicPolicy.consecutiveFailsAlertThreshold}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    academicPolicy: {
                      ...settings.academicPolicy,
                      consecutiveFailsAlertThreshold: Number(e.target.value),
                    },
                  })
                }
                className="w-full px-4 py-2 bg-white border border-stone-300 rounded-xl text-stone-900 font-mono font-bold text-xs focus:ring-2 focus:ring-[#1C4B33] focus:outline-none"
              />
              <span className="text-[11px] text-stone-600 block">
                يتم إشعار المشرف التعليمي لاتخاذ إجراء تربوي وتعديل وتيرة الخطة.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* التبويب 3: إعدادات الذكاء الاصطناعي و Gemini */}
      {activeTab === 'ai' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-2xs space-y-6">
          <div className="border-b border-stone-100 pb-4">
            <h2 className="text-base font-black text-[#1C4B33] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#C28E5C]" />
              <span>إعدادات محرك الذكاء الاصطناعي (Google Gemini)</span>
            </h2>
            <p className="text-xs text-stone-600 mt-1">
              ضبط نموذج الذكاء الاصطناعي المسؤول عن اقتراح خطط الحفظ التكيفية وتوليد التقارير الشهرية
            </p>
          </div>

          {/* بطاقة حالة النموذج */}
          <div className="p-5 rounded-2xl bg-linear-to-r from-[#FAF5EB] to-white border border-[#C28E5C]/35 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black text-[#1C4B33] flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-[#C28E5C]" />
                  <span>النموذج المعتمد:</span>
                </span>
                <select
                  value={settings.aiSettings.modelName || 'gemini-3.5-flash-lite'}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      aiSettings: {
                        ...settings.aiSettings,
                        modelName: e.target.value,
                      },
                    })
                  }
                  className="text-xs font-mono font-bold bg-white px-3 py-1.5 rounded-xl border border-[#C28E5C]/35 text-stone-900 focus:outline-hidden focus:ring-2 focus:ring-[#1C4B33]/20"
                >
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (الموصى به — الأسرع والأكثر استقراراً)</option>
                  <option value="gemini-3.5-flash">gemini-3.5-flash (متوازن وعالي الدقة)</option>
                  <option value="gemini-3.6-flash">gemini-3.6-flash (تحليل متقدم)</option>
                  <option value="gemini-3.8-flash">gemini-3.8-flash (أحدث جيل للمهام المعقدة)</option>
                  <option value="gemini-flash-latest">gemini-flash-latest (تحديث تلقائي)</option>
                </select>
              </div>
              <p className="text-xs text-stone-600 mt-1.5">
                محرك التوليد السريع عالي الذكاء والمتخصص في المعالجة باللغة العربية
              </p>
            </div>

            <button
              type="button"
              onClick={handleTestAi}
              disabled={testingAi}
              className="flex items-center gap-1.5 px-4 py-2 bg-white border border-[#C28E5C]/40 hover:bg-[#FAF5EB] rounded-xl text-xs font-black text-[#1C4B33] shadow-2xs transition-all cursor-pointer disabled:opacity-50 active:scale-95 shrink-0"
            >
              {testingAi ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C28E5C]" />
                  <span>جاري فحص الاتصال...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-[#C28E5C]" />
                  <span>فحص الاتصال المباشر (Ping)</span>
                </>
              )}
            </button>
          </div>

          {/* نتائج اختبار الذكاء الاصطناعي */}
          {aiTestResult && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 font-bold flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <span>
                  تم الاتصال بنجاح بمحرك <strong>{aiTestResult.model}</strong> • الرد: «
                  {aiTestResult.reply}»
                </span>
              </div>
              <span className="font-mono text-emerald-800 bg-white px-2.5 py-0.5 rounded-md border border-emerald-300">
                {aiTestResult.latencyMs}ms
              </span>
            </div>
          )}

          {aiTestError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-700 shrink-0" />
              <span>{aiTestError}</span>
            </div>
          )}

          {/* مفاتيح تفعيل المزايا */}
          <div className="space-y-4 pt-2">
            <label className="flex items-center justify-between p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200 cursor-pointer">
              <div>
                <span className="block text-xs font-black text-stone-900">
                  توليد الخطط الأسبوعية التكيفية بالذكاء الاصطناعي
                </span>
                <span className="block text-[11px] text-stone-600 mt-0.5">
                  تحليل مستوى الطالب واقتراح وتيرة الحفظ تلقائياً كل أسبوع
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.aiSettings.enableAdaptivePlans}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    aiSettings: {
                      ...settings.aiSettings,
                      enableAdaptivePlans: e.target.checked,
                    },
                  })
                }
                className="w-5 h-5 accent-[#1C4B33] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200 cursor-pointer">
              <div>
                <span className="block text-xs font-black text-stone-900">
                  تقارير الأداء الشهرية الوصفية (AI Reports)
                </span>
                <span className="block text-[11px] text-stone-600 mt-0.5">
                  صياغة ملخص تربوي متقن يحلل التسميع، التجويد، والحضور بدقة واقعية
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.aiSettings.enableMonthlyReports}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    aiSettings: {
                      ...settings.aiSettings,
                      enableMonthlyReports: e.target.checked,
                    },
                  })
                }
                className="w-5 h-5 accent-[#1C4B33] cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}

      {/* التبويب 4: وصول الطلاب وأمان رمز الدخول (PIN) */}
      {activeTab === 'security' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-2xs space-y-6">
          <div className="border-b border-stone-100 pb-4">
            <h2 className="text-base font-black text-[#1C4B33] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#C28E5C]" />
              <span>سياسات الدخول السريع للطلاب (Student PIN Security)</span>
            </h2>
            <p className="text-xs text-stone-600 mt-1">
              إعدادات رمز الدخول السريع الفريد للأطفال في حلقات التحفيظ
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* طول رمز الدخول (PIN) */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200 space-y-2">
              <label className="block text-xs font-black text-[#1C4B33]">
                طول رمز الـ PIN السريع (عدد الخانات):
              </label>
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-base text-[#1C4B33] bg-white px-3 py-1.5 rounded-xl border border-stone-300">
                  {settings.studentPinSettings.pinLength} أرقام
                </span>
                <span className="text-xs text-stone-600 font-bold">
                  (معتمد: ٤ أرقام فريدة لكل طالب للدخول الفوري)
                </span>
              </div>
              <span className="text-[11px] text-stone-600 block">
                مخصص للأطفال للدخول بسهولة دون الحاجة لكتابة بريد أو اسم.
              </span>
            </div>

            {/* الحد الأقصى لمحاولات إدخال رمز الدخول (PIN) */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200 space-y-2">
              <label className="block text-xs font-black text-[#1C4B33]">
                الحد الأقصى للمحاولات الخاطئة المتتالية:
              </label>
              <input
                type="number"
                min="3"
                max="10"
                value={settings.studentPinSettings.maxAttempts}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    studentPinSettings: {
                      ...settings.studentPinSettings,
                      maxAttempts: Number(e.target.value),
                    },
                  })
                }
                className="w-full px-4 py-2 bg-white border border-stone-300 rounded-xl text-stone-900 font-mono font-bold text-xs focus:ring-2 focus:ring-[#1C4B33] focus:outline-none"
              />
              <span className="text-[11px] text-stone-600 block">
                عدد المحاولات المسموحة قبل طلب التحقق من ولي الأمر أو الإدارة.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
