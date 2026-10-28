# Ticket 03: Optimized Aggregations and Pagination

## Description
Eliminate N+1 queries in `getHalaqatBudgets` and `getFinanceOverview`, and add pagination with search sanitization to `getTransactions` (H3, M1).

## Acceptance Criteria
1. Refactor `getHalaqatBudgets` to use single MongoDB `$group` aggregations on `FinancialTransaction` and `Student` instead of N+1 `find` calls inside `Promise.all(halaqat.map(...))`.
2. Optimize `getFinanceOverview` monthly trend calculation to avoid multiple full-collection queries.
3. Add pagination (`page`, `limit`) to `getTransactions` with `totalItems` metadata in the response, while keeping `data` backwards-compatible as an array of items for the frontend.
4. Sanitize `search` string with regex escaping to prevent ReDoS and regex injection.
