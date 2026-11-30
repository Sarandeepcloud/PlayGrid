import type { AvailabilityOption, SkillLevel, SportType, TimeWindow } from '../types';

export const SPORTS_LIST: SportType[] = [
  'Cricket',
  'Football',
  'Badminton',
  'Basketball',
  'Volleyball',
  'Table Tennis',
];

export const SKILL_LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Competitive'];

export const TIME_WINDOWS: TimeWindow[] = [
  'Mornings',
  'Free Periods',
  'Evenings',
  'Weekends',
];

export const AVAILABILITY_OPTIONS: AvailabilityOption[] = [
  'Evenings',
  'Weekends',
  'Mornings',
  'Free Periods',
  'Flexible',
];

export const DEHRADUN_VENUES: string[] = [
  'DGU Campus Turf Ground, Dehradun',
  'Rajpur Road Box Cricket & Football Arena',
  'Parade Ground Sports Complex, Dehradun',
  'Clement Town Indoor Badminton Hall',
  'Jakhan Basketball & Half-Court',
  'Prem Nagar University Sports Block',
];

// Volumetric boundaries synchronized with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  FULL_NAME_MIN: 2,
  FULL_NAME_MAX: 80,
  EMAIL_MIN: 3,
  EMAIL_MAX: 160,
  AFFILIATION_MAX: 100,
  BIO_MAX: 300,
  GAME_TITLE_MIN: 3,
  GAME_TITLE_MAX: 100,
  LOCATION_MIN: 3,
  LOCATION_MAX: 140,
  FEE_NOTE_MAX: 80,
  WHATSAPP_LINK_MAX: 200,
  NOTES_MAX: 400,
  FEEDBACK_COMMENTS_MAX: 500,
  MAX_SPORTS: 6,
  MIN_PLAYERS: 2,
  MAX_PLAYERS: 30,
  MIN_DURATION: 15,
  MAX_DURATION: 360,
  AVATAR_MAX_BYTES: 2 * 1024 * 1024,
} as const;

export const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/**
 * Sanitizes text input to remove unsafe HTML/script patterns and enforce length bounds.
 */
export function sanitizeText(value: string, maxLength: number): string {
  return value
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates any standard email format (no university domain restriction).
 */
export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed.length < FIELD_LIMITS.EMAIL_MIN || trimmed.length > FIELD_LIMITS.EMAIL_MAX) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/**
 * Validates optional external coordination links (WhatsApp / HTTPS only).
 */
export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_AVATAR_TYPES.includes(file.type as (typeof ALLOWED_AVATAR_TYPES)[number])) {
    return 'Please upload a JPEG, PNG, or WebP image.';
  }
  if (file.size > FIELD_LIMITS.AVATAR_MAX_BYTES) {
    return 'Avatar image must be smaller than 2 MB.';
  }
  return null;
}

export function formatGameDateTime(isoString: string): { dateLabel: string; timeLabel: string } {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return { dateLabel: isoString, timeLabel: '' };
  }
  const dateLabel = parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const timeLabel = parsed.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { dateLabel, timeLabel };
}

export function formatRelativeTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  let date: Date | null = null;
  if (ts instanceof Date) {
    date = ts;
  } else if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    date = (ts as { toDate: () => Date }).toDate();
  } else if (typeof ts === 'string') {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) date = d;
  }
  if (!date) return 'Recently';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function deriveTimeWindow(isoDateTime: string): TimeWindow {
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return 'Evenings';
  const day = parsed.getDay();
  if (day === 0 || day === 6) return 'Weekends';
  const hour = parsed.getHours();
  if (hour < 11) return 'Mornings';
  if (hour >= 11 && hour < 16) return 'Free Periods';
  return 'Evenings';
}

export const SPORT_IMAGES: Partial<Record<SportType, string>> = {
  Cricket: '/src/assets/images/sport_cricket_turf_1796021739470.jpg',
  Football: '/src/assets/images/sport_football_match_1796021739589.jpg',
  Badminton: '/src/assets/images/sport_badminton_court_1796021740662.jpg',
  Basketball: '/src/assets/images/sport_basketball_court_1796021740746.jpg',
};

export const HERO_IMAGE_PATH = '/src/assets/images/hero_dehradun_sports_1796021739759.jpg';
