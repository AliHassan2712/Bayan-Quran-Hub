# 04: In-App Install Prompt & iOS Home Screen Guidance

Type: prototype
Status: resolved
Blocked by: 02, 03

## Question
How should the app prompt users to install the PWA across Android (via `beforeinstallprompt`) and iOS (via Safari Share sheet instructions)?

### Experience Focus
- A non-intrusive banner or floating action button ("تثبيت التطبيق على جهازك").
- Context-aware modal showing step-by-step instructions for iPhone and iPad users ("اضغط على زر المشاركة ثم إضافة إلى الصفحة الرئيسية").

## Answer
Built `InstallPromptBanner.tsx` with Apple design principles. It detects standalone mode (suppressing if already installed), handles Android/Chrome `beforeinstallprompt` event with 1-click install, provides a step-by-step walkthrough modal for iOS Safari users, and enforces a 7-day dismissal cooldown in localStorage. Wired directly into `DashboardLayoutClient.tsx`.
