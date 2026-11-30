import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type {
  AppNotification,
  Game,
  NotificationType,
  PilotFeedback,
  PlayerProfile,
  SkillLevel,
  SportType,
  TimeWindow,
  UserProfile,
  UserRole,
  UserStatus,
} from '../types';
import {
  deriveTimeWindow,
  FIELD_LIMITS,
  isSafeHttpUrl,
  sanitizeText,
  validateAvatarFile,
} from '../utils/validation';
import { db, handleFirestoreError, OperationType, storage } from './firebase';

export interface CreateGameInput {
  sport: SportType;
  title: string;
  location: string;
  dateTime: string;
  timeWindow?: TimeWindow;
  durationMinutes: number;
  maxPlayers: number;
  skillLevel: SkillLevel;
  convenienceFeeNote?: string;
  whatsappLink?: string;
  notes?: string;
}

export interface SubmitFeedbackInput {
  gameId?: string;
  savedTimeOverWhatsApp: boolean;
  rating: number;
  wouldUseAgain: boolean;
  willingToPay40INR: boolean;
  comments?: string;
}

/**
 * Real-time subscription to all community games ordered by dateTime.
 */
export function subscribeToGames(
  onData: (games: Game[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'games';
  const q = query(
    collection(db, path),
    where('status', 'in', ['open', 'full', 'completed', 'cancelled'])
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Game[] = snapshot.docs
        .map((d) => ({
          ...(d.data() as Omit<Game, 'gameId'>),
          gameId: d.id,
        }))
        .sort((a, b) => a.dateTime.localeCompare(b.dateTime));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );
}

/**
 * Creates a new game document and updates host counters atomically.
 */
export async function createGame(
  input: CreateGameInput,
  host: { uid: string; fullName: string; photoURL?: string }
): Promise<string> {
  const gamesCol = collection(db, 'games');
  const gameRef = doc(gamesCol);
  const gameId = gameRef.id;

  const title = sanitizeText(input.title, FIELD_LIMITS.GAME_TITLE_MAX);
  const location = sanitizeText(input.location, FIELD_LIMITS.LOCATION_MAX);
  const feeNote = sanitizeText(input.convenienceFeeNote || '', FIELD_LIMITS.FEE_NOTE_MAX);
  const notes = sanitizeText(input.notes || '', FIELD_LIMITS.NOTES_MAX);
  const whatsappLink = (input.whatsappLink || '').trim().slice(0, FIELD_LIMITS.WHATSAPP_LINK_MAX);

  if (title.length < FIELD_LIMITS.GAME_TITLE_MIN) {
    throw new Error('Game title must be at least 3 characters.');
  }
  if (location.length < FIELD_LIMITS.LOCATION_MIN) {
    throw new Error('Venue location must be at least 3 characters.');
  }
  if (!isSafeHttpUrl(whatsappLink)) {
    throw new Error('Coordination link must start with https:// or http://');
  }

  const maxPlayers = Math.min(
    FIELD_LIMITS.MAX_PLAYERS,
    Math.max(FIELD_LIMITS.MIN_PLAYERS, Math.round(input.maxPlayers))
  );
  const durationMinutes = Math.min(
    FIELD_LIMITS.MAX_DURATION,
    Math.max(FIELD_LIMITS.MIN_DURATION, Math.round(input.durationMinutes))
  );

  const payload: Record<string, unknown> = {
    gameId,
    hostId: host.uid,
    hostName: sanitizeText(host.fullName, FIELD_LIMITS.FULL_NAME_MAX) || 'Player',
    hostPhoto: (host.photoURL || '').slice(0, 500),
    sport: input.sport,
    title,
    location,
    dateTime: input.dateTime.slice(0, 40),
    timeWindow: input.timeWindow || deriveTimeWindow(input.dateTime),
    durationMinutes,
    maxPlayers,
    currentPlayersCount: 1,
    playerIds: [host.uid],
    skillLevel: input.skillLevel,
    convenienceFeeNote: feeNote,
    whatsappLink,
    notes,
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(gameRef, payload);
    batch.update(doc(db, 'users', host.uid), {
      gamesHostedCount: increment(1),
      gamesPlayedCount: increment(1),
    });
    batch.update(doc(db, 'player_profiles', host.uid), {
      gamesHostedCount: increment(1),
      gamesPlayedCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return gameId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `games/${gameId}`);
  }
}

/**
 * Atomically joins an open game using a Firestore transaction to prevent overbooking.
 */
export async function joinGame(
  gameId: string,
  user: { uid: string; fullName: string }
): Promise<void> {
  const gameRef = doc(db, 'games', gameId);
  let hostId = '';
  let gameTitle = '';

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(gameRef);
      if (!snap.exists()) {
        throw new Error('This match could not be found.');
      }
      const game = snap.data() as Game;
      if (game.status !== 'open') {
        throw new Error('This match is no longer open for joining.');
      }
      if (game.playerIds.includes(user.uid)) {
        throw new Error('You have already joined this match.');
      }
      if (game.currentPlayersCount >= game.maxPlayers) {
        throw new Error('This match is already full.');
      }

      const nextPlayerIds = [...game.playerIds, user.uid];
      const nextCount = game.currentPlayersCount + 1;
      const nextStatus = nextCount >= game.maxPlayers ? 'full' : 'open';

      hostId = game.hostId;
      gameTitle = game.title;

      tx.update(gameRef, {
        playerIds: nextPlayerIds,
        currentPlayersCount: nextCount,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      tx.update(doc(db, 'users', user.uid), {
        gamesPlayedCount: increment(1),
      });
      tx.update(doc(db, 'player_profiles', user.uid), {
        gamesPlayedCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    });

    if (hostId && hostId !== user.uid) {
      await createNotification({
        recipientId: hostId,
        senderId: user.uid,
        senderName: user.fullName,
        type: 'game_join',
        message: `${sanitizeText(user.fullName, 50)} joined your match "${sanitizeText(gameTitle, 60)}".`,
        gameId,
      });
    }
  } catch (error) {
    if (error instanceof Error && (
      error.message.includes('already') ||
      error.message.includes('full') ||
      error.message.includes('no longer open') ||
      error.message.includes('not be found')
    )) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `games/${gameId}`);
  }
}

/**
 * Atomically leaves a joined game (non-host players only).
 */
export async function leaveGame(gameId: string, userId: string): Promise<void> {
  const gameRef = doc(db, 'games', gameId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(gameRef);
      if (!snap.exists()) {
        throw new Error('Match not found.');
      }
      const game = snap.data() as Game;
      if (game.hostId === userId) {
        throw new Error('Hosts cannot leave their own match. You can cancel or edit it from My Games.');
      }
      if (!game.playerIds.includes(userId)) {
        throw new Error('You are not registered in this match.');
      }
      if (game.status === 'cancelled' || game.status === 'completed') {
        throw new Error('Cannot leave a completed or cancelled match.');
      }

      const nextPlayerIds = game.playerIds.filter((id) => id !== userId);
      tx.update(gameRef, {
        playerIds: nextPlayerIds,
        currentPlayersCount: nextPlayerIds.length,
        status: 'open',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && (
      error.message.includes('Hosts cannot') ||
      error.message.includes('not registered') ||
      error.message.includes('Cannot leave')
    )) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `games/${gameId}`);
  }
}

/**
 * Host updates match details.
 */
export async function updateGameDetails(
  gameId: string,
  updates: Partial<CreateGameInput>,
  currentPlayerCount: number
): Promise<void> {
  const gameRef = doc(db, 'games', gameId);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.title !== undefined) {
    payload.title = sanitizeText(updates.title, FIELD_LIMITS.GAME_TITLE_MAX);
  }
  if (updates.sport !== undefined) payload.sport = updates.sport;
  if (updates.location !== undefined) {
    payload.location = sanitizeText(updates.location, FIELD_LIMITS.LOCATION_MAX);
  }
  if (updates.dateTime !== undefined) {
    payload.dateTime = updates.dateTime.slice(0, 40);
    payload.timeWindow = updates.timeWindow || deriveTimeWindow(updates.dateTime);
  }
  if (updates.timeWindow !== undefined) payload.timeWindow = updates.timeWindow;
  if (updates.durationMinutes !== undefined) {
    payload.durationMinutes = Math.min(
      FIELD_LIMITS.MAX_DURATION,
      Math.max(FIELD_LIMITS.MIN_DURATION, Math.round(updates.durationMinutes))
    );
  }
  if (updates.maxPlayers !== undefined) {
    const clampedMax = Math.min(
      FIELD_LIMITS.MAX_PLAYERS,
      Math.max(Math.max(FIELD_LIMITS.MIN_PLAYERS, currentPlayerCount), Math.round(updates.maxPlayers))
    );
    payload.maxPlayers = clampedMax;
    payload.status = currentPlayerCount >= clampedMax ? 'full' : 'open';
  }
  if (updates.skillLevel !== undefined) payload.skillLevel = updates.skillLevel;
  if (updates.convenienceFeeNote !== undefined) {
    payload.convenienceFeeNote = sanitizeText(updates.convenienceFeeNote, FIELD_LIMITS.FEE_NOTE_MAX);
  }
  if (updates.whatsappLink !== undefined) {
    const trimmed = updates.whatsappLink.trim().slice(0, FIELD_LIMITS.WHATSAPP_LINK_MAX);
    if (!isSafeHttpUrl(trimmed)) {
      throw new Error('Coordination link must start with https:// or http://');
    }
    payload.whatsappLink = trimmed;
  }
  if (updates.notes !== undefined) {
    payload.notes = sanitizeText(updates.notes, FIELD_LIMITS.NOTES_MAX);
  }

  try {
    await updateDoc(gameRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `games/${gameId}`);
  }
}

/**
 * Host removes a participant from their match.
 */
export async function removePlayerFromGame(
  gameId: string,
  targetPlayerId: string
): Promise<void> {
  const gameRef = doc(db, 'games', gameId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(gameRef);
      if (!snap.exists()) throw new Error('Match not found.');
      const game = snap.data() as Game;
      if (targetPlayerId === game.hostId) {
        throw new Error('Host cannot be removed.');
      }
      const nextPlayers = game.playerIds.filter((id) => id !== targetPlayerId);
      tx.update(gameRef, {
        playerIds: nextPlayers,
        currentPlayersCount: nextPlayers.length,
        status: 'open',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `games/${gameId}`);
  }
}

/**
 * Cancels a game (host or admin) and notifies all joined participants.
 */
export async function cancelGame(
  game: Game,
  actor: { uid: string; fullName: string }
): Promise<void> {
  const gameRef = doc(db, 'games', game.gameId);
  try {
    await updateDoc(gameRef, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });

    const recipients = game.playerIds.filter((id) => id !== actor.uid);
    await Promise.all(
      recipients.map((recipientId) =>
        createNotification({
          recipientId,
          senderId: actor.uid,
          senderName: actor.fullName,
          type: 'game_cancel',
          message: `Match "${sanitizeText(game.title, 60)}" at ${sanitizeText(game.location, 50)} was cancelled.`,
          gameId: game.gameId,
        })
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `games/${game.gameId}`);
  }
}

/**
 * Marks a game as completed (host or admin).
 */
export async function completeGame(gameId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'games', gameId), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `games/${gameId}`);
  }
}

