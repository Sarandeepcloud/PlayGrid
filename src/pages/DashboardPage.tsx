import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, ClipboardCheck, MailWarning, Plus, Sparkles } from 'lucide-react';
import type { Game, SkillLevel, SportType } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGames } from '../hooks/useGames';
import { joinGame, leaveGame } from '../services/gameService';
import { mapFirebaseError } from '../services/firebase';
import { formatGameDateTime, SKILL_LEVELS, SPORTS_LIST } from '../utils/validation';
import { AppShell } from '../components/AppShell';
import { GameFeedSection } from '../components/GameFeedSection';
import { CreateGameModal } from '../components/CreateGameModal';
import { PilotFeedbackModal } from '../components/PilotFeedbackModal';

export function DashboardPage() {
  const {
    firebaseUser,
    emailVerified,
    userProfile,
    isFirstGoogleLogin,
    clearFirstGoogleLogin,
    updateUserProfile,
    resendVerificationEmail,
    refreshAuthUser,
  } = useAuth();
  const { games, loading, error: gamesError } = useGames();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [busyGameId, setBusyGameId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  // Quick onboarding preferences state for first-time Google sign-in
  const [onboardingSports, setOnboardingSports] = useState<SportType[]>(
    userProfile?.preferredSports || ['Football', 'Cricket']
  );
  const [onboardingSkill, setOnboardingSkill] = useState<SkillLevel>(
    userProfile?.skillLevel || 'Intermediate'
  );
  const [onboardingAffiliation, setOnboardingAffiliation] = useState(
    userProfile?.affiliation || ''
  );
  const [savingOnboarding, setSavingOnboarding] = useState(false);

  const upcomingJoined = useMemo(() => {
    if (!userProfile) return [];
    return games.filter(
      (g) =>
        (g.status === 'open' || g.status === 'full') &&
        g.playerIds.includes(userProfile.uid)
    );
  }, [games, userProfile]);

  const nextMatch = upcomingJoined[0];

  const handleJoin = async (game: Game) => {
    if (!userProfile) return;
    setBusyGameId(game.gameId);
    try {
      await joinGame(game.gameId, {
        uid: userProfile.uid,
        fullName: userProfile.fullName,
      });
      showToast({
        type: 'success',
        title: `Joined "${game.title}"`,
        description: 'Slot reserved. Check My Games for schedule details.',
      });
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

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      showToast({ type: 'success', title: 'Verification email sent!' });
    } catch (err) {
      showToast({ type: 'error', title: 'Unable to send email', description: mapFirebaseError(err) });
    }
  };

  const handleCheckVerified = async () => {
    const ok = await refreshAuthUser();
    if (ok) {
      showToast({ type: 'success', title: 'Email verified!' });
    } else {
      showToast({ type: 'info', title: 'Not verified yet', description: 'Click the link in your email inbox first.' });
    }
  };

  const saveOnboarding = async () => {
    setSavingOnboarding(true);
    try {
      await updateUserProfile({
        preferredSports: onboardingSports.length > 0 ? onboardingSports : ['Football'],
        skillLevel: onboardingSkill,
        affiliation: onboardingAffiliation,
      });
      clearFirstGoogleLogin();
      showToast({ type: 'success', title: 'Player preferences saved' });
    } catch (err) {
      showToast({ type: 'error', title: 'Could not save preferences', description: mapFirebaseError(err) });
    } finally {
      setSavingOnboarding(false);
    }
  };

  const isPasswordUser = firebaseUser?.providerData.some((p) => p.providerId === 'password');

  return (
    <AppShell title="Dashboard">
      <div className="space-y-6">
        {/* Email Verification Reminder for unverified Email/Password users */}
        {isPasswordUser && !emailVerified && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-center gap-2.5">
              <MailWarning className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Please verify your email address (<strong>{firebaseUser?.email}</strong>) to secure your account.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResendVerification}
                className="rounded-lg border border-amber-400 px-3 py-1.5 text-xs font-semibold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900/50"
              >
                Resend Email
              </button>
              <button
                type="button"
                onClick={handleCheckVerified}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                I&apos;ve Verified
              </button>
            </div>
          </div>
        )}

        {/* First-time Google Sign-In Preferences Setup */}
        {isFirstGoogleLogin && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Complete your player card
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  Select the sports you play so teammates in Dehradun can invite you to matches.
                </p>
              </div>
              <button
                type="button"
                onClick={clearFirstGoogleLogin}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
              >
                Skip for now
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Preferred Sports
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SPORTS_LIST.map((sport) => {
                    const active = onboardingSports.includes(sport);
                    return (
                      <button
                        key={sport}
                        type="button"
                        onClick={() =>
                          setOnboardingSports((prev) =>
                            prev.includes(sport) ? prev.filter((s) => s !== sport) : [...prev, sport]
                          )
                        }
                        className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                          active
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {sport}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Skill Level
                </label>
                <select
                  value={onboardingSkill}
                  onChange={(e) => setOnboardingSkill(e.target.value as SkillLevel)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  College / Area (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g., DBS Global University"
                  value={onboardingAffiliation}
                  onChange={(e) => setOnboardingAffiliation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={savingOnboarding}
                onClick={saveOnboarding}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {savingOnboarding ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </div>
        )}

        {/* Welcome & Action Header */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 md:flex-row md:items-center dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {userProfile?.affiliation || 'Dehradun Player Network'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
              Ready to play, {userProfile?.fullName?.split(' ')[0] || 'Athlete'}?
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Join an open game below or organize your own match for this evening.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <ClipboardCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Pilot Survey
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingGame(null);
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Organize Match
            </button>
          </div>
        </div>

        {/* Quick Stats & Next Match Reminder */}
        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Games Joined</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {userProfile?.gamesPlayedCount ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Games Hosted</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {userProfile?.gamesHostedCount ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Primary Sport</p>
            <p className="mt-1.5 truncate font-display text-xl font-bold text-slate-900 dark:text-white">
              {userProfile?.preferredSports?.[0] || 'Football'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Next Match</p>
              <Calendar className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
            {nextMatch ? (
              <Link to="/my-games" className="mt-1.5 block">
                <p className="truncate text-sm font-bold text-slate-900 hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400">
                  {nextMatch.title}
                </p>
                <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {formatGameDateTime(nextMatch.dateTime).dateLabel} · {formatGameDateTime(nextMatch.dateTime).timeLabel}
                </p>
              </Link>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                No upcoming games yet. Join one below.
              </p>
            )}
          </div>
        </div>

        {/* Live Game Feed */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Live Match Discovery Feed
            </h2>
            <button
              type="button"
              onClick={() => navigate('/players')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Find Teammates
            </button>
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
            onCreateClick={() => {
              setEditingGame(null);
              setCreateOpen(true);
            }}
          />
        </div>
      </div>

      <CreateGameModal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setEditingGame(null);
        }}
        editingGame={editingGame}
      />

      <PilotFeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />
    </AppShell>
  );
}
