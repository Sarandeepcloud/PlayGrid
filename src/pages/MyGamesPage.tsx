import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, ClipboardCheck, Edit3, Trash2, UserMinus, XCircle } from 'lucide-react';
import type { Game } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGames } from '../hooks/useGames';
import {
  cancelGame,
  completeGame,
  leaveGame,
  removePlayerFromGame,
} from '../services/gameService';
import { mapFirebaseError } from '../services/firebase';
import { formatGameDateTime } from '../utils/validation';
import { AppShell } from '../components/AppShell';
import { GameCard } from '../components/GameCard';
import { CreateGameModal } from '../components/CreateGameModal';
import { PilotFeedbackModal } from '../components/PilotFeedbackModal';

type TabType = 'joined' | 'hosted' | 'past';

export function MyGamesPage() {
  const { userProfile } = useAuth();
  const { games, loading } = useGames();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TabType>('joined');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const [managingRosterGame, setManagingRosterGame] = useState<Game | null>(null);
  const [feedbackTarget, setFeedbackTarget] = useState<Game | null>(null);

  const uid = userProfile?.uid || '';

  const joinedUpcoming = useMemo(
    () =>
      games.filter(
        (g) =>
          (g.status === 'open' || g.status === 'full') &&
          g.playerIds.includes(uid)
      ),
    [games, uid]
  );

  const hostedGames = useMemo(
    () =>
      games.filter(
        (g) => g.hostId === uid && (g.status === 'open' || g.status === 'full')
      ),
    [games, uid]
  );

  const pastGames = useMemo(
    () =>
      games.filter(
        (g) =>
          (g.status === 'completed' || g.status === 'cancelled') &&
          (g.playerIds.includes(uid) || g.hostId === uid)
      ),
    [games, uid]
  );

  const handleLeave = async (game: Game) => {
    setBusyId(game.gameId);
    try {
      await leaveGame(game.gameId, uid);
      showToast({ type: 'info', title: `Left "${game.title}"` });
    } catch (err) {
      showToast({ type: 'error', title: 'Unable to leave', description: mapFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (game: Game) => {
    if (!userProfile) return;
    setBusyId(game.gameId);
    try {
      await cancelGame(game, { uid: userProfile.uid, fullName: userProfile.fullName });
      showToast({
        type: 'info',
        title: 'Match cancelled',
        description: 'Joined players have been notified.',
      });
    } catch (err) {
      showToast({ type: 'error', title: 'Could not cancel', description: mapFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleComplete = async (game: Game) => {
    setBusyId(game.gameId);
    try {
      await completeGame(game.gameId);
      showToast({
        type: 'success',
        title: 'Match marked as completed',
        description: 'Share quick pilot feedback below!',
      });
    } catch (err) {
      showToast({ type: 'error', title: 'Could not update match', description: mapFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemovePlayer = async (gameId: string, playerId: string) => {
    setBusyId(gameId);
    try {
      await removePlayerFromGame(gameId, playerId);
      showToast({ type: 'info', title: 'Player removed from roster' });
      setManagingRosterGame((prev) =>
        prev
          ? {
              ...prev,
              playerIds: prev.playerIds.filter((id) => id !== playerId),
              currentPlayersCount: Math.max(1, prev.currentPlayersCount - 1),
            }
          : null
      );
    } catch (err) {
      showToast({ type: 'error', title: 'Could not remove player', description: mapFirebaseError(err) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell title="My Games & Schedule">
      <div className="space-y-6">
        {/* Segmented Tabs */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setActiveTab('joined')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'joined'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Upcoming Joined ({joinedUpcoming.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hosted')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'hosted'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Hosted by Me ({hostedGames.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('past')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'past'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Past Games ({pastGames.length})
          </button>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : activeTab === 'joined' ? (
          joinedUpcoming.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <Calendar className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                No upcoming joined matches
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Head to Explore Games to claim a spot in an upcoming match.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {joinedUpcoming.map((game) => (
                <GameCard
                  key={game.gameId}
                  game={game}
                  currentUserId={uid}
                  busy={busyId === game.gameId}
                  onLeave={handleLeave}
                  onManage={(g) => setEditingGame(g)}
                />
              ))}
            </div>
          )
        ) : activeTab === 'hosted' ? (
          hostedGames.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                You haven&apos;t hosted an upcoming match yet
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Click &ldquo;Host Game&rdquo; in the top bar to set up a game and invite players.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {hostedGames.map((game) => {
                const { dateLabel, timeLabel } = formatGameDateTime(game.dateTime);
                return (
                  <div
                    key={game.gameId}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <p className="font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {game.sport} · {game.skillLevel} · {game.currentPlayersCount}/{game.maxPlayers} Players
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                        {game.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {game.location} · {dateLabel} at {timeLabel}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingGame(game)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setManagingRosterGame(game)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Roster ({game.currentPlayersCount})
                      </button>
                      <button
                        type="button"
                        disabled={busyId === game.gameId}
                        onClick={() => handleComplete(game)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </button>
                      <button
                        type="button"
                        disabled={busyId === game.gameId}
                        onClick={() => handleCancel(game)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : pastGames.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              No past games recorded yet
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Completed and cancelled games you participated in will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pastGames.map((game) => {
              const { dateLabel, timeLabel } = formatGameDateTime(game.dateTime);
              return (
                <div
                  key={game.gameId}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {game.sport} · {game.status.toUpperCase()} · {dateLabel} {timeLabel}
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                      {game.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{game.location}</p>
                  </div>

                  {game.status === 'completed' && (
                    <button
                      type="button"
                      onClick={() => setFeedbackTarget(game)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Rate &amp; Give Pilot Feedback
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Roster Management Modal */}
      {managingRosterGame && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Match Roster — {managingRosterGame.title}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {managingRosterGame.currentPlayersCount} of {managingRosterGame.maxPlayers} slots filled
            </p>
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {managingRosterGame.playerIds.map((pid, idx) => {
                const isHostRow = pid === managingRosterGame.hostId;
                return (
                  <div key={pid} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {isHostRow ? `${managingRosterGame.hostName} (Host)` : `Player #${idx + 1}`}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">{pid.slice(0, 12)}...</p>
                    </div>
                    {!isHostRow && (
                      <button
                        type="button"
                        disabled={busyId === managingRosterGame.gameId}
                        onClick={() => handleRemovePlayer(managingRosterGame.gameId, pid)}
                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setManagingRosterGame(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-slate-900"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <CreateGameModal
        open={Boolean(editingGame)}
        editingGame={editingGame}
        onClose={() => setEditingGame(null)}
      />

      <PilotFeedbackModal
        open={Boolean(feedbackTarget)}
        gameId={feedbackTarget?.gameId}
        gameTitle={feedbackTarget?.title}
        onClose={() => setFeedbackTarget(null)}
      />
    </AppShell>
  );
}
