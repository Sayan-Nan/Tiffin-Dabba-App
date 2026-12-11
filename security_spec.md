# TiffinLedger Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document lives under `/users/{userId}/...` and requires `request.auth != null`, `request.auth.token.email_verified == true`, `request.auth.uid == userId`, and `incoming().ownerId == request.auth.uid`.
2. **Exact Schema Enforcement**: Every write is guarded by `isValidTiffinConfig`, `isValidMealEntry`, or `isValidMonthlyBill` enforcing exact `keys().hasAll(...)` and `keys().hasOnly(...)`, primitive types, numeric bounds, regex patterns, and string `.size()` limits synchronized verbatim with `firebase-blueprint.json`.
3. **Immutable Ownership & Identifiers**: On updates, `ownerId` and path-matched IDs (`dateKey`, `monthKey`) cannot be changed, and `updatedAt` must equal `request.time`.
4. **Terminal Settlement Protection**: Once a `MonthlyBill` reaches `status == 'settled'`, arbitrary overwrites are blocked except an explicit reopen action changing `status` back to `'open'` with `updatedAt == request.time`.
5. **Path Hardening**: All document IDs (`userId`, `configId`, `dateKey`, `monthKey`) are validated with `isValidId` or strict date/month regexes on `get`, `create`, `update`, and `delete`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading or creating `/users/u1/mealEntries/2026-12-01` with `request.auth == null`.
2. **Unverified Email Write**: Creating a `MealEntry` when `request.auth.token.email_verified == false`.
3. **Cross-User Access (IDOR)**: User `u2` attempting to `get` or `list` `/users/u1/mealEntries`.
4. **Owner Spoofing**: User `u1` creating `/users/u1/mealEntries/2026-12-01` with `ownerId: "u2"`.
5. **Shadow / Ghost Field Injection**: Creating a `MealEntry` with extra field `isAdmin: true`.
6. **Oversized String Poisoning**: Creating a `MealEntry` with `note` of length 250 (> 200 max).
7. **Negative / Out-of-Bounds Meal Count**: Setting `vegCount: -1` or `vegCount: 99`.
8. **Invalid Status Enum**: Setting `status: "free_meal"`.
9. **Path vs Payload Key Mismatch**: Creating `/users/u1/mealEntries/2026-12-05` with `dateKey: "2026-12-06"` or `monthKey: "2026-11"`.
10. **Client-Spoofed Timestamp**: Creating or updating with a hardcoded past timestamp instead of `request.time`.
11. **Arbitrary Config Doc ID**: Creating `/users/u1/config/arbitrary_id` instead of `default`.
12. **Mutating Immutable Key on Update**: Updating a `MealEntry` to change `ownerId` or `dateKey`.
