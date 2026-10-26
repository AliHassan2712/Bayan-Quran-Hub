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
  BookOpen,
  Filter,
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
    // View mode
    viewMode,
    setViewMode,
    // Modals
    isEnrollModalOpen,
    setIsEnrollModalOpen,
    studentToEdit,
    setStudentToEdit,
    studentToDelete,
    setStudentToDelete,
    // Aux data
    availableUsers,
    activeHalaqat,
    parents,
    // Handlers
    handleEnrollStudent,
    handleUpdateStudent,
    handleDeleteStudent,
    successMessage,
    setSuccessMessage,
  } = useStudentsManagement(true);

  // Printables State
  const [selectedCertificateStudent, setSelectedCertificateStudent] = React.useState<any | null>(null);
  const [selectedIdCardStudent, setSelectedIdCardStudent] = React.useState<any | null>(null);

  // Arabic Excel Export Handler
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

  // Status Filter Tabs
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
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <GraduationCap className="w-7 h-7 text-bayan-olive" />
            <span>{isTeacher ? 'طلاب حلقتي القرآنية' : 'إدارة شؤون الطلاب والملف الأكاديمي'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {isTeacher
              ? `متابعة طلاب ${user?.halaqahName || 'حلقتك القرآنية'}، مستويات حفظهم، وتقدمهم في السور والأجزاء`
              : 'متابعة الطلاب المسجلين، توثيق مستويات الحفظ، إلحاقهم بالحلقات ومتابعة أولياء الأمور.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Export Excel Button */}
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
            title="تصدير كشف الطلاب إلى ملف Excel / CSV"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>تصدير Excel</span>
          </button>

          {/* Issue Juz Certificate Button */}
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-bayan-gold-400/60 bg-amber-50/50 hover:bg-amber-100/60 text-bayan-olive-950 text-xs font-extrabold transition-all shadow-2xs cursor-pointer"
            title="إصدار وطباعة شهادة إتقان وحفظ جزء قرآني"
          >
            <Award className="w-4 h-4 text-bayan-gold-600" />
            <span>شهادة إتمام جزء</span>
          </button>

          {/* Print Student ID Card Button */}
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
            title="طباعة بطاقة الهوية القرآنية للطالب"
          >
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            <span>بطاقة هوية الطالب</span>
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => setIsEnrollModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-bayan-olive text-white rounded-xl text-xs sm:text-sm font-bold hover:bg-bayan-olive-900 transition-all shadow-xs shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل طالب جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Success Alert */}
      {successMessage && (
        <div className="bg-emerald-50 text-emerald-800 p-4 rounded-2xl text-xs font-bold flex items-center justify-between border border-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. Error Alert */}
      {errorMessage && (
        <div className="bg-red-50 text-red-800 p-4 rounded-2xl text-xs font-bold flex items-center gap-2 border border-red-200">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 4. KPI Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>إجمالي الطلاب</span>
            <Users className="w-4 h-4 text-bayan-olive" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {metrics?.totalStudents ?? 0}
          </div>
          <p className="text-[11px] text-slate-400">سجلات أكاديمية موثقة</p>
        </div>

        {/* Active Students */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-emerald-600 text-xs font-bold">
            <span>الطلاب المنتظمون</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {metrics?.activeStudents ?? 0}
          </div>
          <p className="text-[11px] text-slate-400">ملحقون بحلقات حالياً</p>
        </div>

        {/* Graduated Students */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-purple-600 text-xs font-bold">
            <span>خريجون ومجازون</span>
            <Award className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {metrics?.graduatedStudents ?? 0}
          </div>
          <p className="text-[11px] text-slate-400">أتموا الختمة أو الإجازة</p>
        </div>

        {/* Suspended Students */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-amber-600 text-xs font-bold">
            <span>منقطعون مؤقتاً</span>
            <AlertCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {metrics?.suspendedStudents ?? 0}
          </div>
          <p className="text-[11px] text-slate-400">بانتظار إعادة التفعيل</p>
        </div>
      </div>

      {/* 5. Filters & Search Section */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
        {/* Status Tabs */}
        <FilterTabs
          tabs={statusTabs}
          selected={selectedStatus}
          onChange={(tab) => {
            setSelectedStatus(tab);
            setPage(1);
          }}
        />

        {/* Search Bar + Secondary Dropdown Filters + View Mode Switcher */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pt-2 border-t border-slate-100">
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
            {/* Level Filter */}
            <div className="flex items-center gap-2">
              <select
                value={selectedLevel}
                onChange={(e) => {
                  setSelectedLevel(e.target.value);
                  setPage(1);
                }}
                className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30"
              >
                <option value="ALL">كافة المستويات القرآنية</option>
                {Object.entries(STUDENT_QURAN_LEVEL_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* Halaqah Filter (Admins/Supervisors only) */}
            {!isTeacher && (
              <div className="flex items-center gap-2">
                <select
                  value={selectedHalaqah}
                  onChange={(e) => {
                    setSelectedHalaqah(e.target.value);
                    setPage(1);
                  }}
                  className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 max-w-[180px] truncate"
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

            {/* View Mode Switcher */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-bayan-olive shadow-2xs'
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
                className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-bayan-olive shadow-2xs'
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

      {/* 6. Main Content (Table or Grid) */}
      {viewMode === 'table' ? (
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

      {/* 7. Pagination */}
      {pagination && (
        <div className="pt-2">
          <Pagination
            pagination={pagination}
            onPageChange={(page) => setPage(page)}
            itemName="طالب"
          />
        </div>
      )}

      {/* 8. Modals */}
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

      {/* Printable Quran Juz Completion Certificate Modal */}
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

      {/* Printable Student Quran ID Badge Modal */}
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
