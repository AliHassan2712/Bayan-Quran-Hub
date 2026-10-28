# Ticket 01: Atomic Receipt Number Generation and Retry Mechanism

## Description
Eliminate the critical receipt number collision and calendar year mismatch lockout (C1, H1). Currently, `FinancialTransaction.generateReceiptNumber` counts documents in the current calendar year, causing collisions and permanent E11000 errors if transactions have different dates or when concurrent requests happen.

## Acceptance Criteria
1. `generateReceiptNumber(type: TransactionType, targetDate?: Date)` determines the target year from `targetDate` (fallback to current year).
2. Uses regex query matching `^${prefix}-${year}-\\d+$` and sorts by `{ receiptNumber: -1 }` to find the highest sequence number, extracting and incrementing it.
3. In `recordDonation` and `recordExpense`, wrap creation in a 3-attempt retry loop on MongoServerError code 11000.
4. Pass target date into `generateReceiptNumber` so backdated or specific-date transactions receive correct year-prefixed receipt numbers.
