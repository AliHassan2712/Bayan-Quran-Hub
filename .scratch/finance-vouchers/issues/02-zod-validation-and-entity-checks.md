# Ticket 02: Zod Validation and Entity Integrity Checks

## Description
Protect financial endpoints against malformed data, negative or fractional amounts, invalid enums, non-existent entity IDs, and unrealistic dates (H2).

## Acceptance Criteria
1. Define strict Zod validation schemas for `recordDonation` and `recordExpense`:
   - `amount`: positive finite number, max 10,000,000, rounded to 2 decimal places.
   - `incomeCategory` and `expenseCategory`: valid enum values.
   - `paymentMethod`: valid enum value.
   - `beneficiaryName`: non-empty string for expenses.
   - `notes`: max 500 characters.
2. Validate referenced entities:
   - If `targetHalaqah` provided, verify it exists in DB. If not found, return 400.
   - If `targetStudent` provided, verify it exists in DB. If not found, return 400.
3. Validate transaction dates:
   - Valid parseable date.
   - Not > 24 hours in the future.
   - Not before 2020.
4. Clean 400 error responses returned on validation errors with detailed message.
