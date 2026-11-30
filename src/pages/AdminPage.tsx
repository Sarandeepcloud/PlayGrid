import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, PlusCircle, RefreshCw, Shield, UserCheck, UserX, XCircle } from 'lucide-react';
import type { Game, PilotFeedback, UserProfile } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGames } from '../hooks/useGames';
import {
  cancelGame,
  fetchAllPilotFeedbackAdmin,
  fetchAllUsersAdmin,
  seedSampleDehradunGames,
  updateUserRoleAndStatusAdmin,
} from '../services/gameService';
import { mapFirebaseError } from '../services/firebase';
import { formatGameDateTime } from '../utils/validation';
import { AppShell } from '../components/AppShell';

export function AdminPage() {
  const { userProfile } = useAuth();
  const { games } = useGames();
  const { showToast } = useToast();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [feedbacks, setFeedbacks] = useState<PilotFeedback[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoadingAdminData(true);
    try {
      const [usersData, feedbackData] = await Promise.all([
        fetchAllUsersAdmin(),
        fetchAllPilotFeedbackAdmin(),
      ]);
      setUsers(usersData);
      setFeedbacks(feedbackData);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Unable to load admin records',
        description: mapFirebaseError(err),
      });
    } finally {
      setLoadingAdminData(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const metrics = useMemo(() => {
    const activeGames = games.filter((g) => g.status === 'open' || g.status === 'full').length;
    const totalJoins = games.reduce((sum, g) => sum + g.currentPlayersCount, 0);
    const wtpCount = feedbacks.filter((f) => f.willingToPay40INR).length;
    const wtpPercent = feedbacks.length > 0 ? Math.round((wtpCount / feedbacks.length) * 100) : 0;
    const timeSavedCount = feedbacks.filter((f) => f.savedTimeOverWhatsApp).length;
    const timeSavedPercent =
      feedbacks.length > 0 ? Math.round((timeSavedCount / feedbacks.length) * 100) : 0;

    return {
      totalUsers: users.length,
      activeGames,
      totalJoins,
      wtpPercent,
      timeSavedPercent,
    };
  }, [users, games, feedbacks]);

  const handleToggleStatus = async (target: UserProfile) => {
    if (!userProfile || target.uid === userProfile.uid) return;
    setBusyUid(target.uid);
    const nextStatus = target.status === 'active' ? 'deactivated' : 'active';
    try {
      await updateUserRoleAndStatusAdmin(target.uid, userProfile.uid, { status: nextStatus });
      setUsers((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, status: nextStatus } : u))
      );
      showToast({ type: 'success', title: `${target.fullName} is now ${nextStatus}` });
    } catch (err) {
      showToast({ type: 'error', title: 'Update failed', description: mapFirebaseError(err) });
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleRole = async (target: UserProfile) => {
    if (!userProfile || target.uid === userProfile.uid) return;
    setBusyUid(target.uid);
    const nextRole = target.role === 'admin' ? 'player' : 'admin';
    try {
      await updateUserRoleAndStatusAdmin(target.uid, userProfile.uid, { role: nextRole });
      setUsers((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, role: nextRole } : u))
      );
      showToast({ type: 'success', title: `${target.fullName} role changed to ${nextRole}` });
    } catch (err) {
      showToast({ type: 'error', title: 'Role update failed', description: mapFirebaseError(err) });
    } finally {
      setBusyUid(null);
    }
  };

  const handleCancelGameAdmin = async (game: Game) => {
    if (!userProfile) return;
    try {
      await cancelGame(game, { uid: userProfile.uid, fullName: userProfile.fullName });
      showToast({ type: 'info', title: `Cancelled "${game.title}"` });
    } catch (err) {
      showToast({ type: 'error', title: 'Action failed', description: mapFirebaseError(err) });
    }
  };

  const handleSeedGames = async () => {
    if (!userProfile) return;
    setSeeding(true);
    try {
      const count = await seedSampleDehradunGames({
        uid: userProfile.uid,
        fullName: userProfile.fullName,
        photoURL: userProfile.photoURL,
      });
      showToast({
        type: 'success',
        title: `Created ${count} Dehradun starter matches`,
      });
    } catch (err) {
      showToast({ type: 'error', title: 'Seeding failed', description: mapFirebaseError(err) });
    } finally {
      setSeeding(false);
    }
  };

  const handleExportFeedbackCsv = () => {
    const headers = [
      'id',
      'userId',
      'userName',
      'gameId',
      'rating',
      'savedTimeOverWhatsApp',
      'wouldUseAgain',
      'willingToPay40INR',
      'comments',
    ];
    const rows = feedbacks.map((f) =>
      [
        f.id,
        f.userId,
        f.userName || '',
        f.gameId || '',
        f.rating,
        f.savedTimeOverWhatsApp,
        f.wouldUseAgain,
        f.willingToPay40INR,
        `"${(f.comments || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `playgrid_pilot_feedback_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell title="Admin & Pilot Analytics">
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Founder Moderation &amp; MVP Metrics
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Manage users, moderate matches, and export Dehradun pilot validation surveys.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedGames}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <PlusCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              {seeding ? 'Populating...' : 'Populate Dehradun Matches'}
            </button>
            <button
              type="button"
              onClick={handleExportFeedbackCsv}
              disabled={feedbacks.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Pilot CSV ({feedbacks.length})
            </button>
            <button
              type="button"
              onClick={loadAdminData}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Refresh admin data"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Registered Users</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {metrics.totalUsers}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Games</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {metrics.activeGames}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Player Joins</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {metrics.totalJoins}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Willing to Pay ₹40</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {metrics.wtpPercent}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Saved Time vs WhatsApp</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {metrics.timeSavedPercent}%
            </p>
          </div>
        </div>

        {/* User Management Table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              User Accounts ({users.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Player</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Affiliation</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loadingAdminData ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                      Loading users...
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = u.uid === userProfile?.uid;
                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                          {u.fullName}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">
                          {u.email}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {u.affiliation || '—'}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          <span
                            className={
                              u.role === 'admin'
                                ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-600 dark:text-slate-400'
                            }
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono">
                          <span
                            className={
                              u.status === 'active'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {!isSelf && (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyUid === u.uid}
                                onClick={() => handleToggleRole(u)}
                                className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                <Shield className="h-3 w-3" />
                                {u.role === 'admin' ? 'Demote' : 'Make Admin'}
                              </button>
                              <button
                                type="button"
                                disabled={busyUid === u.uid}
                                onClick={() => handleToggleStatus(u)}
                                className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-semibold ${
                                  u.status === 'active'
                                    ? 'border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400'
                                    : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/60 dark:text-emerald-400'
                                }`}
                              >
                                {u.status === 'active' ? (
                                  <>
                                    <UserX className="h-3 w-3" />
                                    Deactivate
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="h-3 w-3" />
                                    Activate
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Game Moderation Table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Game Moderation ({games.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Match</th>
                  <th className="px-4 py-3 font-semibold">Host</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold">Slots</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {games.map((g) => {
                  const { dateLabel, timeLabel } = formatGameDateTime(g.dateTime);
                  return (
                    <tr key={g.gameId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{g.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {g.sport} · {g.location}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{g.hostName}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {dateLabel} {timeLabel}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {g.currentPlayersCount}/{g.maxPlayers}
                      </td>
                      <td className="px-4 py-3 font-mono">{g.status}</td>
                      <td className="px-4 py-3 text-right">
                        {(g.status === 'open' || g.status === 'full') && (
                          <button
                            type="button"
                            onClick={() => handleCancelGameAdmin(g)}
                            className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400"
                          >
                            <XCircle className="h-3 w-3" />
                            Cancel Match
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
