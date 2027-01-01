import { AppLanguageCode } from '../types/media';

export function tr(lang: AppLanguageCode, en: string, hi: string): string {
  return lang === 'hi_latn' ? hi : en;
}

export function formatRating(rating: number): string {
  if (!Number.isFinite(rating) || rating <= 0) return 'NR';
  return rating.toFixed(1);
}

export function formatKindLabel(kind: string): string {
  if (kind === 'anime') return 'ANIME';
  if (kind === 'tv') return 'TV';
  return 'MOVIE';
}

export function formatLanguageShort(code: string): string {
  const c = (code || '').toLowerCase();
  if (c === 'hi') return 'HI';
  if (c === 'en') return 'EN';
  if (c === 'ja') return 'JA';
  if (c === 'ta') return 'TA';
  if (c === 'te') return 'TE';
  if (c === 'ko') return 'KO';
  if (c === 'multi') return 'MULTI';
  return c ? c.toUpperCase() : 'AUTO';
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const parsed = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateCompact(dateStr: string): string {
  if (!dateStr) return '';
  const parsed = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function evaluateMovieReleaseState(
  rawDate: string | undefined | null,
  status?: string,
  nowMs = Date.now()
): {
  isReleased: boolean;
  isInCinemasOnly: boolean;
  releaseYear: string;
  releaseTimestampMs: number;
} {
  const cleanDate = (rawDate || '').trim();
  const year = cleanDate.length >= 4 ? cleanDate.slice(0, 4) : '';
  const normalizedStatus = (status || '').toLowerCase();

  const parsedTs = cleanDate
    ? new Date(cleanDate + (cleanDate.length === 10 ? 'T00:00:00' : '')).getTime()
    : Number.NaN;
  const releaseTimestampMs = Number.isNaN(parsedTs) ? 0 : parsedTs;

  if (
    normalizedStatus === 'in production' ||
    normalizedStatus === 'post production' ||
    normalizedStatus === 'planned'
  ) {
    if (releaseTimestampMs > 0 && nowMs >= releaseTimestampMs) {
      return { isReleased: true, isInCinemasOnly: false, releaseYear: year, releaseTimestampMs };
    }
    return { isReleased: false, isInCinemasOnly: false, releaseYear: year, releaseTimestampMs };
  }

  if (!cleanDate || releaseTimestampMs === 0) {
    return { isReleased: true, isInCinemasOnly: false, releaseYear: year, releaseTimestampMs: 0 };
  }

  if (releaseTimestampMs > nowMs) {
    return { isReleased: false, isInCinemasOnly: false, releaseYear: year, releaseTimestampMs };
  }

  return { isReleased: true, isInCinemasOnly: false, releaseYear: year, releaseTimestampMs };
}

export function formatReleaseCountdown(releaseTimestampMs: number, nowMs = Date.now()): string {
  const diff = Math.max(0, releaseTimestampMs - nowMs);
  if (diff <= 0) return 'Unlocked';
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hrs = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const mins = Math.floor((diff % (60 * 60 * 1000)) / 60_000);
  if (days > 0) return `${days}d ${hrs}h`;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

