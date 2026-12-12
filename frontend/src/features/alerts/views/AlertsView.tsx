'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  PerformanceAlertItem,
  AlertStatsOverviewData,
  AlertSeverity,
  AlertStatus,
  AlertType,
  ALERT_SEVERITY_CONFIG,
  ALERT_STATUS_CONFIG,
} from '../types/alert.types';
import { alertService } from '../services/alert.service';
import { AlertCard } from '../components/AlertCard';
import { PerformanceAlertsTable } from '../components/PerformanceAlertsTable';
import { AlertStatsOverview } from '../components/AlertStatsOverview';
import { halaqahService, Halaqah } from '@/features/halaqat';
import { useAuthSession } from '@/features/auth';
import { UserRole } from '@/shared';
import {
  ShieldAlert,
  AlertTriangle,
  Sparkles,
  Zap,
  Filter,
  Loader2,
  CheckCircle2,
  BookOpen,
  Calendar,
  RefreshCw,
  Table as TableIcon,
  LayoutGrid,
} from 'lucide-react';

export const AlertsView: React.FC = () => {
  const { user } = useAuthSession();
  const isTeacher = user?.role === UserRole.TEACHER;
  const canManage =
    user?.role === UserRole.ADMIN ||
    user?.role === UserRole.SUPERVISOR ||
    user?.role === UserRole.REGISTRAR ||
    user?.role === UserRole.TEACHER;

  // بيانات التنبيهات
  const [alerts, setAlerts] = useState<PerformanceAlertItem[]>([]);
  const [stats, setStats] = useState<AlertStatsOverviewData>({
    totalActive: 0,
    criticalCount: 0,
    highCount: 0,
    mediumCount: 0,
    resolvedCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  // عوامل التصفية
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<string>('ALL');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ACTIVE');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // الحلقات
  const [halaqat, setHalaqat] = useState<Halaqah[]>([]);

  // جلب الحلقات
  useEffect(() => {
    halaqahService
      .getHalaqat({ status: 'ACTIVE', limit: 100 })
      .then((res) => {
        setHalaqat(res.halaqat || res.items || []);
      })
      .catch((err) => console.error('Failed to load halaqat for alerts:', err));
  }, []);

  // جلب التنبيهات والإحصائيات
  const loadAlerts = useCallback(async () => {
    setIsLoading(true);
    try {
      const [alertsRes, statsRes] = await Promise.all([
        alertService.getAlerts({
          halaqahId: selectedHalaqahId !== 'ALL' ? selectedHalaqahId : undefined,
          severity: selectedSeverity !== 'ALL' ? (selectedSeverity as AlertSeverity) : undefined,
          status: selectedStatus as any,
          limit: 50,
        }),
        alertService.getAlertsStats(
          selectedHalaqahId !== 'ALL' ? selectedHalaqahId : undefined
        ),
      ]);

      setAlerts(alertsRes.alerts || []);
      setStats(statsRes);
    } catch (err) {
      console.error('Failed to load alerts:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedHalaqahId, selectedSeverity, selectedStatus]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  // تشغيل فحص الإنذار المبكر المباشر على الحلقة المحددة (أو الحلقة الأولى)
  const handleTriggerScan = async () => {
    const targetHalaqahId =
      isTeacher && user?.halaqahId
        ? user.halaqahId
        : selectedHalaqahId !== 'ALL'
        ? selectedHalaqahId
        : halaqat.length > 0
        ? halaqat[0].id
        : null;

    if (!targetHalaqahId) return;

    setIsScanning(true);
    setScanMessage(null);

    try {
      const res = await alertService.scanHalaqah(targetHalaqahId);
      setScanMessage(res.message || 'تم فحص مؤشرات الحلقة بنجاح');
      await loadAlerts();
      setTimeout(() => setScanMessage(null), 5000);
    } catch (err: any) {
      console.error('Failed to run early warning scan:', err);
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. لافتة الترويسة */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-sm">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {isTeacher ? 'إنذارات التعثر والتدخل لطلابي' : 'محرك الإنذار المبكر ورصد التعثر الأكاديمي'}
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              {isTeacher
                ? `كشف استباقي لتراجع تسميع طلاب ${user?.halaqahName || 'حلقتك'}، تكرار الغياب، وتفويت الأوراد مع اقتراح التدخل العلاجي الذكي`
                : 'كشف استباقي لتراجع التسميع، تكرار الغياب، وتفويت الأوراد مع اقتراح التدخل العلاجي بالذكاء الاصطناعي'}
            </p>
          </div>
        </div>

        {canManage && (
          <button
            type="button"
            disabled={isScanning || (!isTeacher && halaqat.length === 0)}
            onClick={handleTriggerScan}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs sm:text-sm font-black transition-all shadow-sm active:scale-95 cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {isScanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>جاري فحص مؤشرات الطلاب...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 text-[#C28E5C]" />
                <span>{isTeacher ? 'فحص فوري لطلاب حلقتي ⚡' : 'فحص فوري بالإنذار المبكر ⚡'}</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* تنبيه نجاح الفحص */}
      {scanMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold flex items-center justify-between animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{scanMessage}</span>
          </div>
          <button
            onClick={() => setScanMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* 2. مؤشرات الأداء الرئيسية للنظرة العامة العلوية */}
      <AlertStatsOverview stats={stats} isLoading={isLoading} />

      {/* 3. شريط عوامل التصفية */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            {/* تصفية الحلقة (للمسؤولين والمشرفين فقط) */}
            {!isTeacher && (
              <div className="min-w-[200px] flex-1 sm:flex-initial">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  الحلقة القرآنية
                </label>
                <select
                  value={selectedHalaqahId}
                  onChange={(e) => setSelectedHalaqahId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
                >
                  <option value="ALL">جميع الحلقات القرآنية</option>
                  {halaqat.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* تصفية مستوى الخطورة */}
            <div className="min-w-[150px] flex-1 sm:flex-initial">
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                مستوى الخطورة
              </label>
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
              >
                <option value="ALL">جميع المستويات</option>
                {Object.values(AlertSeverity).map((sev) => (
                  <option key={sev} value={sev}>
                    {ALERT_SEVERITY_CONFIG[sev].label}
                  </option>
                ))}
              </select>
            </div>

            {/* تصفية الحالة */}
            <div className="min-w-[160px] flex-1 sm:flex-initial">
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                حالة الإنذار
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
              >
                <option value="ACTIVE">التنبيهات النشطة فقط</option>
                <option value="OPEN">الجديدة (غير المعالجة)</option>
                <option value="IN_PROGRESS">قيد المتابعة</option>
                <option value="RESOLVED">المحلولة / المعالجة</option>
                <option value="ALL">جميع الحالات</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 justify-end">
            {/* تبديل وضع العرض */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="عرض الجدول المنسق"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>جدول</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="عرض البطاقات التفصيلية"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>بطاقات</span>
              </button>
            </div>

            <button
              type="button"
              onClick={loadAlerts}
              className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
              title="تحديث القائمة"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. محتوى التنبيهات */}
      {isLoading ? (
        <div className="py-20 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-bayan-olive mx-auto" />
          <p className="text-xs font-bold text-slate-500">جاري فحص واسترجاع تنبيهات التعثر الأكاديمي...</p>
        </div>
      ) : alerts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-2xs text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-base font-black text-slate-900">
            لا توجد أي تنبيهات تعثر أكاديمي مطابقة
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            مؤشرات الطلاب مستقرة، والتسميع والحضور يسيران بصورة منتظمة دون تجاوز حدود الخطورة.
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <PerformanceAlertsTable
          alerts={alerts}
          canManage={canManage}
          onAlertUpdated={() => loadAlerts()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {alerts.map((alert) => (
            <AlertCard
              key={alert._id || alert.id}
              alert={alert}
              canManage={canManage}
              onAlertUpdated={() => loadAlerts()}
            />
          ))}
        </div>
      )}
    </div>
  );
};
