import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarCheck, MapPin, Moon, ShieldCheck, Sun, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useGames } from '../hooks/useGames';
import { DEHRADUN_VENUES, HERO_IMAGE_PATH } from '../utils/validation';
import { GameCard } from '../components/GameCard';

export function LandingPage() {
  const { firebaseUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { games, loading } = useGames();
  const navigate = useNavigate();

  const previewGames = games
    .filter((g) => g.status === 'open' || g.status === 'full')
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            PlayGrid
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex dark:text-slate-400">
            <Link
              to="/explore"
              className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Explore Games
            </Link>
            <a
              href="#how-it-works"
              className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#dehradun-grounds"
              className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Grounds
            </a>
            <Link
              to="/help"
              className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Help
            </Link>
          </nav>

          <div className="shrink-0">
            <Link
              to={firebaseUser ? '/dashboard' : '/login'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
            >
              {firebaseUser ? 'Go to Dashboard' : 'Sign In'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 dark:text-emerald-400">
              Dehradun Campus &amp; Local Sports Network
            </p>
            <h1 className="mt-3 max-w-xl text-balance font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-slate-900 dark:text-white">
              Find players, join games, and play your favourite sport without the WhatsApp hassle.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-600 dark:text-slate-400">
              Discover open cricket, football, badminton, and basketball games around DGU and Dehradun within minutes. Claim an open slot, match with reliable teammates, and show up ready to play.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={firebaseUser ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
              >
                {firebaseUser ? 'Open Match Feed' : 'Join PlayGrid Free'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Browse Upcoming Matches
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 sm:h-96 lg:h-full lg:min-h-[420px] dark:border-slate-800">
              <img
                src={HERO_IMAGE_PATH}
                alt="Evening floodlit turf football match in Dehradun with Himalayan foothills in the distance"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent"
              />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white">
                <div>
                  <p className="font-mono text-xs text-emerald-300">
                    DGU &amp; Dehradun 10 km Radius
                  </p>
                  <p className="mt-1 font-display text-lg font-bold">
                    Turf, Campus Courts &amp; Evening Runs
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-200">
                  6 Sports · Real-Time Slots
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 3-Metric Context Strip */}
        <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-800">
          <div className="bg-white p-6 dark:bg-slate-900">
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              01 · Open Access
            </p>
            <p className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Any Email or Google Account
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Campus students and Dehradun locals join seamlessly without domain locks.
            </p>
          </div>
          <div className="bg-white p-6 dark:bg-slate-900">
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              02 · Live Rosters
            </p>
            <p className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Zero Overbooking
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Transactional slot updates lock squads cleanly when capacity is reached.
            </p>
          </div>
          <div className="bg-white p-6 dark:bg-slate-900">
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              03 · Focused MVP
            </p>
            <p className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Player Matching First
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Built strictly to solve finding reliable teammates and filling evening games.
            </p>
          </div>
        </div>
      </section>

      {/* Live Preview of Upcoming Matches */}
      <section className="border-t border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Upcoming Local &amp; Campus Games
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Live match feed from Firestore. Sign in to claim a slot or host your own run.
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
            >
              View all matches
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8">
            {loading ? (
              <div className="grid gap-5 md:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-80 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800"
                  />
                ))}
              </div>
            ) : previewGames.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Be the first to host a match today
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
                  No open matches are listed right now. Create an account in seconds and post an evening cricket, football, or badminton run.
                </p>
                <Link
                  to={firebaseUser ? '/dashboard' : '/register'}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Host First Match
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-3">
                {previewGames.map((game) => (
                  <GameCard
                    key={game.gameId}
                    game={game}
                    currentUserId={firebaseUser?.uid}
                    onJoin={() => navigate('/dashboard')}
                    onLeave={() => navigate('/dashboard')}
                    onManage={() => navigate('/my-games')}
                    onGuestJoinClick={() => navigate('/login', { state: { from: '/dashboard' } })}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            From fragmented chats to full squads in three steps
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            No more scrolling through 200 unread WhatsApp messages to figure out who is actually showing up at 6 PM.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              01. Pick Your Sport &amp; Skill
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Set up your player profile with preferred sports, skill level, and when you are usually free to play around campus or city turfs.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              02. Join or Host in One Click
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Filter by Cricket, Football, Badminton, Basketball, Volleyball, or Table Tennis. Reserve a spot or post open slots for teammates to fill.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              03. Nudge Players &amp; Hit the Ground
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Need two more players? Browse the Player Directory and send an instant in-app invite so your match kicks off on time.
            </p>
          </div>
        </div>
      </section>

      {/* Dehradun Grounds */}
      <section
        id="dehradun-grounds"
        className="border-t border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-900/50"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
            Popular Dehradun &amp; DGU Spots
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Quick venue presets available when organizing any match.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DEHRADUN_VENUES.map((venue) => (
              <div
                key={venue}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900"
              >
                <MapPin className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {venue}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <span className="font-display text-base font-bold text-slate-900 dark:text-white">
              PlayGrid
            </span>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Community sports player-matching · Launching in Dehradun
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <Link to="/explore" className="hover:text-slate-900 dark:hover:text-white">
              Explore Games
            </Link>
            <Link to="/help" className="hover:text-slate-900 dark:hover:text-white">
              Help &amp; Support
            </Link>
            <Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-slate-900 dark:hover:text-white">
              Terms &amp; Conditions
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
