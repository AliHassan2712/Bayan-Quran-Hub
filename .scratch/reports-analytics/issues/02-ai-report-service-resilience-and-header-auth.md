# Ticket 02: AI Report Service Resilience, Timeout, and Header Authentication

## Description
Harden `aiReportService.ts` against network hanging, API key query leakage, and deprecated models (H3, M4).

## Acceptance Criteria
1. Move `apiKey` from URL query string (`?key=${apiKey}`) to HTTP header `x-goog-api-key`.
2. Add an explicit 8-second `AbortController` timeout on the `fetch` request.
3. Update model to `gemini-2.5-flash` (with clean fallback to internal heuristic report engine).
4. Add clear logging on failure instead of silently swallowing errors.
5. In `reportController.ts`: implement an in-memory cache for generated reports by `studentId` and `month` (TTL 10 minutes) so identical requests do not hammer Gemini.
