import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { FIELD_LIMITS } from '../utils/validation';
import { submitPilotFeedback } from '../services/gameService';
import { mapFirebaseError } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface PilotFeedbackModalProps {
  open: boolean;
  onClose: () => void;
  gameId?: string;
  gameTitle?: string;
}

export function PilotFeedbackModal({
  open,
  onClose,
  gameId,
  gameTitle,
}: PilotFeedbackModalProps) {
  const { userProfile } = useAuth();
  const { showToast } = useToast();

  const [savedTime, setSavedTime] = useState(true);
  const [wouldUseAgain, setWouldUseAgain] = useState(true);
  const [willingToPay, setWillingToPay] = useState(true);
  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setError('');
    setSubmitting(true);
    try {
      await submitPilotFeedback(
        {
          gameId: gameId || 'general',
          savedTimeOverWhatsApp: savedTime,
          rating,
          wouldUseAgain,
          willingToPay40INR: willingToPay,
          comments,
        },
        { uid: userProfile.uid, fullName: userProfile.fullName }
      );
      showToast({
        type: 'success',
        title: 'Thank you for your pilot feedback!',
        description: 'Your input helps shape PlayGrid in Dehradun.',
      });
      setComments('');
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
      aria-labelledby="pilot-feedback-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2
              id="pilot-feedback-title"
              className="font-display text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              Dehradun Pilot Survey
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {gameTitle
                ? `Quick 20-second check-in after "${gameTitle}"`
                : 'Help us measure if PlayGrid beats fragmented WhatsApp groups.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close survey"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              1. Did PlayGrid save time compared to coordinating in WhatsApp groups?
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSavedTime(true)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  savedTime
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Yes, much faster
              </button>
              <button
                type="button"
                onClick={() => setSavedTime(false)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  !savedTime
                    ? 'border-slate-900 bg-slate-100 text-slate-900 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                About the same / No
              </button>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              2. Would you use PlayGrid again for your next game?
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWouldUseAgain(true)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  wouldUseAgain
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Yes, definitely
              </button>
              <button
                type="button"
                onClick={() => setWouldUseAgain(false)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  !wouldUseAgain
                    ? 'border-slate-900 bg-slate-100 text-slate-900 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Probably not
              </button>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              3. Would you pay a small ₹40 convenience fee for guaranteed match coordination?
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWillingToPay(true)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  willingToPay
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Yes (₹40 is fair)
              </button>
              <button
                type="button"
                onClick={() => setWillingToPay(false)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  !willingToPay
                    ? 'border-slate-900 bg-slate-100 text-slate-900 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Prefer free only
              </button>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Overall Experience Rating
            </p>
            <div className="mt-2 flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="rounded-md p-1.5 transition-transform hover:scale-110"
                  aria-label={`Rate ${star} out of 5`}
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {rating}/5
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Additional Suggestions (optional)
            </label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.FEEDBACK_COMMENTS_MAX}
              placeholder="Which ground or feature should we prioritize next in Dehradun?"
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