/**
 * Real-time subscription to active player directory profiles (zero PII).
 */
export function subscribeToPlayers(
  onData: (players: PlayerProfile[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'player_profiles';
  const q = query(collection(db, path), where('status', '==', 'active'));

  return onSnapshot(
    q,
    (snapshot) => {
      const players: PlayerProfile[] = snapshot.docs.map((d) => ({
        ...(d.data() as PlayerProfile),
        uid: d.id,
      }));
      onData(players);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );
}

/**
 * Creates an in-app notification document.
 */
export async function createNotification(input: {
  recipientId: string;
  senderId: string;
  senderName?: string;
  type: NotificationType;
  message: string;
  gameId?: string;
}): Promise<void> {
  const notifRef = doc(collection(db, 'notifications'));
  try {
    await setDoc(notifRef, {
      recipientId: input.recipientId,
      senderId: input.senderId,
      senderName: sanitizeText(input.senderName || 'PlayGrid', 80),
      type: input.type,
      message: sanitizeText(input.message, 240),
      gameId: (input.gameId || '').slice(0, 128),
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notifRef.id}`);
  }
}

/**
 * Invites a fellow player to a specific open game.
 */
export async function sendGameInvite(
  recipientId: string,
  sender: { uid: string; fullName: string },
  game: Game
): Promise<void> {
  await createNotification({
    recipientId,
    senderId: sender.uid,
    senderName: sender.fullName,
    type: 'game_invite',
    message: `${sanitizeText(sender.fullName, 45)} invited you to "${sanitizeText(game.title, 60)}" (${game.sport}) at ${sanitizeText(game.location, 45)}.`,
    gameId: game.gameId,
  });
}

/**
 * Subscribes to current user's notifications.
 */
function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function subscribeToNotifications(
  userId: string,
  onData: (items: AppNotification[]) => void
): Unsubscribe {
  const path = 'notifications';
  const q = query(
    collection(db, path),
    where('recipientId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: AppNotification[] = snapshot.docs
        .map((d) => ({
          ...(d.data() as Omit<AppNotification, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function markAllNotificationsRead(notifications: AppNotification[]): Promise<void> {
  const unread = notifications.filter((n) => !n.isRead);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    unread.forEach((n) => {
      batch.update(doc(db, 'notifications', n.id), { isRead: true });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export async function deleteNotification(notificationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notifications', notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notifications/${notificationId}`);
  }
}

/**
 * Submits MVP pilot validation survey feedback.
 */
export async function submitPilotFeedback(
  input: SubmitFeedbackInput,
  user: { uid: string; fullName: string }
): Promise<void> {
  const feedbackRef = doc(collection(db, 'pilot_feedback'));
  const rating = Math.min(5, Math.max(1, Math.round(input.rating)));
  try {
    await setDoc(feedbackRef, {
      userId: user.uid,
      userName: sanitizeText(user.fullName, 80),
      gameId: (input.gameId || 'general').slice(0, 128),
      savedTimeOverWhatsApp: Boolean(input.savedTimeOverWhatsApp),
      rating,
      wouldUseAgain: Boolean(input.wouldUseAgain),
      willingToPay40INR: Boolean(input.willingToPay40INR),
      comments: sanitizeText(input.comments || '', FIELD_LIMITS.FEEDBACK_COMMENTS_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `pilot_feedback/${feedbackRef.id}`);
  }
}

/**
 * Uploads validated avatar image (JPEG/PNG/WebP under 2MB) to Firebase Storage.
 */
export async function uploadUserAvatar(userId: string, file: File): Promise<string> {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    throw new Error(validationError);
  }
  const safeExt = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const avatarRef = ref(storage, `avatars/${userId}/avatar_${Date.now()}.${safeExt}`);
  await uploadBytes(avatarRef, file, { contentType: file.type });
  return getDownloadURL(avatarRef);
}

/**
 * Admin-only: fetches all users, pilot feedback, and supports role/status updates.
 */
export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchAllPilotFeedbackAdmin(): Promise<PilotFeedback[]> {
  try {
    const snap = await getDocs(collection(db, 'pilot_feedback'));
    return snap.docs
      .map((d) => ({
        ...(d.data() as Omit<PilotFeedback, 'id'>),
        id: d.id,
      }))
      .sort((a, b) => {
        const getMs = (ts: unknown) =>
          ts && typeof ts === 'object' && 'toMillis' in ts
            ? (ts as { toMillis: () => number }).toMillis()
            : 0;
        return getMs(b.createdAt) - getMs(a.createdAt);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pilot_feedback');
  }
}

export async function updateUserRoleAndStatusAdmin(
  targetUid: string,
  adminUid: string,
  updates: { role?: UserRole; status?: UserStatus }
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const userPayload: Record<string, unknown> = {};
    if (updates.role) userPayload.role = updates.role;
    if (updates.status) userPayload.status = updates.status;

    batch.update(doc(db, 'users', targetUid), userPayload);
    if (updates.status) {
      batch.update(doc(db, 'player_profiles', targetUid), {
        status: updates.status,
        updatedAt: serverTimestamp(),
      });
    }
    if (updates.role === 'admin') {
      batch.set(doc(db, 'admins', targetUid), {
        uid: targetUid,
        grantedBy: adminUid,
        createdAt: serverTimestamp(),
      });
    } else if (updates.role === 'player' && targetUid !== adminUid) {
      batch.delete(doc(db, 'admins', targetUid));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

/**
 * Admin-only helper to populate initial real Dehradun campus matches in Firestore.
 */
export async function seedSampleDehradunGames(host: {
  uid: string;
  fullName: string;
  photoURL?: string;
}): Promise<number> {
  const now = Date.now();
  const toIsoLocal = (hoursFromNow: number) => {
    const d = new Date(now + hoursFromNow * 3600 * 1000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const samples: CreateGameInput[] = [
    {
      sport: 'Football',
      title: 'Evening 7v7 Turf Pickup — Rajpur Road',
      location: 'Rajpur Road Box Cricket & Football Arena',
      dateTime: toIsoLocal(24),
      timeWindow: 'Evenings',
      durationMinutes: 60,
      maxPlayers: 14,
      skillLevel: 'Intermediate',
      convenienceFeeNote: '₹40 turf split per player',
      notes: 'Friendly fast-paced 7v7. Bring turf boots or trainers. Bibs provided at venue.',
    },
    {
      sport: 'Cricket',
      title: 'DGU Campus Floodlight Box Cricket',
      location: 'DGU Campus Turf Ground, Dehradun',
      dateTime: toIsoLocal(30),
      timeWindow: 'Evenings',
      durationMinutes: 90,
      maxPlayers: 12,
      skillLevel: 'Beginner',
      convenienceFeeNote: '₹40 ball & turf coordination',
      notes: '8-over tennis ball box cricket. All semesters welcome.',
    },
    {
      sport: 'Badminton',
      title: 'Doubles Rotation — Clement Town Hall',
      location: 'Clement Town Indoor Badminton Hall',
      dateTime: toIsoLocal(48),
      timeWindow: 'Mornings',
      durationMinutes: 60,
      maxPlayers: 4,
      skillLevel: 'Competitive',
      convenienceFeeNote: '₹40 shuttle & court split',
      notes: 'Non-marking shoes mandatory. Feather shuttles ready.',
    },
    {
      sport: 'Basketball',
      title: 'Weekend 3v3 Half-Court Run',
      location: 'Jakhan Basketball & Half-Court',
      dateTime: toIsoLocal(72),
      timeWindow: 'Weekends',
      durationMinutes: 75,
      maxPlayers: 8,
      skillLevel: 'Intermediate',
      convenienceFeeNote: 'Free campus run',
      notes: 'Two rotating teams of 4. Bring water and light/dark tees.',
    },
  ];

  let created = 0;
  for (const sample of samples) {
    await createGame(sample, host);
    created += 1;
  }
  return created;
}
