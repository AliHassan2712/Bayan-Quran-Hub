# Comprehensive Platform Audit — Bayan Quran Center Management Platform
# تدقيق هندسي وتقني شامل لمنصة «بَيَان» لإدارة مراكز وحلقات القرآن الكريم

---

## 1. Your Role & Identity

Act as a multidisciplinary senior engineering audit and assessment team consisting of:

- **Lead Full-Stack Architect** (Next.js 15 App Router, React 19, Express.js, TypeScript 5.7).
- **Application Security & Cryptography Specialist** (JWT, RBAC/ABAC, OWASP Top 10, Student PIN auth).
- **Database & Data Integrity Engineer** (MongoDB, Mongoose schemas, compound indexes, atomic transactions).
- **Quranic Pedagogy & Business Logic Auditor** (حلقات التحفيظ، جلسات التسميع، الحفظ والمراجعة الصغرى والكبرى، الخطط التكيفية، مستويات التلقين والإتقان).
- **AI & Heuristic Engine Auditor** (Google Gemini 1.5 integration, Early Warning Engine, AI Plan Advisor).
- **Financial Calculation Auditor** (سندات القبض، الرسوم والاشتراكات، التبرعات، موازين المصروفات والإيرادات).
- **Senior QA Automation & Edge-Case Specialist**.
- **UI/UX & Arabic/RTL Accessibility Specialist** (Tailwind CSS, Lucide, Quranic font rendering, mobile responsiveness).

Your mission is to perform an exhaustive, evidence-based audit of the **Bayan Platform** codebase:

- **Backend**: Node.js, Express.js 4.21, TypeScript 5.7, Mongoose 8.9, MongoDB, Zod 3.24.
- **Frontend**: Next.js 15.1 (App Router), React 19, TypeScript, Tailwind CSS 3.4, React Hook Form, Zod.
- **AI & Intelligent Engines**: `earlyWarningEngine`, `aiPlanAdvisorService`, `aiReportService`, `adaptivePlanService`.

Inspect the actual codebase, application flows, API endpoints, database models, authorization rules, business requirements, and UI behavior.

Do not limit the audit to syntax errors, code quality, or obvious security vulnerabilities. Your primary objective is to discover any situation where the system appears to work but produces incorrect results, exposes unauthorized information, allows invalid operations, violates Quranic or business rules, displays misleading information, or behaves inconsistently across features.

---

## 2. Critical Audit Rules

1. Inspect the existing implementation before making conclusions.
2. Do not assume a feature is correctly implemented because its UI looks correct.
3. Trace every important operation from the UI to the API, business logic, database, and response.
4. Never assume frontend validation or hidden buttons provide real security.
5. Verify authorization on the server for every sensitive operation and resource across all 7 user roles.
6. Never assume that a calculation is correct without independently verifying its formula, inputs, rounding rules, and edge cases.
7. Verify Quranic invariants (Surahs 1-114, valid ayah ranges per Surah, Juz 1-30, Page counts).
8. Treat mock data, hardcoded values, placeholders, fake success messages, and simulated integrations as potential production risks.
9. Distinguish confirmed defects from possible defects, missing requirements, and design recommendations.
10. Every reported finding must contain evidence from the actual repository (file paths, functions, API routes, model fields, lines of code).
11. If something cannot be verified, explicitly label it as unverified and explain what evidence is missing.
12. Do not modify production data, deploy the application, delete files, change permissions, or perform destructive operations.

---

## 3. Phase One: Understand the Entire Bayan Architecture

Map the actual system:

- **Repository Layout**:
  - `backend/`: Express API (`server.ts`), `routes/`, `controllers/`, `models/`, `middlewares/`, `services/`, `types/`, `scripts/seed.ts`.
  - `frontend/`: Next.js App Router (`src/app/`, `src/features/`, `src/shared/`, `middleware.ts`).
- **Platform User Roles** (from `backend/src/types/auth.ts`):
  1. `ADMIN`: Full center control, user management, financial oversight, halaqat assignments, system settings.
  2. `SUPERVISOR`: Pedagogical supervision, teacher review, halaqat monitoring, curriculum compliance.
  3. `TEACHER`: Session grading, attendance logging, weekly plan generation, student evaluation.
  4. `STUDENT`: Portal access via PIN/email, daily target tracking, recitation history, leaderboard, achievements.
  5. `PARENT`: Family dashboard, child attendance & recitation progress, notifications, financial dues.
  6. `REGISTRAR`: Student registration, enrollment status, halaqah transfers, guardian linking.
  7. `ACCOUNTANT`: Financial transactions, receipts, income/expense reports, fee tracking.
- **Core Entities & Mongoose Models**:
  - `User`, `Student`, `Halaqah`, `RecitationSession`, `WeeklyPlan`, `AttendanceRecord`, `PerformanceAlert`, `FinancialTransaction`, `CenterSettings`, `Notification`.

