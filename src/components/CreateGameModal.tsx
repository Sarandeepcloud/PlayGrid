import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Game, SkillLevel, SportType, TimeWindow } from '../types';
import {
  DEHRADUN_VENUES,
  deriveTimeWindow,
  FIELD_LIMITS,
  isSafeHttpUrl,
  SKILL_LEVELS,
  SPORTS_LIST,
  TIME_WINDOWS,
} from '../utils/validation';
import { createGame, updateGameDetails } from '../services/gameService';
import { mapFirebaseError } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface CreateGameModalProps {
  open: boolean;
  onClose: () => void;
  editingGame?: Game | null;
  onSaved?: (gameId: string) => void;
}

function defaultDateTimeLocal(): string {
  const d = new Date(Date.now() + 24 * 3600 * 1000);
  d.setMinutes(0, 0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function CreateGameModal({
  open,
  onClose,
  editingGame,
  onSaved,
}: CreateGameModalProps) {
  const { userProfile } = useAuth();
  const { showToast } = useToast();

  const [sport, setSport] = useState<SportType>('Football');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState(DEHRADUN_VENUES[0]);
  const [dateTime, setDateTime] = useState(defaultDateTimeLocal());
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('Evenings');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('Intermediate');
  const [convenienceFeeNote, setConvenienceFeeNote] = useState('₹40 per player turf split');
  const [whatsappLink, setWhatsappLink] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingGame) {
      setSport(editingGame.sport);
      setTitle(editingGame.title);
      setLocation(editingGame.location);
      setDateTime(editingGame.dateTime);
      setTimeWindow(editingGame.timeWindow);
      setDurationMinutes(editingGame.durationMinutes);
      setMaxPlayers(editingGame.maxPlayers);
      setSkillLevel(editingGame.skillLevel);
      setConvenienceFeeNote(editingGame.convenienceFeeNote || '');
      setWhatsappLink(editingGame.whatsappLink || '');
      setNotes(editingGame.notes || '');
    } else {
      const initialDt = defaultDateTimeLocal();
      setSport(userProfile?.preferredSports?.[0] || 'Football');
      setTitle('');
      setLocation(DEHRADUN_VENUES[0]);
      setDateTime(initialDt);
      setTimeWindow(deriveTimeWindow(initialDt));
      setDurationMinutes(60);
      setMaxPlayers(10);
      setSkillLevel(userProfile?.skillLevel || 'Intermediate');
      setConvenienceFeeNote('₹40 per player coordination');
      setWhatsappLink('');
      setNotes('');
    }
  }, [open, editingGame, userProfile]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setError('');

    if (title.trim().length < FIELD_LIMITS.GAME_TITLE_MIN) {
      setError('Please enter a match title of at least 3 characters.');
      return;
    }
    if (location.trim().length < FIELD_LIMITS.LOCATION_MIN) {
      setError('Please enter a valid ground or court location.');
      return;
    }
    if (!dateTime) {
      setError('Please select a date and start time.');
      return;
    }
    if (whatsappLink.trim() && !isSafeHttpUrl(whatsappLink)) {
      setError('Coordination link must be a valid https:// or http:// URL.');
      return;
    }
    if (editingGame && maxPlayers < editingGame.currentPlayersCount) {
      setError(`Max players cannot be lower than current joined count (${editingGame.currentPlayersCount}).`);
      return;
    }

    setSubmitting(true);
    try {
      if (editingGame) {
        await updateGameDetails(
          editingGame.gameId,
          {
            sport,
            title,
            location,
            dateTime,
            timeWindow,
            durationMinutes,
            maxPlayers,
            skillLevel,
            convenienceFeeNote,
            whatsappLink,
            notes,
          },
          editingGame.currentPlayersCount
        );
        showToast({ type: 'success', title: 'Match updated' });
        onSaved?.(editingGame.gameId);
      } else {
        const newId = await createGame(
          {
            sport,
            title,
            location,
            dateTime,
            timeWindow,
            durationMinutes,
            maxPlayers,
            skillLevel,
            convenienceFeeNote,
            whatsappLink,
            notes,
          },
          {
            uid: userProfile.uid,
            fullName: userProfile.fullName,
            photoURL: userProfile.photoURL,
          }
        );
        showToast({
          type: 'success',
          title: 'Match published',
          description: 'Players nearby can now join your game.',
        });
        onSaved?.(newId);
      }
      onClose();
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2
              id="game-modal-title"
              className="font-display text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              {editingGame ? 'Edit Match Details' : 'Organize a Match'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Set your sport, Dehradun ground, and open player slots.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Sport
              </label>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value as SportType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {SPORTS_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Skill Level
              </label>
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Match Title
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.GAME_TITLE_MAX}
              placeholder="e.g., Evening 6v6 Turf Football at Rajpur Road"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Ground / Venue Location
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.LOCATION_MAX}
              placeholder="Enter campus ground or local Dehradun turf"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DEHRADUN_VENUES.slice(0, 4).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLocation(preset)}
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    location === preset
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset.split(',')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Date &amp; Start Time
              </label>
              <input
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => {
                  setDateTime(e.target.value);
                  setTimeWindow(deriveTimeWindow(e.target.value));
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Time Window
              </label>
              <select
                value={timeWindow}
                onChange={(e) => setTimeWindow(e.target.value as TimeWindow)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {TIME_WINDOWS.map((tw) => (
                  <option key={tw} value={tw}>
                    {tw}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Duration (minutes)
              </label>
              <input
                type="number"
                min={FIELD_LIMITS.MIN_DURATION}
                max={FIELD_LIMITS.MAX_DURATION}
                step={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Total Players Needed (including you)
              </label>
              <input
                type="number"
                min={editingGame ? Math.max(2, editingGame.currentPlayersCount) : 2}
                max={FIELD_LIMITS.MAX_PLAYERS}
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Optional Split / Convenience Fee Note
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.FEE_NOTE_MAX}
                placeholder="e.g., ₹40 per player turf split"
                value={convenienceFeeNote}
                onChange={(e) => setConvenienceFeeNote(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Optional WhatsApp Group Link
              </label>
              <input
                type="url"
                maxLength={FIELD_LIMITS.WHATSAPP_LINK_MAX}
                placeholder="https://chat.whatsapp.com/..."
                value={whatsappLink}
                onChange={(e) => setWhatsappLink(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Match Notes (Equipment, Footwear, Rules)
            </label>
            <textarea
              rows={3}
              maxLength={FIELD_LIMITS.NOTES_MAX}
              placeholder="Bring non-marking court shoes, water bottle, or extra bibs..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? editingGame
                  ? 'Saving...'
                  : 'Publishing...'
                : editingGame
                  ? 'Save Changes'
                  : 'Publish Match'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
