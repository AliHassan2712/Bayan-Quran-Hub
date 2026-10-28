# Phase 6: Mosque Finance, Vouchers & Halaqat Budgets Remediation Spec

## Objective
Remediate Critical (C1), High (H1, H2, H3), and Medium vulnerabilities in Phase 6 across `FinancialTransaction.ts`, `financeController.ts`, `financeRoutes.ts`, and frontend integration.

## Vulnerabilities & Root Causes
1. **C1 & H1: Receipt Number Collision & Year-Mismatch Lockout**:
   - `generateReceiptNumber` computed `countDocuments` filtered by the current calendar year. If any transaction had a `transactionDate` outside the current year, the count didn't advance, producing duplicate numbers like `DON-2026-0001` repeatedly, triggering `E11000` duplicate key errors and permanent 500 failures.
   - Concurrent requests produced identical receipt numbers due to non-atomic `countDocuments + 1`.
2. **H2: Missing Zod Validation & Entity Integrity**:
   - `recordDonation` and `recordExpense` lacked Zod schemas. Floating point inaccuracies, `Infinity`, invalid enums, non-existent `targetHalaqah`/`targetStudent` ObjectIds, and future dates crashed Mongoose with 500 errors instead of clean 400 Bad Requests.
3. **H3 & M1: N+1 Query Multiplier & Lack of Real Pagination**:
   - `getHalaqatBudgets` executed `2N + 1` queries in memory inside `Promise.all(halaqat.map(...))` fetching full documents.
   - `getTransactions` used hardcoded `limit(200)` with no pagination metadata, and search queries lacked regex escaping.

## Target Architecture
- **Atomic / Resilient Receipt Numbering**: Extract the highest existing sequence number using descending sort with regex prefix matching the transaction's year. Wrap creation in a 3-retry loop on E11000.
- **Strict Zod Boundary Validation**: Enforce 2-decimal money rounding, positive bounds, enum checks, date range validation, and explicit DB verification of referenced halaqah/student.
- **Performant Aggregations**: Replace N+1 queries in `getHalaqatBudgets` with a single MongoDB `$group` aggregation.
- **Standard Pagination & Sanitization**: Provide `page`, `limit`, and `totalItems` metadata in `getTransactions` with escaped regex search.