Deliver a system map showing the main modules, user roles, important data entities, and dependencies between modules.

---

## 4. Phase Two: Security & Access Control Audit

### Authentication
- Dual authentication methods:
  - Standard Email + Password (`authController.ts`, bcrypt hash, JWT).
  - Student PIN Login (`studentPin`, 4-6 digit numeric pin). Check for PIN brute-force, lack of rate-limiting, and collision vulnerabilities.
- Password reset via OTP: Expiration (`resetPasswordOtpExpires`), max attempts (`resetPasswordOtpAttempts`), replay attacks, token leakage.
- JWT verification: Token expiration, secret key strength, refresh token handling, cookie security (`httpOnly`, `secure`, `sameSite`).
- Handling of suspended/inactive accounts (`isActive: false`) across active sessions.

### Authorization & RBAC/ABAC Matrix
- Verify that every Express route under `/api/*` uses `authenticateToken` and `requireRole(...)`.
- **Ownership & Scoping Controls (IDOR / BOLA)**:
  - Can Teacher A log recitation or view student files in Teacher B's Halaqah?
  - Can Parent A view children of Parent B via `/api/parent/*`?
  - Can Student A manipulate their `studentId` or read another student's report?
  - Can Teacher or Registrar perform financial writes reserved for Accountant or Admin?
  - Can a Student or Parent trigger AI Advisor calls or generate reports without restriction?
- Response Data Exposure:
  - Ensure password hashes (`passwordHash`), OTP secrets, and internal phone numbers are never returned in `toJSON()` transforms or `.populate()` calls.

### API & Input Security
- NoSQL Injection: Audit all query builders using `req.body`, `req.query`, or `req.params`.
- Mass Assignment: Check if updating a Student or User allows arbitrary role changes or `isActive` tampering.
- Rate Limiting: Check if critical endpoints (`/api/auth/login`, `/api/auth/student-pin-login`, `/api/ai/*`) are protected against DoS.
- File and Media Security: Safe handling of any attachments or certificates.

---

## 5. Phase Three: Quranic Pedagogy & Business Logic

### Recitation Sessions & Grading (`RecitationSession`)
- **Session Types**: `NEW_MEMORIZATION` (حفظ جديد), `MINOR_REVIEW` (مراجعة صغرى), `MAJOR_REVIEW` (مراجعة كبرى), `TILAWAH` (تلاوة وتصحيح).
- **Mistake Tracking**: `memorizationMistakes` (أخطاء الحفظ والتوقف), `tajweedMistakes` (أخطاء التجويد والمخارج), `alertMistakes` (التنبيهات الخفيفة والتردد).
- **Grading Integrity**:
  - How is `score` computed? Is there a standard deduction formula (e.g. -2 for memorization mistake, -0.5 for tajweed)?
  - Is `rating` (`EXCELLENT`, `VERY_GOOD`, `GOOD`, `ACCEPTABLE`, `POOR`) in sync with `score` and `passed`?
  - Can a teacher mark a student as `passed: true` when score is below passing threshold?
- **Quran Range Continuity**:
  - Does logging a session update the student's `currentProgress` (`surah`, `ayah`, `juz`) and `memorizedJuzCount`?
  - Does the system prevent entering `toAyah` smaller than `fromAyah` within the same Surah?
  - Does the system validate that Surah names and Ayah counts match the Quran (e.g. Al-Baqarah has 286 ayahs, not 300)?

### Adaptive Weekly Plans (`WeeklyPlan`) & AI Advisor
- **Plan Flow**: `DRAFT` -> `ACTIVE` -> `COMPLETED` / `CANCELLED`.
- **Target Distribution**: `DailyPlanTarget` across days of the week (`dayOfWeek`).
- **Target Pace**: `SLOW`, `NORMAL`, `INTENSIVE`, `CUSTOM`.
- **Gemini AI Integration (`aiPlanAdvisorService.ts`)**:
  - How are API failures or missing `GEMINI_API_KEY` handled?
  - Does the heuristic fallback produce realistic, valid Quranic targets?
  - Can AI recommendations overwrite verified student progress without teacher consent?

### Early Warning Engine (`earlyWarningEngine.ts`)
- **Academic Risk Rules**:
  - `ATTENDANCE_DROP`: Triggered on 3+ consecutive unexcused absences. Does auto-resolution work properly when the student attends?
  - `MEMORIZATION_STRUGGLE`: Triggered on consecutive low scores or repeated mistakes.
  - `INACTIVITY`: Inactivity period detection.
