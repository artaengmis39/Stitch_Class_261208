# Security Specification — 배움터 톡 (Firestore Rules)

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated user whose `request.auth.uid == userId`. Listing `/users` is strictly denied to prevent PII enumeration.
2. Profile updates cannot alter `uid`, `provider`, or `createdAt`, and `updatedAt` must equal `request.time`.
3. A chat message at `/users/{userId}/messages/{messageId}` can only exist under an existing `/users/{userId}` parent document (`exists(...)` Master Gate) and can only be read, created, or deleted by the owning user (`request.auth.uid == userId`).
4. Message `userId` must strictly match `request.auth.uid`, `role` must be `'user'` or `'assistant'`, `content` must be `1..8000` characters, and `createdAt` must equal `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads
1. Unauthenticated read of `/users/user123` -> `PERMISSION_DENIED`
2. Authenticated user A reading `/users/userB` -> `PERMISSION_DENIED`
3. Authenticated user A listing `/users` collection -> `PERMISSION_DENIED`
4. User A creating `/users/userA` with `uid: "userB"` (UID spoofing) -> `PERMISSION_DENIED`
5. User A creating `/users/userA` with an extra shadow field `isAdmin: true` -> `PERMISSION_DENIED`
6. User A creating `/users/userA` with `name` > 40 chars or empty -> `PERMISSION_DENIED`
7. User A creating `/users/userA` with forged `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`
8. User A updating `/users/userA` to change `uid` or `provider` -> `PERMISSION_DENIED`
9. User A updating `/users/userA` without setting `updatedAt == request.time` -> `PERMISSION_DENIED`
10. User A creating a message at `/users/userB/messages/msg1` -> `PERMISSION_DENIED`
11. User A creating a message with `role: "system"` or `content` > 8000 chars -> `PERMISSION_DENIED`
12. User A writing a document with oversized invalid document ID (>128 chars or special chars) -> `PERMISSION_DENIED`
