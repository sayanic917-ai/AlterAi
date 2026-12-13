# AlterAi Firestore Security Specification

## 1. Data Invariants
1. **Strict PII & Ownership Isolation**: User documents at `/users/{uid}` contain PII (`email`, `displayName`) and can only be read (`get`) or written by the authenticated, email-verified owner (`request.auth.uid == uid`). Collection-wide `list` on `/users` is strictly denied.
2. **10 MB Per-User Memory Bank Cap**: Every memory entry in `/users/{uid}/memories/{memoryId}` has a validated `byteSize` (`> 0 && <= 65536`), and `/users/{uid}.memoryBytesUsed` is bounded to `>= 0 && <= 10485760` (10 MiB).
3. **Master Gate Relational Sync**: Subcollections (`memories`, `conversations`, `messages`, `media`, `payments`) verify parent `/users/{uid}` existence on write and enforce `ownerId == request.auth.uid`. Messages also verify parent conversation existence (`exists(/databases/$(database)/documents/users/$(uid)/conversations/$(convId))`) and `convId` equality.
4. **Immutable Ledgers & Temporal Integrity**: All `createdAt` fields must equal `request.time` on creation and remain immutable. Payment records at `/users/{uid}/payments/{paymentId}` are immutable once written (`allow update, delete: if false`).
5. **Action-Based Updates**: Updates to `/users/{uid}` and `/users/{uid}/conversations/{convId}` are partitioned into explicit actions with strict `affectedKeys().hasOnly(...)` allowlists plus `isValid*` schema validation.

## 2. The Dirty Dozen Adversarial Payloads
1. **Cross-User Profile Hijack**: Authenticated user A attempts `setDoc(/users/userB, { uid: 'userB', ... })` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Profile**: Owner attempts `create` on `/users/uid` with extra ghost field `isAdmin: true` -> `PERMISSION_DENIED` (`hasOnly` rejects).
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to write a memory -> `PERMISSION_DENIED`.
4. **10 MB Memory Cap Overflow**: Owner attempts to set `memoryBytesUsed: 10485761` on `/users/{uid}` -> `PERMISSION_DENIED`.
5. **ID Poisoning Attack**: Owner attempts to create `/users/{uid}/memories/invalid id with spaces and 200 chars...` -> `PERMISSION_DENIED` (`isValidId` rejects).
6. **Client Timestamp Spoofing**: Owner sends `createdAt: Timestamp(2020-01-01)` on memory creation -> `PERMISSION_DENIED` (`createdAt == request.time` rejects).
7. **Orphaned Chat Message**: Owner attempts to create a message under non-existent conversation ID -> `PERMISSION_DENIED` (`exists()` parent gate rejects).
8. **Cross-User Memory List Scraping**: User A attempts `getDocs(/users/userB/memories)` -> `PERMISSION_DENIED`.
9. **Payment Record Tampering**: Owner attempts `updateDoc(/users/{uid}/payments/{payId}, { amountUsd: 1 })` -> `PERMISSION_DENIED`.
10. **Negative Payment Amount**: Owner attempts to create payment with `amountUsd: -199` -> `PERMISSION_DENIED`.
11. **Oversized Skills Array**: Owner attempts to update `activeSkills` with 25 entries (`> 10` limit) -> `PERMISSION_DENIED`.
12. **Blanket Users List Scrape**: Signed-in user attempts `getDocs(/users)` -> `PERMISSION_DENIED`.