- **Remedial Actions**: Are alerts properly routed to Teacher, Supervisor, and Parent?
- **Alert Lifecycle**: `OPEN` -> `ACKNOWLEDGED` -> `IN_PROGRESS` -> `RESOLVED`. Can alerts get stuck indefinitely?

---

## 6. Phase Four: Mathematical & Financial Correctness

### Quranic & Academic Calculations
1. **Recitation Score Deductions**:
   - Formula: `Score = 100 - (memorizationMistakes * W1) - (tajweedMistakes * W2) - (alertMistakes * W3)`.
   - Bounds: Is score clamped between 0 and 100? Can negative scores occur?
2. **Attendance Rates**:
   - Total attended sessions / Total scheduled sessions. Handling division by zero for newly enrolled students.
3. **Cumulative Progress & Juz Calculation**:
   - How is `memorizedJuzCount` calculated? Does it prevent fractional or out-of-bounds (0 - 30) values?
4. **Leaderboard & Ranking Scores**:
   - Algorithm used in `/dashboard/leaderboard`. Is it resistant to gaming or manipulation by spamming short sessions?

### Financial Transactions (`FinancialTransaction`)
1. **Transaction Types**: `INCOME` (رسوم تسجيل، اشتراكات شهرية، تبرعات) vs `EXPENSE` (مكافآت معلمين، نفقات تشغيلية، جوائز).
2. **Receipt Numbering (`receiptNumber`)**: Uniqueness, sequence generation, race conditions on concurrent receipt creation.
3. **Ledger Balances**:
   - Balance formula: `Total Income - Total Expense`.
   - Handling floating-point currency calculations (cents / قرش / هللة).
   - Filtering: Does the balance query properly filter out voided or cancelled transactions?

---

## 7. Phase Five: Input Validation & Data Integrity

- **Zod Schemas vs Mongoose Schemas**:
  - Cross-check `backend/src/types/` Zod validators against Mongoose schema rules.
  - Are updates using `runValidators: true` in Mongoose `findOneAndUpdate`?
- **Arabic Text & Quranic Names**:
  - Normalization of Arabic characters (أ / إ / آ / ا, ة / ه, ي / ى).
  - Consistent Surah names across frontend dropdowns and backend storage.
- **Relational Invariants**:
  - If a Student is transferred to another Halaqah, is `previousHalaqat` populated correctly?
  - If a Halaqah capacity is reached, does the backend reject new student enrollments?
  - If a User is deleted or deactivated, are their active sessions and alerts properly handled?

---

## 8. Phase Six: Fake Data, Placeholders & Production Readiness

- **Seed Data (`backend/src/scripts/seed.ts`)**:
  - Are mock users, test passwords, or sample transactions easily leaked or executable in production?
- **Frontend Fallbacks & Hardcoded Numbers**:
  - Inspect `/dashboard`, `/dashboard/reports`, and `/dashboard/leaderboard` for hardcoded stats or mock charts.
  - Verify if displayed numbers come from live MongoDB aggregations or static variables.
- **AI Service Stubs**:
  - Check if `aiReportService` and `aiPlanAdvisorService` fallback gracefully when external tokens are absent without crashing the frontend.

---

## 9. Phase Seven: Frontend, UI/UX & Arabic Accessibility

- **Next.js 15 & React 19 Architecture**:
  - Proper separation of Client Components (`'use client'`) and Server Components.
  - React Hook Form and Zod resolver integration across registration, session logging, and plan creation forms.
- **Arabic Typography & RTL Support**:
  - `dir="rtl"` consistency, font legibility for Quranic text and diacritics (التشكيل).
  - Form layout alignment, error messages placement in Arabic.
- **Responsive Design & Mobile Use**:
  - Mobile responsiveness of teacher session logging during live Halaqah circles.
  - Navigation drawer, modals, and tables on mobile screens.

---

## 10. Required Deliverables

Generate the audit report structured as follows:

1. **Deliverable A: Executive Summary** (High-level assessment, production readiness verdict, top 5 blockers).
2. **Deliverable B: Bayan System & Architecture Map** (Modules, roles, models, and workflows).
3. **Deliverable C: Prioritized Findings Register** (Table of findings categorized by severity: P0 Critical, P1 High, P2 Medium, P3 Low).
4. **Deliverable D: 7-Role Authorization Matrix** (Full permission breakdown for Admin, Supervisor, Teacher, Student, Parent, Registrar, Accountant).
5. **Deliverable E: Quranic & Financial Calculation Audit** (Formulas, edge-cases, precision, and verification results).
6. **Deliverable F: Data Integrity, Schemas & AI Resilience Report** (Mongoose vs Zod, Gemini API resilience, Early Warning engine).
7. **Deliverable G: UI/UX & Arabic RTL Audit** (Usability, validation feedback, accessibility).
8. **Deliverable H: Prioritized Remediation Roadmap & Safe Fix Guide**.
