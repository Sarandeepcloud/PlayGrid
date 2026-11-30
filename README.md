# PlayGrid — Community & Campus Sports Player-Matching Platform

PlayGrid helps students and amateur athletes (launching in Dehradun around DGU & city turfs, open to all users) discover upcoming sports matches, reserve open player slots without overbooking, invite teammates, and validate MVP demand without relying on fragmented WhatsApp groups.

---

## Core MVP Scope
- **Game Discovery Feed**: Real-time Firestore feed filterable by Sport (`Cricket`, `Football`, `Badminton`, `Basketball`, `Volleyball`, `Table Tennis`), Skill Level (`Beginner`, `Intermediate`, `Competitive`), Time Window (`Mornings`, `Free Periods`, `Evenings`, `Weekends`), Open Slots Only, and venue/keyword search.
- **Organize & Manage Games**: Create matches with venue presets, start time, duration, max players, optional convenience fee split note, and optional WhatsApp coordination link. Hosts can edit match details, manage/remove players from the roster, mark matches complete, or cancel matches (notifying joined players).
- **Atomic Slot Reservation**: Joining and leaving games run inside Firestore transactions (`runTransaction`) and are enforced server-side in `firestore.rules` to prevent overbooking or capacity tampering.
- **Player Directory & Teammate Matching**: Browse active player profiles filtered by sport, skill level, and availability, and send real-time in-app game invites.
- **Unrestricted Authentication**: Open to any valid email address or Google account (`@gmail.com` or custom workspace domains — zero domain whitelists), with Remember Me persistence, password reset, email verification status & resend, password change, Firebase Storage avatar upload, and full account deletion.
- **Pilot Validation Survey & Admin Console**: Post-game / dashboard feedback modal capturing time saved over WhatsApp, repeat intent, and willingness to pay a ₹40 convenience fee, paired with a role-restricted `/admin` console and CSV export.

---

## Firestore Database Schema (`firebase-blueprint.json`)
1. `users/{userId}` *(Private PII — owner & admin read only)*:
   - `uid`, `fullName`, `email`, `photoURL`, `role` (`"player" | "admin"`), `status` (`"active" | "deactivated"`), `affiliation`, `bio`, `availability`, `preferredSports`, `skillLevel`, `gamesPlayedCount`, `gamesHostedCount`, `preferences` (`{ notifications, theme }`), `createdAt`, `lastLoginAt`.
2. `player_profiles/{userId}` *(Public community directory projection — zero PII)*:
   - `uid`, `fullName`, `photoURL`, `affiliation`, `bio`, `availability`, `preferredSports`, `skillLevel`, `status`, `gamesPlayedCount`, `gamesHostedCount`, `updatedAt`.
3. `admins/{userId}` *(Trusted admin markers)*:
   - `uid`, `grantedBy`, `createdAt`.
4. `games/{gameId}`:
   - `gameId`, `hostId`, `hostName`, `hostPhoto`, `sport`, `title`, `location`, `dateTime`, `timeWindow`, `durationMinutes`, `maxPlayers`, `currentPlayersCount`, `playerIds`, `skillLevel`, `convenienceFeeNote`, `whatsappLink`, `notes`, `status` (`"open" | "full" | "completed" | "cancelled"`), `createdAt`, `updatedAt`.
5. `notifications/{notificationId}`:
   - `recipientId`, `senderId`, `senderName`, `type` (`"game_join" | "game_cancel" | "game_invite" | "system"`), `message`, `gameId`, `isRead`, `createdAt`.
6. `pilot_feedback/{feedbackId}`:
   - `userId`, `userName`, `gameId`, `savedTimeOverWhatsApp`, `rating`, `wouldUseAgain`, `willingToPay40INR`, `comments`, `createdAt`.

---

## Firebase Setup & Deployment Instructions

1. **Firebase Project & Config**:
   - In Google AI Studio, `firebase-applet-config.json` is automatically provisioned.
   - For standalone hosting, copy `.env.example` to `.env` and populate `VITE_FIREBASE_*` variables.
2. **Enable Authentication Providers** (in Firebase Console → Authentication → Sign-in method):
   - **Google**: Enabled by default; ensure no hosted-domain (`hd`) restriction is configured.
   - **Email/Password**: Enable *Email/Password* in Firebase Console if you want users to register with custom email & password in addition to Google Sign-In.
3. **Deploy Security Rules**:
   - Deploy `firestore.rules` and `storage.rules`:
     ```bash
     firebase deploy --only firestore:rules,storage
     ```
   - Lint rules locally anytime with:
     ```bash
     npx eslint firestore.rules
     ```
4. **Build & Run Locally**:
   ```bash
   npm install
   npm run dev
   ```
   For production build:
   ```bash
   npm run build
   ```

---

## Verification Checklist
- [ ] Sign in with any standard Google account (`@gmail.com`) and verify profile creation in `users/{uid}` and `player_profiles/{uid}`.
- [ ] Register and sign in using Email/Password (after enabling Email/Password in Firebase Console) and test Remember Me + Forgot Password + Email Verification resend.
- [ ] Host a match via **Host Game**, verify it appears in real time on the Dashboard & Explore feed, and test filtering by sport, skill, time window, and Open Slots Only.
- [ ] Join and leave an open match from another account and confirm `currentPlayersCount` and `"Squad Full"` status update atomically.
- [ ] Send a teammate invite from the **Players** directory and confirm delivery in the recipient's **Notification Center**.
- [ ] Submit a **Pilot Survey** response and verify metrics & CSV export in `/admin` (signed in as admin).
- [ ] Upload a JPEG/PNG/WebP avatar under 2 MB, toggle Light/Dark mode, and test account deletion re-authentication.
