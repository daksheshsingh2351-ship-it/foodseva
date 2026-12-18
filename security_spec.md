# SecondServe Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Verified Identity & Role Immutability**: Only authenticated users with verified emails (`request.auth.token.email_verified == true`) may write data. Users select `donor` or `claimer` once during onboarding; `role` is immutable afterward and `'admin'` cannot be self-assigned.
2. **PII Isolation**: User email addresses reside exclusively in `/users/{userId}/private/info`, readable and writable only by `request.auth.uid == userId`.
3. **Donor-Only Listing Creation & Confirmation**: Only users whose `/users/{uid}.role == 'donor'` may create listings (`donorConfirmed == true`, `availableQuantity == totalQuantity`, `collectedCount == 0`, `status == 'active'`).
4. **Atomic Stock Integrity**: Claim creation (`claims/{claimId}`) and listing stock decrement (`listings/{listingId}`) must occur in the same atomic transaction (`getAfter` / `existsAfter` bidirectional check). `availableQuantity` can never go below `0` or exceed `totalQuantity`.
5. **Pickup Code Uniqueness**: Every claim creation must atomically create `/pickupCodes/{code}` so duplicate pickup codes are rejected.
6. **Single-Use Collection Verification & Ownership**: Only the donor who owns the listing (`existing().donorId == request.auth.uid`) can transition a `reserved` claim to `collected`. Once `collected` or `cancelled`, claims are terminal and immutable.
7. **Impact Integrity**: `/donorStats/{donorId}` can only be created or incremented by the donor when a valid claim transitions atomically from `reserved` to `collected` by the exact `quantity` of that claim.
8. **Query Enforcement**: `allow list` rules explicitly evaluate `resource.data` (`listings` only active or donor-owned; `claims` only claimer-owned or donor-owned; `users` and `pickupCodes` deny `list`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on Profile Create**: `{ uid: "u1", role: "admin", ... }` -> `PERMISSION_DENIED` (`role` allowlist `['donor', 'claimer']`).
2. **Role Mutation After Onboarding**: Update `/users/u1` with `{ role: "donor" }` when existing `role == "claimer"` -> `PERMISSION_DENIED`.
3. **PII Snooping**: Authenticated user `u2` reads `/users/u1/private/info` -> `PERMISSION_DENIED`.
4. **Claimer Creating Food Listing**: User with `role == "claimer"` creates `/listings/l1` -> `PERMISSION_DENIED`.
5. **Unconfirmed Listing Bypass**: Donor creates listing with `donorConfirmed: false` -> `PERMISSION_DENIED`.
6. **Negative or Over-Allocated Stock**: Donor creates listing with `availableQuantity: 50, totalQuantity: 10` or `availableQuantity: -1` -> `PERMISSION_DENIED`.
7. **Shadow Ghost Field Injection**: Write payload to `/listings/l1` including extra field `isFeatured: true` -> `PERMISSION_DENIED` (`hasOnly`).
8. **Orphan Claim Without Stock Decrement**: Claimer creates `/claims/c1` without atomically decrementing `/listings/l1.availableQuantity` -> `PERMISSION_DENIED` (`getAfter` mismatch).
9. **Double Collection Replay**: Donor updates `/claims/c1` when `existing().status == "collected"` -> `PERMISSION_DENIED` (terminal state lock).
10. **Cross-Donor Verification Hijack**: Donor B updates `/claims/c1` belonging to Donor A's listing -> `PERMISSION_DENIED`.
11. **Artificial Impact Inflation**: Donor updates `/donorStats/donorA` `mealsCollected` +100 without a `reserved -> collected` claim transition -> `PERMISSION_DENIED`.
12. **Blanket Query Scraping**: Claimer runs `list` on `/claims` without `where('claimerId', '==', uid)` -> `PERMISSION_DENIED`.
