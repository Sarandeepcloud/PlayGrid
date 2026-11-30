import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

function PublicInfoLayout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="font-display text-lg font-bold text-slate-900 dark:text-white">
            PlayGrid
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            {title}
          </h1>
          <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

export function HelpPage() {
  return (
    <PublicInfoLayout title="Help & Support">
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Who can join PlayGrid?
        </h2>
        <p className="mt-1">
          PlayGrid is open to everyone — university students (including DGU campuses) and local amateur sports players across Dehradun. You can sign in using any Google account (@gmail.com or custom domain) or register with any valid email address.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          How does slot reservation work?
        </h2>
        <p className="mt-1">
          Clicking &ldquo;Join Game&rdquo; atomically claims an open slot in real time. Once a match reaches its maximum player count, it automatically flips to &ldquo;Squad Full&rdquo; so grounds are never overbooked.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Does PlayGrid handle venue payments or court bookings?
        </h2>
        <p className="mt-1">
          No. The PlayGrid MVP focuses strictly on player matching, game scheduling, and teammate coordination. Any ground fee split noted by the host is settled directly among players at the venue.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Need account assistance?
        </h2>
        <p className="mt-1">
          You can update your preferred sports, change your password, or permanently delete your account anytime under Profile &amp; Settings.
        </p>
      </section>
    </PublicInfoLayout>
  );
}

export function PrivacyPage() {
  return (
    <PublicInfoLayout title="Privacy Policy">
      <p>
        Effective Date: November 2026. PlayGrid collects only the account details required to match you with local sports partners and keep match rosters accurate.
      </p>
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          1. Data We Store
        </h2>
        <p className="mt-1">
          Your private account record (email address, authentication method, and notification preferences) is stored securely in Firebase Authentication and isolated in Firestore so other players cannot access your email address.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          2. Community Directory Visibility
        </h2>
        <p className="mt-1">
          Only your display name, avatar, optional college/area tag, preferred sports, skill level, and availability appear in the authenticated Player Directory so teammates can invite you to matches.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          3. Account &amp; Data Deletion
        </h2>
        <p className="mt-1">
          You can permanently delete your profile and authentication credentials at any time from Profile &amp; Settings.
        </p>
      </section>
    </PublicInfoLayout>
  );
}

export function TermsPage() {
  return (
    <PublicInfoLayout title="Terms & Conditions">
      <p>
        By creating a PlayGrid account, you agree to participate respectfully in community and campus sports matches.
      </p>
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          1. Fair Play &amp; Attendance
        </h2>
        <p className="mt-1">
          If you claim a slot in a game and cannot attend, please use &ldquo;Leave Game&rdquo; early so another player can take your spot.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          2. Host Responsibility
        </h2>
        <p className="mt-1">
          Match hosts are responsible for accurate ground locations, start times, and timely cancellation notices if weather or turf availability changes.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          3. Safety Disclaimer
        </h2>
        <p className="mt-1">
          Sports activities carry inherent physical risk. Participants play voluntarily at their own discretion and should follow venue safety rules.
        </p>
      </section>
    </PublicInfoLayout>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center dark:bg-slate-950">
      <p className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
        Out of bounds — page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
        The court or page you are looking for doesn&apos;t exist or has moved.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          to="/"
          className="rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          Back to Home
        </Link>
        <Link
          to="/explore"
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Explore Games
        </Link>
      </div>
    </div>
  );
}
