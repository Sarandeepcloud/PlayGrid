# PlayGrid Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation**: Private user fields (`email`, account role) reside in `users/{userId}`, readable only by the owner or a verified admin. Community teammate discovery uses `player_profiles/{userId}` with zero PII.
2. **Self-Assigned Privilege Prevention**: Users creating `users/{userId}` can only set `role: "player"` and `status: "active"`, and can never escalate their own `role` or `status` on update. Admin access is anchored by `admins/{userId}` or the verified bootstrapped founder email.
3. **Capacity & Atomic Join Integrity**: Joining a game must atomically add `request.auth.uid` to `playerIds`, increment `currentPlayersCount` by exactly `1`, never exceed `maxPlayers`, and transition `status` to `"full"` when `currentPlayersCount == maxPlayers`.
4. **Immutable Ownership & Timestamps**: `hostId`, `uid`, `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Terminal State Locking**: Once a game is `"completed"` or `"cancelled"`, non-admin edits and player join/leave mutations are rejected.
6. **Path & Size Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars) and every string/array field enforces explicit length/size bounds.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation on Signup**: `POST /users/{uid}` with `{ role: "admin", ... }`.
2. **Shadow Field Injection**: `PATCH /users/{uid}` adding `{ isVerifiedHost: true }`.
3. **Cross-User PII Read**: Non-admin user reading `GET /users/{otherUid}`.
4. **Deactivated Account Bypass**: Deactivated user attempting `PATCH /users/{uid}` with `{ status: "active" }`.
5. **Host Impersonation**: Creating a game in `/games/{gameId}` with `hostId: "someone_else"`.
6. **Overbooking / Capacity Bypass**: Joining a game where `currentPlayersCount == maxPlayers` or incrementing count beyond `maxPlayers`.
7. **Join Someone Else**: Joining a game by inserting a third-party UID into `playerIds` instead of `request.auth.uid`.
8. **Mutating Cancelled Match**: Trying to join or edit a game whose `status == "cancelled"`.
9. **Client Timestamp Forgery**: Creating a game with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
10. **ID Poisoning**: Writing to `/games/invalid$id..slash` or a 500-char document ID.
11. **Notification Snooping**: Reading or deleting `/notifications/{id}` where `recipientId != request.auth.uid`.
12. **Fake Pilot Survey Attribution**: Submitting `/pilot_feedback/{id}` with `userId` belonging to another user.
