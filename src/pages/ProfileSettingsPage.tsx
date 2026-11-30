import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, KeyRound, MailWarning, Trash2 } from 'lucide-react';
import type { AvailabilityOption, SkillLevel, SportType } from '../types';
import {
  AVAILABILITY_OPTIONS,
  FIELD_LIMITS,
  SKILL_LEVELS,
  SPORTS_LIST,
  validateAvatarFile,
} from '../utils/validation';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { uploadUserAvatar } from '../services/gameService';
import { mapFirebaseError } from '../services/firebase';
import { AppShell } from '../components/AppShell';

export function ProfileSettingsPage() {
  const {
    firebaseUser,
    emailVerified,
    userProfile,
    updateUserProfile,
    resendVerificationEmail,
    refreshAuthUser,
    changeUserPassword,
    deleteUserAccount,
  } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(userProfile?.fullName || '');
  const [affiliation, setAffiliation] = useState(userProfile?.affiliation || '');
  const [bio, setBio] = useState(userProfile?.bio || '');
  const [availability, setAvailability] = useState<AvailabilityOption>(
    userProfile?.availability || 'Evenings'
  );
  const [preferredSports, setPreferredSports] = useState<SportType[]>(
    userProfile?.preferredSports || ['Football']
  );
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(
    userProfile?.skillLevel || 'Intermediate'
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    userProfile?.preferences?.notifications ?? true
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  // Account deletion modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (!userProfile) return;
    setFullName(userProfile.fullName || '');
    setAffiliation(userProfile.affiliation || '');
    setBio(userProfile.bio || '');
    setAvailability(userProfile.availability || 'Evenings');
    setPreferredSports(userProfile.preferredSports || ['Football']);
    setSkillLevel(userProfile.skillLevel || 'Intermediate');
    setNotificationsEnabled(userProfile.preferences?.notifications ?? true);
  }, [userProfile]);

  const isPasswordAccount = Boolean(
    firebaseUser?.providerData.some((p) => p.providerId === 'password')
  );

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userProfile) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      showToast({ type: 'error', title: 'Invalid file', description: validationError });
      return;
    }

    setUploadingAvatar(true);
    try {
      const url = await uploadUserAvatar(userProfile.uid, file);
      await updateUserProfile({ photoURL: url });
      showToast({ type: 'success', title: 'Profile photo updated' });
    } catch (err) {
      showToast({ type: 'error', title: 'Avatar upload failed', description: mapFirebaseError(err) });
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < FIELD_LIMITS.FULL_NAME_MIN) {
      showToast({ type: 'error', title: 'Name must be at least 2 characters' });
      return;
    }
    if (preferredSports.length === 0) {
      showToast({ type: 'error', title: 'Select at least one sport' });
      return;
    }

    setSavingProfile(true);
    try {
      await updateUserProfile({
        fullName,
        affiliation,
        bio,
        availability,
        preferredSports,
        skillLevel,
        preferences: {
          notifications: notificationsEnabled,
          theme,
        },
      });
      showToast({ type: 'success', title: 'Profile settings saved' });
    } catch (err) {
      showToast({ type: 'error', title: 'Save failed', description: mapFirebaseError(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeSwitch = async (nextTheme: 'light' | 'dark') => {
    setTheme(nextTheme);
    if (userProfile) {
      try {
        await updateUserProfile({
          preferences: {
            notifications: notificationsEnabled,
            theme: nextTheme,
          },
        });
      } catch {
        // Local theme already applied
      }
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast({ type: 'error', title: 'New password must be at least 6 characters' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast({ type: 'error', title: 'New passwords do not match' });
      return;
    }
    setChangingPassword(true);
    try {
      await changeUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast({ type: 'success', title: 'Password updated successfully' });
    } catch (err) {
      showToast({ type: 'error', title: 'Password update failed', description: mapFirebaseError(err) });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeletingAccount(true);
    try {
      await deleteUserAccount(isPasswordAccount ? deletePassword : undefined);
      showToast({ type: 'info', title: 'Your PlayGrid account has been deleted.' });
      navigate('/', { replace: true });
    } catch (err) {
      showToast({ type: 'error', title: 'Account deletion failed', description: mapFirebaseError(err) });
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <AppShell title="Profile & Settings">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Profile Header & Avatar Upload */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              {userProfile?.photoURL ? (
                <img
                  src={userProfile.photoURL}
                  alt={userProfile.fullName}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 font-display text-2xl font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {userProfile?.fullName?.charAt(0).toUpperCase() || 'P'}
                </div>
              )}

              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {userProfile?.fullName}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {userProfile?.email}
                </p>
                <div className="mt-1 flex items-center gap-2 text-xs">
                  {emailVerified ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Email Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                      <MailWarning className="h-3.5 w-3.5" />
                      Unverified Email
                    </span>
                  )}
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    Role: {userProfile?.role}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                <Camera className="h-4 w-4" />
                <span>{uploadingAvatar ? 'Uploading...' : 'Upload Avatar'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingAvatar}
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>

              {!emailVerified && (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await resendVerificationEmail();
                        showToast({ type: 'success', title: 'Verification email sent' });
                      } catch (err) {
                        showToast({ type: 'error', title: 'Failed', description: mapFirebaseError(err) });
                      }
                    }}
                    className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                  >
                    Resend Verification
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await refreshAuthUser();
                      showToast({
                        type: ok ? 'success' : 'info',
                        title: ok ? 'Email verified!' : 'Still pending verification',
                      });
                    }}
                    className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    Refresh Status
                  </button>
                </>
              )}
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Accepted avatar formats: JPEG, PNG, or WebP up to 2 MB.
          </p>
        </section>

        {/* Player Profile Form */}
        <form
          onSubmit={handleProfileSave}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Player Profile &amp; Preferences
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.FULL_NAME_MAX}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                College / Community / Area Tag
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.AFFILIATION_MAX}
                placeholder="e.g., DBS Global University or Rajpur Road"
                value={affiliation}
                onChange={(e) => setAffiliation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Skill Level
              </label>
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                Typical Availability
              </label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as AvailabilityOption)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Preferred Sports
            </span>
            <div className="flex flex-wrap gap-2">
              {SPORTS_LIST.map((sport) => {
                const selected = preferredSports.includes(sport);
                return (
                  <button
                    key={sport}
                    type="button"
                    onClick={() =>
                      setPreferredSports((prev) =>
                        prev.includes(sport) ? prev.filter((s) => s !== sport) : [...prev, sport]
                      )
                    }
                    className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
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
              Player Bio (positions, play style)
            </label>
            <textarea
              rows={3}
              maxLength={FIELD_LIMITS.BIO_MAX}
              placeholder="e.g., Right-arm medium pacer and 7v7 midfielder. Available after 5 PM."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
            <label className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm dark:border-slate-800">
              <span className="font-medium text-slate-800 dark:text-slate-200">
                In-App Match Invites &amp; Alerts
              </span>
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
            </label>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5 dark:border-slate-800">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Appearance
              </span>
              <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => handleThemeSwitch('light')}
                  className={`rounded px-2.5 py-1 text-xs font-semibold ${
                    theme === 'light'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => handleThemeSwitch('dark')}
                  className={`rounded px-2.5 py-1 text-xs font-semibold ${
                    theme === 'dark'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Dark
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>

        {/* Change Password (Email/Password users only) */}
        {isPasswordAccount && (
          <form
            onSubmit={handlePasswordChange}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-500" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Change Password
              </h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <input
                type="password"
                required
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <input
                type="password"
                required
                placeholder="New password (min 6)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <input
                type="password"
                required
                placeholder="Confirm new password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={changingPassword}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {changingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}

        {/* Account Deletion */}
        <section className="rounded-xl border border-red-200 bg-red-50/40 p-6 dark:border-red-900/60 dark:bg-red-950/20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-base font-bold text-red-700 dark:text-red-400">
                Delete Account
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Permanently delete your PlayGrid profile and authentication record. This action cannot be undone.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Account
            </button>
          </div>
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleDeleteAccount}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Confirm Account Deletion
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {isPasswordAccount
                ? 'Enter your current password to re-authenticate and permanently remove your account.'
                : 'You will be asked to confirm via Google sign-in before your account is permanently removed.'}
            </p>

            {isPasswordAccount && (
              <input
                type="password"
                required
                placeholder="Current password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deletingAccount}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deletingAccount ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
