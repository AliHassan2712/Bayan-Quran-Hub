# Ticket 04: Settings Mass-Assignment and AI Test Fix

## Description
Remediate M4 (Settings route open to Student/Parent), M5 (Mass-assignment on `updateSettings`), and Settings AI test issues (wrong model, key in query param, missing timeout).

## Acceptance Criteria
1. In `settingsRoutes.ts`:
   - Add `authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER, UserRole.ACCOUNTANT)` on `GET /`.
2. In `settingsController.ts`:
   - In `getSettings`: remove automatic write from GET request (`CenterSettings.create({})`). Return existing or in-memory default object.
   - In `updateSettings`: validate `req.body` with Zod schema for allowed keys (`centerName`, `slogan`, `phone`, `email`, `address`, `academicPolicy`, `studentPinSettings`, `aiSettings`).
   - In `testAiConnection`:
     - Use `envConfig.geminiModel` and `envConfig.geminiApiKey`.
     - Pass key via `x-goog-api-key` header instead of URL parameter.
     - Add 6-second `AbortController` timeout.
     - Update response message to show actual active model name.
