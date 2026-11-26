# Security Specification — DocuCompras Firestore Rules (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership & Email Verification**: No user can read, list, create, update, or delete any document outside `/users/{request.auth.uid}/...`, and `request.auth.token.email_verified == true` is mandatory on every operation.
2. **Master Gate Sync**: Every subcollection document (`private/companyProfile`, `areas`, `suppliers`, `purchaseOrders`, `vouchers`, `documents`) requires the parent `/users/{userId}` workspace document to exist with `ownerId == request.auth.uid`.
3. **Referential Integrity**: A `purchaseOrder` or `voucher` cannot be created without valid existing `areaId` and `supplierId` documents inside the same user's workspace; a `document` cannot be created without an existing `areaId`.
4. **Immutable Ownership & Creation Timestamps**: `ownerId`, `id`, and `createdAt` can never be changed after creation. `createdAt == request.time` on create, and `updatedAt == request.time` on create and update.
5. **Terminal State Locking**: Once a `purchaseOrder` or `voucher` reaches `'pagado'` or `'anulado'`, no subsequent updates are permitted.
6. **Volumetric & Array Boundaries**: All strings enforce `.size()` bounds (`invoicePhotoUrl <= 500000` chars), document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), `items` is bounded `[1..50]`, `retentions <= 20`, `itemsSummary <= 50`, and `tags <= 10`.
7. **PII Isolation**: Corporate and supplier contact/tax/banking PII is strictly isolated to the verified owner; list queries never use `get()`/`exists()` and always enforce `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Access**: Attempt to read/write `/users/userA/purchaseOrders/oc-1` with `auth = null`. -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Authenticated user with `uid: "userA"` and `email_verified: false` attempts to write `/users/userA`. -> `PERMISSION_DENIED`.
3. **Cross-Tenant Ownership Spoof**: User `userB` attempts to create `/users/userB/areas/area-1` with `ownerId: "userA"`, or write inside `/users/userA/areas/area-1`. -> `PERMISSION_DENIED`.
4. **Ghost / Shadow Field Injection**: User `userA` sends a create or update payload with an undeclared field `isAdmin: true` or `bypassApproval: true`. -> `PERMISSION_DENIED`.
5. **ID Poisoning**: Attempt to create `/users/userA/areas/bad..id$1500chars` failing `^[a-zA-Z0-9_\-]+$` or exceeding 128 chars, or mismatched `data.id != docId`. -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Attempt to create a `purchaseOrder` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. -> `PERMISSION_DENIED`.
7. **Immortal Field Tampering**: Attempt to update an existing `area` changing `createdAt` or `ownerId`. -> `PERMISSION_DENIED`.
8. **Orphaned Relational Write**: Attempt to create a `purchaseOrder` referencing `areaId: "non-existent-area"` or `supplierId: "non-existent-sup"`. -> `PERMISSION_DENIED`.
9. **Terminal State Bypass**: Attempt to update a `purchaseOrder` or `voucher` whose `existing().status == 'pagado'` to change `totalAmount` or revert `status` to `'borrador'`. -> `PERMISSION_DENIED`.
10. **Unbounded Array / Payload Exhaustion**: Attempt to create a `purchaseOrder` with `items: []` (0 items), `items` of size 51, or `notes` exceeding 2000 chars / `invoicePhotoUrl` exceeding 500KB. -> `PERMISSION_DENIED`.
11. **Value Poisoning on Update**: Attempt to update `purchaseOrder.status` with an invalid enum (`status: "hacked"`) or `totalAmount: "100"` (wrong type). -> `PERMISSION_DENIED`.
12. **Blanket List Scraping**: Attempt to list `/users` or list `/users/userA/purchaseOrders` as `userB` or without matching `ownerId == request.auth.uid`. -> `PERMISSION_DENIED`.

## 3. Automated Verification
See `firestore.rules.test.ts` for executable validation specifications covering all 12 payloads.
