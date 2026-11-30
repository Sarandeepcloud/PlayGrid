import { useState } from 'react';
import type { SportType } from '../types';
import { SPORT_IMAGES } from '../utils/validation';

interface SportVisualProps {
  sport: SportType;
  className?: string;
}

export function SportVisual({ sport, className = 'h-40 w-full' }: SportVisualProps) {
  const imageSrc = SPORT_IMAGES[sport];
  const [imgError, setImgError] = useState(false);

  if (imageSrc && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
        <img
          src={imageSrc}
          alt={`${sport} match venue`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent"
        />
      </div>
    );
  }

  // Bespoke athletic court vector visual for Volleyball, Table Tennis, or fallback
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 ${className}`}
    >
      <svg
        viewBox="0 0 320 180"
        className="h-full w-full opacity-35"
        fill="none"
        aria-hidden="true"
      >
        <rect x="24" y="20" width="272" height="140" stroke="currentColor" strokeWidth="1.5" className="text-emerald-400" />
        <line x1="160" y1="20" x2="160" y2="160" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" className="text-emerald-300" />
        <circle cx="160" cy="90" r="28" stroke="currentColor" strokeWidth="1.5" className="text-emerald-400" />
        <rect x="24" y="55" width="38" height="70" stroke="currentColor" strokeWidth="1.2" className="text-slate-300" />
        <rect x="258" y="55" width="38" height="70" stroke="currentColor" strokeWidth="1.2" className="text-slate-300" />
      </svg>
      <span className="absolute bottom-3 left-4 font-display text-sm font-semibold tracking-wide text-white/90">
        {sport} Court
      </span>
    </div>
  );
}
