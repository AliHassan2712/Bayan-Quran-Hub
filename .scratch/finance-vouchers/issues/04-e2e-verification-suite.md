# Ticket 04: E2E Verification Suite for Module 6

## Description
Write and execute an end-to-end test suite (`backend/src/scripts/verifyModule6.ts`) verifying all financial operations, validations, role controls, and concurrency edge cases.

## Acceptance Criteria
1. Test receipt numbering sequence generation and year differentiation (e.g. 2025 vs 2026).
2. Test concurrency / duplicate key collision retry resilience.
3. Test validation errors: negative amounts, invalid enums, non-existent halaqah/student IDs, future dates.
4. Test role authorization: Teacher, Student, Parent blocked with 403; Accountant/Admin allowed.
5. Test `getHalaqatBudgets` and `getFinanceOverview` aggregations for mathematical accuracy.
6. Test `getTransactions` pagination and escaped search queries.
7. 100% assertions pass without failure.
