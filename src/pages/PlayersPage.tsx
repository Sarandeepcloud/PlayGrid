import { useEffect, useMemo, useState } from 'react';
import { Search, Send, UserPlus, X } from 'lucide-react';
import type { AvailabilityOption, Game, PlayerProfile, SkillLevel, SportType } from '../types';
import {
  AVAILABILITY_OPTIONS,
  SKILL_LEVELS,
  SPORTS_LIST,
} from '../utils/validation';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGames } from '../hooks/useGames';
import { sendGameInvite, subscribeToPlayers } from '../services/gameService';
import { mapFirebaseError } from '../services/firebase';
import { AppShell } from '../components/AppShell';

export function PlayersPage() {
  const { userProfile } = useAuth();
  const { games } = useGames();
  const { showToast } = useToast();

  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sportFilter, setSportFilter] = useState<'All' | SportType>('All');
  const [skillFilter, setSkillFilter] = useState<'All' | SkillLevel>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | AvailabilityOption>('All');

  const [inviteTarget, setInviteTarget] = useState<PlayerProfile | null>(null);
  const [selectedGameId, setSelectedGameId] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeToPlayers(
      (items) => {
        setPlayers(items);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, []);

  const myOpenHostedOrJoinedGames: Game[] = useMemo(() => {
    if (!userProfile) return [];
    return games.filter(
      (g) => g.status === 'open' && (g.hostId === userProfile.uid || g.playerIds.includes(userProfile.uid))
    );
  }, [games, userProfile]);

  const filteredPlayers = useMemo(() => {
    return players.filter((p) => {
      if (p.uid === userProfile?.uid) return false;
      if (sportFilter !== 'All' && !p.preferredSports?.includes(sportFilter)) return false;
      if (skillFilter !== 'All' && p.skillLevel !== skillFilter) return false;
      if (availabilityFilter !== 'All' && p.availability !== availabilityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${p.fullName} ${p.affiliation || ''} ${p.preferredSports.join(' ')} ${p.bio || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [players, userProfile?.uid, sportFilter, skillFilter, availabilityFilter, search]);

  const openInviteModal = (player: PlayerProfile) => {
    setInviteTarget(player);
    setSelectedGameId(myOpenHostedOrJoinedGames[0]?.gameId || '');
  };

  const handleSendInvite = async () => {
    if (!userProfile || !inviteTarget) return;
    const game = myOpenHostedOrJoinedGames.find((g) => g.gameId === selectedGameId);
    if (!game) return;
    setSendingInvite(true);
    try {
      await sendGameInvite(
        inviteTarget.uid,
        { uid: userProfile.uid, fullName: userProfile.fullName },
        game
      );
      showToast({
        type: 'success',
        title: `Invite sent to ${inviteTarget.fullName}`,
        description: `They received an in-app invite to "${game.title}".`,
      });
      setInviteTarget(null);
    } catch (err) {
      showToast({ type: 'error', title: 'Could not send invite', description: mapFirebaseError(err) });
    } finally {
      setSendingInvite(false);
    }
  };

  return (
    <AppShell title="Player Directory">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Teammate Matching Directory
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Find active Dehradun and campus players by preferred sport, skill level, and availability.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {filteredPlayers.length} players available
          </span>
        </div>

        {/* Filter Bar */}
        <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search name, college, area..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <select
            aria-label="Filter players by sport"
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value as 'All' | SportType)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="All">All Sports</option>
            {SPORTS_LIST.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter players by skill level"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value as 'All' | SkillLevel)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="All">All Skill Levels</option>
            {SKILL_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter players by availability"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value as 'All' | AvailabilityOption)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="All">Any Availability</option>
            {AVAILABILITY_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        {/* Directory Grid */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : filteredPlayers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              No matching players found
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Try clearing your filters or invite friends from campus to join PlayGrid.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPlayers.map((player) => (
              <article
                key={player.uid}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center gap-3">
                    {player.photoURL ? (
                      <img
                        src={player.photoURL}
                        alt={player.fullName}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-display text-lg font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {player.fullName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-bold text-slate-900 dark:text-white">
                        {player.fullName}
                      </h3>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {player.affiliation || 'Dehradun Local'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <p>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">Sports:</span>{' '}
                      {player.preferredSports.join(', ') || 'All Sports'}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">Level &amp; Time:</span>{' '}
                      {player.skillLevel} · {player.availability || 'Evenings'}
                    </p>
                    <p className="font-mono tabular-nums">
                      {player.gamesPlayedCount} games played · {player.gamesHostedCount} hosted
                    </p>
                  </div>

                  {player.bio && (
                    <p className="mt-3 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {player.bio}
                    </p>
                  )}
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openInviteModal(player)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <UserPlus className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Invite to a Match
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {inviteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Invite {inviteTarget.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {myOpenHostedOrJoinedGames.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                You need an open match you are hosting or playing in to send an invite. Host a game first!
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Select Open Match
                  </label>
                  <select
                    value={selectedGameId}
                    onChange={(e) => setSelectedGameId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {myOpenHostedOrJoinedGames.map((g) => (
                      <option key={g.gameId} value={g.gameId}>
                        {g.sport}: {g.title} ({g.currentPlayersCount}/{g.maxPlayers})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setInviteTarget(null)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={sendingInvite}
                    onClick={handleSendInvite}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sendingInvite ? 'Sending...' : 'Send Nudge'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
