'use client';

import React from 'react';
import {
  StudentQuranLevel,
  EnrollmentStatus,
  STUDENT_QURAN_LEVEL_LABELS,
  ENROLLMENT_STATUS_LABELS,
} from '../types/student.types';
import { useStudentsManagement } from '../hooks/useStudentsManagement';
import { StudentCard } from '../components/StudentCard';
import { StudentsTable } from '../components/StudentsTable';
import { EnrollStudentModal } from '../components/EnrollStudentModal';
import { EditStudentModal } from '../components/EditStudentModal';
import { DeleteStudentModal } from '../components/DeleteStudentModal';
import { PrintableJuzCertificateModal } from '../components/PrintableJuzCertificateModal';
import { PrintableStudentIdCardModal } from '../components/PrintableStudentIdCardModal';
import { exportToCsv } from '@/shared/utils/csvExport';
import { useAuthSession } from '@/features/auth';
import {
  UserRole,
  SearchBar,
  FilterTabs,
  Pagination,
} from '@/shared';
import {
  GraduationCap,
  Plus,
  LayoutGrid,
  List,
  CheckCircle2,
  AlertCircle,
  Users,
  Award,
  Download,
  ShieldCheck,
} from 'lucide-react';

export const StudentsView: React.FC = () => {
  const { user } = useAuthSession();
  const isTeacher = user?.role === UserRole.TEACHER;
  const canManage =
    user?.role === UserRole.ADMIN || user?.role === UserRole.REGISTRAR;

  const {
    students,
    pagination,
    metrics,
    isLoading,
    errorMessage,
    searchTerm,
    setSearchTerm,
    selectedStatus,
    setSelectedStatus,
    selectedLevel,
    setSelectedLevel,
    selectedHalaqah,
    setSelectedHalaqah,
    currentPage,
    setPage,
    // وضع العرض
    viewMode,
    setViewMode,
    // النوافذ المنبثقة
    isEnrollModalOpen,
    setIsEnrollModalOpen,
    studentToEdit,
    setStudentToEdit,
    studentToDelete,
    setStudentToDelete,
    // بيانات مساعدة
    availableUsers,
    activeHalaqat,
    parents,
    // معالجات الأحداث
    handleEnrollStudent,
    handleUpdateStudent,
    handleDeleteStudent,
    successMessage,
    setSuccessMessage,
  } = useStudentsManagement(true);

  // حالة المطبوعات
  const [selectedCertificateStudent, setSelectedCertificateStudent] = React.useState<any | null>(null);
  const [selectedIdCardStudent, setSelectedIdCardStudent] = React.useState<any | null>(null);

  // معالج التصدير إلى Excel باللغة العربية
  const handleExportExcel = () => {
    const headers = [
      'اسم الطالب',
      'البريد الإلكتروني',
      'الهاتف',
      'الحلقة',
      'المستوى القرآني',
      'حالة القيد',
      'رمز الدخول PIN',
    ];
    const rows = students.map((s: any) => [
      s.user?.name || s.name || '',
      s.user?.email || '',
      s.user?.phone || s.emergencyPhone || '',
      s.currentHalaqah?.name || s.halaqahName || 'غير مسكن',
      STUDENT_QURAN_LEVEL_LABELS[s.currentLevel as StudentQuranLevel] || s.currentLevel || '',
      ENROLLMENT_STATUS_LABELS[s.enrollmentStatus as EnrollmentStatus] || s.enrollmentStatus || '',
      s.user?.studentPin || s.studentPin || '1234',
    ]);
    exportToCsv(
      `سجل_طلاب_مركز_بيان_${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows
    );
  };

  // تبويبات التصفية حسب الحالة
  const statusTabs = [
    { label: 'الكل', value: 'ALL', count: metrics?.totalStudents },
    {
      label: ENROLLMENT_STATUS_LABELS[EnrollmentStatus.ACTIVE],
      value: EnrollmentStatus.ACTIVE,
      count: metrics?.activeStudents,
    },
    {
      label: ENROLLMENT_STATUS_LABELS[EnrollmentStatus.SUSPENDED],
      value: EnrollmentStatus.SUSPENDED,
      count: metrics?.suspendedStudents,
    },
    {
      label: ENROLLMENT_STATUS_LABELS[EnrollmentStatus.GRADUATED],
      value: EnrollmentStatus.GRADUATED,
      count: metrics?.graduatedStudents,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. قسم الترويسة */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/70 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-bayan-olive/8 text-bayan-olive flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span>{isTeacher ? 'طلاب حلقتي القرآنية' : 'إدارة شؤون الطلاب والملف الأكاديمي'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 mr-11">
            {isTeacher
              ? `متابعة طلاب ${user?.halaqahName || 'حلقتك القرآنية'}، مستويات حفظهم، وتقدمهم في السور والأجزاء`
              : 'متابعة الطلاب المسجلين، توثيق مستويات الحفظ، إلحاقهم بالحلقات ومتابعة أولياء الأمور.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* زر التصدير إلى Excel */}
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold active:scale-[0.98] transition-all cursor-pointer shadow-2xs"
            title="تصدير كشف الطلاب إلى ملف Excel / CSV"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>تصدير Excel</span>
          </button>

          {/* زر إصدار شهادة الجزء */}
          <button
            type="button"
            onClick={() =>
              setSelectedCertificateStudent(
                students[0] || {
                  name: 'عمر خالد محمود',
                  currentHalaqah: { name: 'حلقة النور الجامعة' },
                }
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-amber-200/80 bg-amber-50/40 hover:bg-amber-100/50 text-amber-950 text-xs font-semibold active:scale-[0.98] transition-all cursor-pointer shadow-2xs"
            title="إصدار وطباعة شهادة إتقان وحفظ جزء قرآني"
          >
            <Award className="w-4 h-4 text-bayan-gold-600" />
            <span>شهادة إتمام جزء</span>
          </button>

          {/* زر طباعة بطاقة هوية الطالب */}
          <button
            type="button"
            onClick={() =>
              setSelectedIdCardStudent(
                students[0] || {
                  name: 'عمر خالد محمود',
                  studentPin: '1234',
                  currentHalaqah: { name: 'حلقة النور الجامعة' },
                }
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold active:scale-[0.98] transition-all cursor-pointer shadow-2xs"
            title="طباعة بطاقة الهوية القرآنية للطالب"
          >
            <ShieldCheck className="w-4 h-4 text-slate-500" />
            <span>بطاقة هوية الطالب</span>
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => setIsEnrollModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-bayan-olive text-white rounded-xl text-xs sm:text-sm font-bold hover:bg-bayan-olive-900 active:scale-[0.98] transition-all shadow-xs shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل طالب جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. تنبيه النجاح */}
      {successMessage && (
        <div className="bg-emerald-50 text-emerald-800 p-4 rounded-xl text-xs font-semibold flex items-center justify-between border border-emerald-200/70">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. تنبيه الخطأ */}
      {errorMessage && (
        <div className="bg-rose-50 text-rose-800 p-4 rounded-xl text-xs font-semibold flex items-center gap-2 border border-rose-200/70">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 4. بطاقات مؤشرات الأداء الرئيسية (صف تنفيذي هادئ) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* إجمالي الطلاب */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 shadow-xs space-y-2 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>إجمالي الطلاب</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
            {metrics?.totalStudents ?? 0}
          </div>
          <p className="text-xs text-slate-400">سجلات أكاديمية موثقة</p>
        </div>

        {/* الطلاب النشطون */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 shadow-xs space-y-2 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>الطلاب المنتظمون</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
            {metrics?.activeStudents ?? 0}
          </div>
          <p className="text-xs text-slate-400">ملحقون بحلقات حالياً</p>
        </div>

        {/* الطلاب الخريجون */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 shadow-xs space-y-2 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>خريجون ومجازون</span>
            <Award className="w-4 h-4 text-bayan-gold-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
            {metrics?.graduatedStudents ?? 0}
          </div>
          <p className="text-xs text-slate-400">أتموا الختمة أو الإجازة</p>
        </div>

        {/* الطلاب الموقوفون */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 shadow-xs space-y-2 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>منقطعون مؤقتاً</span>
            <AlertCircle className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
            {metrics?.suspendedStudents ?? 0}
          </div>
          <p className="text-xs text-slate-400">بانتظار إعادة التفعيل</p>
        </div>
      </div>

      {/* 5. قسم التصفية والبحث */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-xs space-y-4">
        {/* تبويبات الحالة */}
        <FilterTabs
          tabs={statusTabs}
          selected={selectedStatus}
          onChange={(tab) => {
            setSelectedStatus(tab);
            setPage(1);
          }}
        />

        {/* شريط البحث + قوائم التصفية الثانوية + مبدل وضع العرض */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pt-3 border-t border-slate-100">
          <div className="w-full lg:max-w-md">
            <SearchBar
              value={searchTerm}
              onChange={(term) => {
                setSearchTerm(term);
                setPage(1);
              }}
              placeholder="ابحث باسم الطالب، البريد، أو هاتف الطوارئ..."
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* مرشح المستوى */}
            <div className="flex items-center gap-2">
              <select
                value={selectedLevel}
                onChange={(e) => {
                  setSelectedLevel(e.target.value);
                  setPage(1);
                }}
                className="text-xs font-semibold bg-slate-50/80 hover:bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/20 focus:border-bayan-olive transition-all cursor-pointer"
              >
                <option value="ALL">كافة المستويات القرآنية</option>
                {Object.entries(STUDENT_QURAN_LEVEL_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* تصفية الحلقة (للمسؤولين والمشرفين فقط) */}
            {!isTeacher && (
              <div className="flex items-center gap-2">
                <select
                  value={selectedHalaqah}
                  onChange={(e) => {
                    setSelectedHalaqah(e.target.value);
                    setPage(1);
                  }}
                  className="text-xs font-semibold bg-slate-50/80 hover:bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/20 focus:border-bayan-olive transition-all cursor-pointer max-w-[180px] truncate"
                >
                  <option value="ALL">كافة الحلقات</option>
                  {activeHalaqat.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* مبدل وضع العرض */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                  viewMode === 'table'
                    ? 'bg-white text-bayan-olive shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="عرض الجدول"
                aria-label="عرض الجدول"
              >
                <List className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                  viewMode === 'grid'
                    ? 'bg-white text-bayan-olive shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="عرض البطاقات"
                aria-label="عرض البطاقات"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 6. المحتوى الرئيسي (جدول أو شبكة) */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-xs space-y-4 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-4 bg-slate-100 rounded-md w-3/4" />
                  <div className="h-3 bg-slate-100 rounded-md w-1/2" />
                </div>
              </div>
              <div className="h-3 bg-slate-100 rounded-md w-full" />
              <div className="h-2 bg-slate-100 rounded-full w-full" />
            </div>
          ))}
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">لا يوجد طلاب يطابقون خيارات البحث</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            جرّب تغيير كلمات البحث أو إعادة ضبط تصفية المستوى القرآني والحلقة لإظهار النتائج.
          </p>
          {(searchTerm || selectedStatus !== 'ALL' || selectedLevel !== 'ALL' || selectedHalaqah !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedStatus('ALL');
                setSelectedLevel('ALL');
                setSelectedHalaqah('ALL');
                setPage(1);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-bayan-olive bg-bayan-olive/8 hover:bg-bayan-olive/15 transition-all cursor-pointer mt-2"
            >
              <span>إعادة ضبط الفلاتر</span>
            </button>
          )}
        </div>
      ) : viewMode === 'table' ? (
        <StudentsTable
          students={students}
          isLoading={isLoading}
          onEdit={(s) => setStudentToEdit(s)}
          onDelete={(s) => setStudentToDelete(s)}
          onPrintCertificate={(s) => setSelectedCertificateStudent(s)}
          onPrintIdCard={(s) => setSelectedIdCardStudent(s)}
          canManage={canManage}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {students.map((student) => (
            <StudentCard
              key={student.id}
              student={student}
              onEdit={(s) => setStudentToEdit(s)}
              onDelete={(s) => setStudentToDelete(s)}
              canManage={canManage}
            />
          ))}
        </div>
      )}

      {/* 7. ترقيم الصفحات */}
      {pagination && (
        <div className="pt-2">
          <Pagination
            pagination={pagination}
            onPageChange={(page) => setPage(page)}
            itemName="طالب"
          />
        </div>
      )}

      {/* 8. النوافذ المنبثقة */}
      {isEnrollModalOpen && (
        <EnrollStudentModal
          isOpen={isEnrollModalOpen}
          onClose={() => setIsEnrollModalOpen(false)}
          onSuccess={handleEnrollStudent}
          availableUsers={availableUsers}
          activeHalaqat={activeHalaqat}
          parents={parents}
        />
      )}

      {studentToEdit && (
        <EditStudentModal
          isOpen={!!studentToEdit}
          onClose={() => setStudentToEdit(null)}
          student={studentToEdit}
          activeHalaqat={activeHalaqat}
          parents={parents}
          onSuccess={handleUpdateStudent}
        />
      )}

      {studentToDelete && (
        <DeleteStudentModal
          isOpen={!!studentToDelete}
          onClose={() => setStudentToDelete(null)}
          student={studentToDelete}
          onConfirm={handleDeleteStudent}
        />
      )}

      {/* نافذة شهادة إتمام الجزء القرآني القابلة للطباعة */}
      {selectedCertificateStudent && (
        <PrintableJuzCertificateModal
          isOpen={!!selectedCertificateStudent}
          onClose={() => setSelectedCertificateStudent(null)}
          studentName={
            selectedCertificateStudent.user?.name ||
            selectedCertificateStudent.name ||
            'عمر خالد محمود'
          }
          halaqahName={
            selectedCertificateStudent.currentHalaqah?.name ||
            selectedCertificateStudent.halaqahName ||
            'حلقة النور الجامعة'
          }
          teacherName={
            selectedCertificateStudent.currentHalaqah?.teacher?.name ||
            'الشيخ أحمد محمود'
          }
        />
      )}

      {/* نافذة بطاقة الهوية القرآنية للطالب القابلة للطباعة */}
      {selectedIdCardStudent && (
        <PrintableStudentIdCardModal
          isOpen={!!selectedIdCardStudent}
          onClose={() => setSelectedIdCardStudent(null)}
          student={{
            name:
              selectedIdCardStudent.user?.name ||
              selectedIdCardStudent.name ||
              'عمر خالد محمود',
            studentPin:
              selectedIdCardStudent.user?.studentPin ||
              selectedIdCardStudent.studentPin ||
              '1234',
            halaqahName:
              selectedIdCardStudent.currentHalaqah?.name ||
              selectedIdCardStudent.halaqahName ||
              'حلقة النور الجامعة',
            teacherName:
              selectedIdCardStudent.currentHalaqah?.teacher?.name ||
              'الشيخ أحمد محمود',
            level:
              STUDENT_QURAN_LEVEL_LABELS[
                selectedIdCardStudent.currentLevel as StudentQuranLevel
              ] || selectedIdCardStudent.currentLevel,
            phone:
              selectedIdCardStudent.user?.phone ||
              selectedIdCardStudent.emergencyPhone ||
              '0599000004',
          }}
        />
      )}
    </div>
  );
};
