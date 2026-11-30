import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Game } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGames } from '../hooks/useGames';
import { joinGame, leaveGame } from '../services/gameService';
import { mapFirebaseError } from '../services/firebase';
import { AppShell } from '../components/AppShell';
import { GameFeedSection } from '../components/GameFeedSection';
import { CreateGameModal } from '../components/CreateGameModal';

export function ExplorePage() {
  const { userProfile } = useAuth();
  const { games, loading, error: gamesError } = useGames();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [busyGameId, setBusyGameId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<Game | null>(null);

  const handleJoin = async (game: Game) => {
    if (!userProfile) return;
    setBusyGameId(game.gameId);
    try {
      await joinGame(game.gameId, {
        uid: userProfile.uid,
        fullName: userProfile.fullName,
      });
      showToast({ type: 'success', title: `Joined "${game.title}"` });
    } catch (err) {
      showToast({ type: 'error', title: 'Could not join game', description: mapFirebaseError(err) });
    } finally {
      setBusyGameId(null);
    }
  };

  const handleLeave = async (game: Game) => {
    if (!userProfile) return;
    setBusyGameId(game.gameId);
    try {
      await leaveGame(game.gameId, userProfile.uid);
      showToast({ type: 'info', title: `Left "${game.title}"` });
    } catch (err) {
      showToast({ type: 'error', title: 'Could not leave game', description: mapFirebaseError(err) });
    } finally {
      setBusyGameId(null);
    }
  };

  const content = (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Explore Games Around Dehradun
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Browse open turf and campus matches by sport, skill level, and time window.
          </p>
        </div>
      </div>

      <GameFeedSection
        games={games}
        loading={loading}
        error={gamesError}
        currentUserId={userProfile?.uid}
        busyGameId={busyGameId}
        onJoin={handleJoin}
        onLeave={handleLeave}
        onManage={(g) => {
          setEditingGame(g);
          setCreateOpen(true);
        }}
        onGuestJoinClick={() => navigate('/login', { state: { from: '/explore' } })}
        onCreateClick={() => {
          if (userProfile) {
            setEditingGame(null);
            setCreateOpen(true);
          } else {
            navigate('/register');
          }
        }}
      />

      <CreateGameModal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setEditingGame(null);
        }}
        editingGame={editingGame}
      />
    </>
  );

  if (userProfile) {
    return <AppShell title="Explore Games">{content}</AppShell>;
  }

  // Public Guest Exploration View
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            PlayGrid
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex dark:text-slate-400">
            <Link to="/" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap">
              Home
            </Link>
            <Link to="/explore" className="font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              Explore Games
            </Link>
            <Link to="/help" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap">
              Help
            </Link>
            <Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap">
              Privacy
            </Link>
          </nav>

          <Link
            to="/login"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
          >
            Sign In
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{content}</main>
    </div>
  );
}
