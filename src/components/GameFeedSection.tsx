import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { Game, SkillLevel, SportType, TimeWindow } from '../types';
import { SKILL_LEVELS, SPORTS_LIST, TIME_WINDOWS } from '../utils/validation';
import { GameCard } from './GameCard';

interface GameFeedSectionProps {
  games: Game[];
  loading: boolean;
  error?: string | null;
  currentUserId?: string;
  busyGameId?: string | null;
  onJoin?: (game: Game) => void;
  onLeave?: (game: Game) => void;
  onManage?: (game: Game) => void;
  onGuestJoinClick?: () => void;
  onCreateClick?: () => void;
}

export function GameFeedSection({
  games,
  loading,
  error,
  currentUserId,
  busyGameId,
  onJoin,
  onLeave,
  onManage,
  onGuestJoinClick,
  onCreateClick,
}: GameFeedSectionProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSport, setSelectedSport] = useState<'All' | SportType>('All');
  const [selectedSkill, setSelectedSkill] = useState<'All' | SkillLevel>('All');
  const [selectedWindow, setSelectedWindow] = useState<'All' | TimeWindow>('All');
  const [onlyOpenSlots, setOnlyOpenSlots] = useState(false);

  const activeGames = useMemo(() => {
    return games.filter((g) => {
      if (g.status === 'cancelled' || g.status === 'completed') return false;
      if (selectedSport !== 'All' && g.sport !== selectedSport) return false;
      if (selectedSkill !== 'All' && g.skillLevel !== selectedSkill) return false;
      if (selectedWindow !== 'All' && g.timeWindow !== selectedWindow) return false;
      if (onlyOpenSlots && g.status !== 'open') return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hay = `${g.title} ${g.location} ${g.sport} ${g.hostName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [games, searchTerm, selectedSport, selectedSkill, selectedWindow, onlyOpenSlots]);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedSport('All');
    setSelectedSkill('All');
    setSelectedWindow('All');
    setOnlyOpenSlots(false);
  };

  return (
    <section className="space-y-5">
      {/* Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search matches by ground (e.g., DGU, Rajpur Rd), sport, or host..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by skill level"
              value={selectedSkill}
              onChange={(e) => setSelectedSkill(e.target.value as 'All' | SkillLevel)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="All">All Skill Levels</option>
              {SKILL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by time window"
              value={selectedWindow}
              onChange={(e) => setSelectedWindow(e.target.value as 'All' | TimeWindow)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="All">Any Time Window</option>
              {TIME_WINDOWS.map((tw) => (
                <option key={tw} value={tw}>
                  {tw}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyOpenSlots((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                onlyOpenSlots
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Open Slots Only
            </button>
          </div>
        </div>

        {/* Sport Segmented Filter Tabs */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSelectedSport('All')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedSport === 'All'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            All Sports
          </button>
          {SPORTS_LIST.map((sport) => (
            <button
              key={sport}
              type="button"
              onClick={() => setSelectedSport(sport)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedSport === sport
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {sport}
            </button>
          ))}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="font-mono tabular-nums">
          {loading ? 'Loading matches...' : `${activeGames.length} upcoming matches found`}
        </span>
        {(searchTerm || selectedSport !== 'All' || selectedSkill !== 'All' || selectedWindow !== 'All' || onlyOpenSlots) && (
          <button
            type="button"
            onClick={clearFilters}
            className="font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Grid / Loading Skeleton / Error / Empty State */}
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <p className="font-semibold">Unable to reach Firestore right now</p>
          <p className="mt-1 text-xs opacity-90">
            Check your internet connection or disable any browser extension/ad-blocker interfering with Google/Firestore requests, then refresh.
          </p>
        </div>
      ) : loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="h-40 bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-1/2 rounded bg-slate-100 dark:bg-slate-800/70" />
                <div className="h-4 w-2/3 rounded bg-slate-100 dark:bg-slate-800/70" />
              </div>
            </div>
          ))}
        </div>
      ) : activeGames.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            No matching games right now
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Try widening your sport or time filters, or start your own match and let nearby players in Dehradun join you.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Clear Filters
            </button>
            {onCreateClick && (
              <button
                type="button"
                onClick={onCreateClick}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Host a Match
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {activeGames.map((game) => (
            <GameCard
              key={game.gameId}
              game={game}
              currentUserId={currentUserId}
              busy={busyGameId === game.gameId}
              onJoin={onJoin}
              onLeave={onLeave}
              onManage={onManage}
              onGuestJoinClick={onGuestJoinClick}
            />
          ))}
        </div>
      )}
    </section>
  );
}
