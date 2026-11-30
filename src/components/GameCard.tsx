import { Calendar, Clock, ExternalLink, MapPin, Users } from 'lucide-react';
import type { Game } from '../types';
import { formatGameDateTime } from '../utils/validation';
import { SportVisual } from './SportVisual';

interface GameCardProps {
  game: Game;
  currentUserId?: string;
  busy?: boolean;
  onJoin?: (game: Game) => void;
  onLeave?: (game: Game) => void;
  onManage?: (game: Game) => void;
  onGuestJoinClick?: () => void;
}

export function GameCard({
  game,
  currentUserId,
  busy = false,
  onJoin,
  onLeave,
  onManage,
  onGuestJoinClick,
}: GameCardProps) {
  const { dateLabel, timeLabel } = formatGameDateTime(game.dateTime);
  const isHost = Boolean(currentUserId && game.hostId === currentUserId);
  const isJoined = Boolean(currentUserId && game.playerIds.includes(currentUserId));
  const spotsLeft = Math.max(0, game.maxPlayers - game.currentPlayersCount);
  const fillPercent = Math.min(100, Math.round((game.currentPlayersCount / game.maxPlayers) * 100));

  const statusText =
    game.status === 'cancelled'
      ? 'Cancelled'
      : game.status === 'completed'
        ? 'Completed'
        : game.status === 'full' || spotsLeft === 0
          ? 'Squad Full'
          : `${spotsLeft} ${spotsLeft === 1 ? 'slot' : 'slots'} open`;

  const statusTone =
    game.status === 'cancelled'
      ? 'text-red-600 dark:text-red-400'
      : game.status === 'completed'
        ? 'text-slate-500 dark:text-slate-400'
        : spotsLeft <= 2
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-emerald-600 dark:text-emerald-400';

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div className="relative">
        <SportVisual sport={game.sport} className="h-40 w-full" />
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
          <span className="font-mono text-xs font-medium text-white/95">
            {game.sport} · {game.skillLevel}
          </span>
          <span className="font-mono text-xs font-semibold tabular-nums text-white">
            {game.currentPlayersCount}/{game.maxPlayers} Players
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-bold leading-snug text-slate-900 dark:text-slate-100">
            {game.title}
          </h3>
          <span className={`shrink-0 whitespace-nowrap text-xs font-semibold ${statusTone}`}>
            {statusText}
          </span>
        </div>

        <div className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
            <span className="truncate">{game.location}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
              <span className="tabular-nums">{dateLabel}</span>
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
              <span className="tabular-nums">{timeLabel} ({game.durationMinutes}m)</span>
            </span>
          </div>
        </div>

        {/* Capacity progress bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                {game.currentPlayersCount}/{game.maxPlayers} joined
              </span>
            </span>
            <span>{game.timeWindow}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full transition-all duration-300 ${
                game.status === 'cancelled'
                  ? 'bg-red-500'
                  : spotsLeft === 0
                    ? 'bg-amber-500'
                    : 'bg-emerald-600 dark:bg-emerald-500'
              }`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        {(game.convenienceFeeNote || game.notes) && (
          <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {game.convenienceFeeNote ? `${game.convenienceFeeNote}` : ''}
            {game.convenienceFeeNote && game.notes ? ' · ' : ''}
            {game.notes || ''}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-2">
              {game.hostPhoto ? (
                <img
                  src={game.hostPhoto}
                  alt={game.hostName}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {game.hostName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                  {isHost ? 'Hosted by you' : game.hostName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isJoined && game.whatsappLink && (
                <a
                  href={game.whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
                  title="Open match group link"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Chat
                </a>
              )}

              {!currentUserId ? (
                <button
                  type="button"
                  onClick={onGuestJoinClick}
                  disabled={game.status !== 'open'}
                  className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {game.status === 'open' ? 'Join Game' : statusText}
                </button>
              ) : isHost ? (
                <button
                  type="button"
                  onClick={() => onManage?.(game)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  Manage
                </button>
              ) : isJoined ? (
                <button
                  type="button"
                  disabled={busy || game.status === 'cancelled' || game.status === 'completed'}
                  onClick={() => onLeave?.(game)}
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70 whitespace-nowrap shrink-0"
                >
                  {busy ? 'Updating...' : 'Leave Game'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy || game.status !== 'open'}
                  onClick={() => onJoin?.(game)}
                  className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {busy ? 'Joining...' : game.status === 'open' ? 'Join Game' : statusText}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
