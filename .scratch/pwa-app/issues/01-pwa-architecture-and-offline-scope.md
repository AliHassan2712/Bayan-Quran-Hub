# 01: PWA Architecture, Offline Scope & Role Prioritization

Type: grilling
Status: resolved
Blocked by: None

## Question
What is the target depth of offline support for the PWA, and which user roles are the primary beneficiaries of offline functionality?

### Investigation & Trade-offs
1. **Offline Shell Only (Fastest, Lightest)**:
   - When connection drops, show an elegant branded offline screen ("أنت الآن غير متصل بالإنترنت").
   - Users cannot submit forms, but app shell and navigation do not crash.
2. **Offline-Read for Quran & Student Portal**:
   - Cache Quran surahs and recent student weekly plan so students can read and rehearse even without an active internet connection.
   - Read-only; new recitations require connection.
3. **Offline-Queue for Teachers (Advanced Background Sync)**:
   - Allow teachers in mosques with weak Wi-Fi to mark attendance and grade recitations locally in IndexedDB.
   - Automatically sync to MongoDB once back online.

## Answer
Adopted Option 2. The PWA will implement intelligent caching for the app shell, static assets, and Quran reading views in the Student Portal. Web Push notifications are deferred to a subsequent phase. Tooling will use Next.js 15 native `app/manifest.ts` and a custom Service Worker in `public/sw.js`. Primary beneficiaries are students, teachers, and parents on mobile and tablet devices.
