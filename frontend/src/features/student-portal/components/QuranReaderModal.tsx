'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  BookOpen,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  CheckCircle2,
  Bookmark,
  Layers,
  Eye,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  QURAN_SURAHS,
  findSurahByName,
  toArabicNumerals,
} from '@/shared/constants/quran.constant';

export interface QuranTargetRange {
  surahName: string;
  surahNumber?: number;
  fromAyah: number;
  toAyah: number;
  pillarLabel: string;
  pillarType?: 'new' | 'minor' | 'major';
}

interface QuranReaderModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetRange: QuranTargetRange | null;
}

interface AyahItem {
  number: number; // رقم الآية العام من 1 إلى 6236
  numberInSurah: number;
  text: string;
  juz: number;
  page: number;
}

interface SurahData {
  number: number;
  name: string;
  englishName: string;
  revelationType: string;
  numberOfAyahs: number;
  ayahs: AyahItem[];
}

export const QuranReaderModal: React.FC<QuranReaderModalProps> = ({
  isOpen,
  onClose,
  targetRange,
}) => {
  // تحديد رقم السورة الأولي من targetRange أو التعيين الافتراضي إلى 1 (الفاتحة)
  const initialSurah = targetRange?.surahNumber || (targetRange ? findSurahByName(targetRange.surahName)?.number : 1) || 1;

  const [currentSurahNum, setCurrentSurahNum] = useState<number>(initialSurah);
  const [surahData, setSurahData] = useState<SurahData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // الإعدادات والأوضاع
  const [fontSize, setFontSize] = useState<number>(26); // بوحدة البكسل px
  const [viewMode, setViewMode] = useState<'full' | 'ward_only'>('full');

  // حالة الصوت
  const [playingAyahGlobal, setPlayingAyahGlobal] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isWardSequentialPlaying, setIsWardSequentialPlaying] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // مراجع للتمرير التلقائي
  const startAyahRef = useRef<HTMLDivElement | null>(null);
  const readerContainerRef = useRef<HTMLDivElement | null>(null);

  // مزامنة الحالة عند تغير targetRange لدى الفتح
  useEffect(() => {
    if (isOpen && targetRange) {
      const resolved = targetRange.surahNumber || findSurahByName(targetRange.surahName)?.number || 1;
      setCurrentSurahNum(resolved);
      setIsWardSequentialPlaying(false);
      setPlayingAyahGlobal(null);
      setIsPlaying(false);
      if (audioRef.current) {
        audioRef.current.pause();
      }
    }
  }, [isOpen, targetRange]);

  // جلب نص السورة
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setLoading(true);
    setError(null);

    fetch(`https://api.alquran.cloud/v1/surah/${currentSurahNum}/quran-uthmani`)
      .then((res) => {
        if (!res.ok) throw new Error('فشل في جلب آيات السورة من المصحف الإلكتروني');
        return res.json();
      })
      .then((json) => {
        if (isMounted) {
          if (json.code === 200 && json.data) {
            setSurahData(json.data);
          } else {
            throw new Error(json.data || 'تعذر تحميل الآيات');
          }
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message || 'حدث خطأ أثناء تحميل السورة');
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, currentSurahNum]);

  // التمرير التلقائي إلى بداية الوِرد فور اكتمال تحميل المحتوى
  useEffect(() => {
    if (!loading && surahData && startAyahRef.current) {
      const timer = setTimeout(() => {
        startAyahRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [loading, surahData, currentSurahNum]);

  // معالجة مفتاح ESC للإغلاق
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // منطق تشغيل الصوت
  const playAyahAudio = useCallback((globalAyahNumber: number) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audioUrl = `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalAyahNumber}.mp3`;
    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    setPlayingAyahGlobal(globalAyahNumber);
    setIsPlaying(true);

    audio.play().catch((e) => {
      console.warn('Audio playback error:', e);
      setIsPlaying(false);
      setPlayingAyahGlobal(null);
    });

    audio.onended = () => {
      setIsPlaying(false);
      setPlayingAyahGlobal(null);
    };
  }, []);

  // إيقاف الصوت
  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
    setPlayingAyahGlobal(null);
    setIsWardSequentialPlaying(false);
  }, []);

  // التشغيل المتسلسل لوِرد اليوم
  const startSequentialWardAudio = useCallback(() => {
    if (!surahData || !targetRange) return;

    // تصفية الآيات ضمن النطاق المستهدف
    const wardAyahs = surahData.ayahs.filter(
      (a) => a.numberInSurah >= targetRange.fromAyah && a.numberInSurah <= targetRange.toAyah
    );

    if (wardAyahs.length === 0) return;

    setIsWardSequentialPlaying(true);
    let currentIndex = 0;

    const playNext = () => {
      if (currentIndex >= wardAyahs.length) {
        setIsWardSequentialPlaying(false);
        setIsPlaying(false);
        setPlayingAyahGlobal(null);
        return;
      }

      const ayah = wardAyahs[currentIndex];
      setPlayingAyahGlobal(ayah.number);
      setIsPlaying(true);

      const audioUrl = `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${ayah.number}.mp3`;
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.play().catch((err) => {
        console.warn('Playback error:', err);
        setIsWardSequentialPlaying(false);
        setIsPlaying(false);
      });

      audio.onended = () => {
        currentIndex++;
        playNext();
      };
    };

    playNext();
  }, [surahData, targetRange]);

  if (!isOpen) return null;

  const currentSurahMeta = QURAN_SURAHS.find((s) => s.number === currentSurahNum);
  const isTargetSurah = targetRange && (targetRange.surahNumber === currentSurahNum || findSurahByName(targetRange.surahName)?.number === currentSurahNum);

  // معالجة البسملة
  const showBasmalahHeader = currentSurahNum !== 1 && currentSurahNum !== 9;

  // تصفية الآيات عند تفعيل وضع العرض "ward_only"
  const displayedAyahs = surahData?.ayahs.filter((ayah) => {
    if (viewMode === 'ward_only' && isTargetSurah && targetRange) {
      return (
        ayah.numberInSurah >= targetRange.fromAyah &&
        ayah.numberInSurah <= targetRange.toAyah
      );
    }
    return true;
  }) || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      {/* بطاقة مربع الحوار المنبثق */}
      <div className="relative w-full max-w-5xl h-[92vh] max-h-[920px] bg-[#FCFBF7] rounded-3xl border border-[#E8DEC9] shadow-2xl flex flex-col overflow-hidden text-slate-800">
        
        {/* الشريط الزخرفي الإسلامي العلوي */}
        <div className="h-2.5 bg-gradient-to-r from-emerald-800 via-amber-400 to-emerald-800 shrink-0" />

        {/* الشريط العلوي والتنقل للنافذة المنبثقة */}
        <div className="p-4 sm:p-5 bg-white/95 border-b border-amber-100/80 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 shadow-2xs">
          
          {/* اليمين: معلومات السورة وسياق الوِرد */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-amber-300 flex items-center justify-center shadow-xs border border-emerald-700/60 font-black text-xl">
              📖
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg sm:text-xl font-black text-slate-900">
                  {surahData ? `سُورَةُ ${surahData.name}` : `سورة ${currentSurahMeta?.name || ''}`}
                </h3>

                {currentSurahMeta && (
                  <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                    رقمها ({currentSurahMeta.number}) • آياتها ({currentSurahMeta.totalAyahs})
                  </span>
                )}
              </div>

              {/* لافتة الوِرد المستهدف */}
              {isTargetSurah && targetRange ? (
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-xs font-black text-emerald-800 bg-emerald-100/90 px-2.5 py-0.5 rounded-lg flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-600 fill-emerald-500" />
                    <span>{targetRange.pillarLabel}</span>
                  </span>
                  <span className="text-xs font-bold text-slate-600">
                    الورد المحدد: من الآية{' '}
                    <strong className="text-emerald-800 font-mono font-black">{targetRange.fromAyah}</strong>{' '}
                    إلى{' '}
                    <strong className="text-emerald-800 font-mono font-black">{targetRange.toAyah}</strong>
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-500 mt-0.5">
                  المصحف الشريف بالرسم العثماني المعتمد
                </p>
              )}
            </div>
          </div>

          {/* اليسار: أدوات التحكم والإغلاق */}
          <div className="flex items-center gap-2 flex-wrap justify-between md:justify-end">
            {/* القائمة المنسدلة لاختيار السورة */}
            <select
              value={currentSurahNum}
              onChange={(e) => {
                stopAudio();
                setCurrentSurahNum(Number(e.target.value));
              }}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold py-1.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700 cursor-pointer shadow-2xs"
            >
              {QURAN_SURAHS.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {s.name} ({s.totalAyahs} آية)
                </option>
              ))}
            </select>

            {/* التنقل للسورة السابقة / التالية */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  if (currentSurahNum < 114) {
                    stopAudio();
                    setCurrentSurahNum(currentSurahNum + 1);
                  }
                }}
                disabled={currentSurahNum >= 114}
                title="السورة التالية"
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg disabled:opacity-30 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (currentSurahNum > 1) {
                    stopAudio();
                    setCurrentSurahNum(currentSurahNum - 1);
                  }
                }}
                disabled={currentSurahNum <= 1}
                title="السورة السابقة"
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg disabled:opacity-30 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* أدوات ضبط حجم الخط */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setFontSize((prev) => Math.min(prev + 3, 40))}
                title="تكبير الخط"
                className="p-1.5 text-slate-700 hover:text-slate-900 hover:bg-white rounded-lg cursor-pointer transition-colors"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setFontSize((prev) => Math.max(prev - 3, 18))}
                title="تصغير الخط"
                className="p-1.5 text-slate-700 hover:text-slate-900 hover:bg-white rounded-lg cursor-pointer transition-colors"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            </div>

            {/* زر الإغلاق */}
            <button
              type="button"
              onClick={() => {
                stopAudio();
                onClose();
              }}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              title="إغلاق المصحف (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* شريط الأدوات الفرعي: صوت الوِرد، وتبديل وضع العرض */}
        <div className="px-5 py-2.5 bg-amber-50/60 border-b border-amber-200/50 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          {/* زر التلاوة الصوتية */}
          <div className="flex items-center gap-2">
            {isWardSequentialPlaying ? (
              <button
                type="button"
                onClick={stopAudio}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold transition-all shadow-xs cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>إيقاف التلاوة</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startSequentialWardAudio}
                disabled={!isTargetSurah || loading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold transition-all shadow-xs cursor-pointer disabled:opacity-40"
              >
                <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                <span>استماع لورد اليوم (الشيخ مشاري العفاسي)</span>
              </button>
            )}

            {isPlaying && (
              <span className="flex items-center gap-1 text-emerald-800 font-bold bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>جاري الترتيل...</span>
              </span>
            )}
          </div>

          {/* تبديل وضع العرض: كامل السورة مقابل الوِرد فقط */}
          {isTargetSurah && (
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-amber-200/80 shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode('full')}
                className={`px-3 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                  viewMode === 'full'
                    ? 'bg-emerald-800 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                عرض السورة كاملة
              </button>
              <button
                type="button"
                onClick={() => setViewMode('ward_only')}
                className={`px-3 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                  viewMode === 'ward_only'
                    ? 'bg-emerald-800 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                تركيز على الورد فقط 🎯
              </button>
            </div>
          )}
        </div>

        {/* حاوية محتوى المصحف الشريف */}
        <div
          ref={readerContainerRef}
          className="flex-1 overflow-y-auto px-4 sm:px-8 lg:px-14 py-8 bg-[#FAF7F0] space-y-8 select-text"
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center py-32 text-center">
              <Loader2 className="w-10 h-10 text-emerald-800 animate-spin mb-3" />
              <p className="text-base font-black text-slate-800">
                جاري فتح صفحات السورة الكريمة...
              </p>
              <span className="text-xs text-slate-500 mt-1">«وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا»</span>
            </div>
          ) : error ? (
            <div className="p-8 bg-amber-50 rounded-3xl border border-amber-200 text-center max-w-md mx-auto my-12">
              <AlertCircle className="w-8 h-8 text-amber-700 mx-auto mb-2" />
              <h4 className="text-base font-black text-slate-900 mb-1">تعذر تحميل السورة</h4>
              <p className="text-xs text-slate-600 mb-4">{error}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setError(null);
                  fetch(`https://api.alquran.cloud/v1/surah/${currentSurahNum}/quran-uthmani`)
                    .then((r) => r.json())
                    .then((j) => setSurahData(j.data))
                    .catch((e) => setError(e.message))
                    .finally(() => setLoading(false));
                }}
                className="px-5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : surahData ? (
            <div className="max-w-4xl mx-auto space-y-6">
              
              {/* الترويسة الزخرفية للسورة */}
              <div className="relative py-4 px-6 text-center rounded-2xl bg-gradient-to-r from-amber-100/60 via-amber-50 to-amber-100/60 border-2 border-amber-300/80 shadow-2xs">
                <div className="text-xs font-bold text-amber-800 tracking-widest mb-1">
                  سُورَةُ {surahData.name} • {surahData.revelationType === 'Meccan' ? 'مَكِّيَّة' : 'مَدَنِيَّة'}
                </div>
                <div className="text-xs text-slate-500">
                  عدد آياتها {toArabicNumerals(surahData.numberOfAyahs)} آية
                </div>
              </div>

              {/* البسملة */}
              {showBasmalahHeader && (
                <div className="text-center py-4">
                  <div
                    className="font-quran text-2xl sm:text-3xl lg:text-4xl text-slate-800 tracking-wider select-none leading-relaxed"
                    style={{ fontFamily: 'var(--font-quran), "Amiri Quran", serif' }}
                  >
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                  </div>
                </div>
              )}

              {/* حاوية الآيات */}
              <div className="bg-white/80 backdrop-blur-xs p-6 sm:p-10 rounded-3xl border border-[#E9DFCE] shadow-sm leading-[2.6] sm:leading-[2.9] text-justify">
                {displayedAyahs.map((ayah) => {
                  const isWithinWard =
                    isTargetSurah &&
                    targetRange &&
                    ayah.numberInSurah >= targetRange.fromAyah &&
                    ayah.numberInSurah <= targetRange.toAyah;

                  const isStartOfWard =
                    isTargetSurah && targetRange && ayah.numberInSurah === targetRange.fromAyah;

                  const isEndOfWard =
                    isTargetSurah && targetRange && ayah.numberInSurah === targetRange.toAyah;

                  const isAudioActive = playingAyahGlobal === ayah.number;

                  // إزالة بادئة البسملة إذا أدرجتها واجهة البرمجة في الآية 1 من غير سورتي الفاتحة والتوبة (1 و 9)
                  let cleanText = ayah.text;
                  if (currentSurahNum !== 1 && currentSurahNum !== 9 && ayah.numberInSurah === 1) {
                    cleanText = cleanText.replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '');
                  }

                  return (
                    <React.Fragment key={ayah.number}>
                      {/* مؤشر اختياري قبل بداية الوِرد */}
                      {isStartOfWard && (
                        <div
                          ref={startAyahRef}
                          className="my-3 block p-2 rounded-xl bg-gradient-to-r from-emerald-100/90 via-emerald-50 to-white border-r-4 border-emerald-600 text-xs font-black text-emerald-900 shadow-2xs"
                        >
                          <span className="flex items-center gap-1.5">
                            <Bookmark className="w-3.5 h-3.5 text-emerald-700" />
                            <span>بداية ورد اليوم ({targetRange?.pillarLabel}) — الآية {ayah.numberInSurah}</span>
                          </span>
                        </div>
                      )}

                      <span
                        className={`inline transition-all duration-200 rounded-lg px-1.5 py-0.5 mx-0.5 relative group ${
                          isAudioActive
                            ? 'bg-amber-300/80 text-amber-950 font-bold ring-2 ring-amber-400'
                            : isWithinWard
                            ? 'bg-emerald-100/60 hover:bg-emerald-100 text-slate-900 border-b-2 border-emerald-500'
                            : 'hover:bg-slate-100 text-slate-800'
                        }`}
                        style={{
                          fontSize: `${fontSize}px`,
                          fontFamily: 'var(--font-quran), "Amiri Quran", "Traditional Arabic", serif',
                        }}
                      >
                        {cleanText}
                        
                        {/* Ayah End Symbol ﴿١﴾ */}
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            playAyahAudio(ayah.number);
                          }}
                          title={`استماع للآية (${ayah.numberInSurah})`}
                          className={`inline-flex items-center justify-center mx-1.5 px-1 text-[0.75em] font-sans font-bold select-none cursor-pointer rounded-full transition-transform hover:scale-115 active:scale-95 ${
                            isAudioActive
                              ? 'text-amber-900 bg-amber-200'
                              : isWithinWard
                              ? 'text-emerald-800 bg-emerald-200/80 hover:bg-emerald-300'
                              : 'text-amber-700 bg-amber-100/70 hover:bg-amber-200'
                          }`}
                        >
                          ﴿{toArabicNumerals(ayah.numberInSurah)}﴾
                        </span>
                      </span>

                      {/* مؤشر اختياري بعد نهاية الوِرد */}
                      {isEndOfWard && (
                        <div className="my-3 block p-2 rounded-xl bg-gradient-to-r from-amber-100/90 via-amber-50 to-white border-r-4 border-amber-600 text-xs font-black text-amber-900 shadow-2xs">
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />
                            <span>نهاية ورد اليوم — الآية {ayah.numberInSurah} (بارك الله في حفظك!)</span>
                          </span>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* ملاحظة تذييل تحفيزية */}
              {isTargetSurah && targetRange && (
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-900">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>
                      أتممت قراءة وردك؟ عد إلى شاشة ورد اليوم واضغط على <strong>«أتممت تحضير وحفظ وردي في البيت»</strong> لتسجيل جاهزيتك!
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      stopAudio();
                      onClose();
                    }}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold shrink-0 cursor-pointer shadow-xs"
                  >
                    العودة لروضة القرآن ✓
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* شريط الحالة السفلي للنافذة المنبثقة */}
        <div className="p-3 bg-white border-t border-amber-100/80 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>مصحف المدينة النبوية الشريف (رواية حفص عن عاصم)</span>
          </div>

          <div className="flex items-center gap-3">
            <span>انقر على رقم أي آية ﴿١﴾ للاستماع لتلاوتها</span>
            <button
              type="button"
              onClick={() => {
                stopAudio();
                onClose();
              }}
              className="font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              إغلاق [Esc]
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
