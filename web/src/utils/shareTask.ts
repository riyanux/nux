import { ShareTaskState } from '../types/media';
import { API_CONFIG } from '../config/apiConfig';

export const SHARE_CONSTANTS = {
  // Classic tier (kept from original app)
  SINGLE_SHARE_TARGET: 1,
  THREE_SHARE_TARGET: 3,
  SINGLE_SHARE_UNLOCK_DURATION_MS: 30 * 60 * 1000,
  THREE_SHARE_UNLOCK_DURATION_MS: 2 * 60 * 60 * 1000,
  // New 5-share tier (ONLY stream ads removed for 12 hours)
  FIVE_SHARE_TARGET: 5,
  TWELVE_HOUR_STREAM_AD_FREE_MS: 12 * 60 * 60 * 1000,
  // Verification & timing
  MIN_SHARE_AWAY_DURATION_MS: 3_000,
  SHARE_COUNT_COOLDOWN_MS: 4_000,
  STARTUP_AD_GRACE_DURATION_MS: 0,
  PERIODIC_SHARE_REMINDER_INTERVAL_MS: 10 * 60 * 1000
} as const;

export interface ShareTaskProgress {
  shareCount: number;
  // Classic 1/3-share reward (30m / 2h break)
  remainingUnlockMs: number;
  isAdBreakUnlocked: boolean;
  classicCycleCompleted: number;
  nextShareWillUnlockTwoHours: boolean;
  nextClassicRewardLabel: string;
  classicProgressFraction: number;
  remainingFormatted: string;
  isSingleShareDone: boolean;
  isTwoSharesDone: boolean;
  isThreeShareBonusDone: boolean;
  // New 5-share reward (12h Stream Ad-Free ONLY)
  streamRemainingMs: number;
  isStreamAdFree12hUnlocked: boolean;
  fiveCycleCompleted: number;
  sharesRemainingFor12h: number;
  fiveProgressFraction: number;
  streamRemainingFormatted: string;
  // Combined status
  isAnyStreamAdFreeActive: boolean;
  totalClaimedFormatted: string;
  statusLabel: string;
  tierLabel: string;
}

export function computeShareProgress(state: ShareTaskState, nowMs = Date.now()): ShareTaskProgress {
  const safeCount = Math.max(0, state.shareCount || 0);
  const safeTotal = Math.max(0, state.totalClaimedDurationMs || 0);

  // Classic 1/3-share break
  const remainingUnlockMs = Math.max(0, (state.adBreakUnlockedUntilMs || 0) - nowMs);
  const isAdBreakUnlocked = remainingUnlockMs > 0;
  const classicMod = safeCount % SHARE_CONSTANTS.THREE_SHARE_TARGET;
  const classicCycleCompleted =
    safeCount === 0 ? 0 : classicMod === 0 ? SHARE_CONSTANTS.THREE_SHARE_TARGET : classicMod;
  const nextShareWillUnlockTwoHours = (safeCount + 1) % SHARE_CONSTANTS.THREE_SHARE_TARGET === 0;
  const nextClassicRewardLabel = nextShareWillUnlockTwoHours ? '2 hours' : '30 min';
  const classicProgressFraction = Math.min(
    1,
    Math.max(0, classicCycleCompleted / SHARE_CONSTANTS.THREE_SHARE_TARGET)
  );
  const isSingleShareDone = classicCycleCompleted >= 1;
  const isTwoSharesDone = classicCycleCompleted >= 2;
  const isThreeShareBonusDone =
    safeCount > 0 && classicMod === 0;

  // New 5-share 12h Stream Ad-Free ONLY
  const streamRemainingMs = Math.max(0, (state.streamAdFreeUntilMs || 0) - nowMs);
  const isStreamAdFree12hUnlocked = streamRemainingMs > 0;
  const fiveMod = safeCount % SHARE_CONSTANTS.FIVE_SHARE_TARGET;
  const fiveCycleCompleted =
    safeCount === 0
      ? 0
      : fiveMod === 0
        ? isStreamAdFree12hUnlocked
          ? SHARE_CONSTANTS.FIVE_SHARE_TARGET
          : 0
        : fiveMod;
  const sharesRemainingFor12h = Math.max(0, SHARE_CONSTANTS.FIVE_SHARE_TARGET - fiveCycleCompleted);
  const fiveProgressFraction = Math.min(
    1,
    Math.max(0, fiveCycleCompleted / SHARE_CONSTANTS.FIVE_SHARE_TARGET)
  );

  const isAnyStreamAdFreeActive = isAdBreakUnlocked || isStreamAdFree12hUnlocked;
  const longestMs = Math.max(remainingUnlockMs, streamRemainingMs);

  return {
    shareCount: safeCount,
    remainingUnlockMs,
    isAdBreakUnlocked,
    classicCycleCompleted,
    nextShareWillUnlockTwoHours,
    nextClassicRewardLabel,
    classicProgressFraction,
    remainingFormatted: formatRemainingTime(longestMs),
    isSingleShareDone,
    isTwoSharesDone,
    isThreeShareBonusDone,
    streamRemainingMs,
    isStreamAdFree12hUnlocked,
    fiveCycleCompleted,
    sharesRemainingFor12h,
    fiveProgressFraction,
    streamRemainingFormatted: formatRemainingTime(streamRemainingMs),
    isAnyStreamAdFreeActive,
    totalClaimedFormatted: formatTotalClaimedDuration(safeTotal),
    statusLabel: isAnyStreamAdFreeActive ? 'UNLOCKED' : 'LOCKED',
    tierLabel: isStreamAdFree12hUnlocked
      ? '12h Stream Ad-Free Active'
      : isAdBreakUnlocked
        ? isThreeShareBonusDone
          ? '2h Bonus Active'
          : '30m Break Active'
        : `${fiveCycleCompleted}/5 Shares Done`
  };
}

export function isStartupAdGraceActive(firstOpenTimestampMs: number, nowMs = Date.now()): boolean {
  if (!firstOpenTimestampMs) return true;
  return nowMs - firstOpenTimestampMs < SHARE_CONSTANTS.STARTUP_AD_GRACE_DURATION_MS;
}

export function formatRemainingTime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function formatTotalClaimedDuration(ms: number): string {
  const totalMins = Math.max(0, Math.floor(ms / 60_000));
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins === 0 ? `${hrs} hr${hrs > 1 ? 's' : ''}` : `${hrs}h ${mins}m`;
}

export function buildShareMessage(url = API_CONFIG.DEFAULT_SHARE_URL): string {
  const shareLink = url.trim() || API_CONFIG.DEFAULT_SHARE_URL;
  return [
    '🎬 *StreamNux - Free Movies, TV Shows & Anime!* 🍿',
    '',
    '✨ *100% Free Streaming* - No subscription or sign-in needed!',
    '⚡ Hindi Dubbed, Multi-Audio & Ultra HD Playback',
    '🔥 Bollywood, Hollywood, Web Series & Latest Anime',
    '',
    '👇 *Watch Now:*',
    shareLink
  ].join('\n');
}

export function applyVerifiedShareReward(current: ShareTaskState, nowMs = Date.now()): {
  counted: boolean;
  nextState: ShareTaskState;
  classicGrantedLabel: string;
  justUnlockedTwoHours: boolean;
  justUnlockedTwelveHours: boolean;
  fiveCycleCount: number;
} {
  if (
    current.lastShareTimestampMs > 0 &&
    nowMs - current.lastShareTimestampMs < SHARE_CONSTANTS.SHARE_COUNT_COOLDOWN_MS
  ) {
    return {
      counted: false,
      nextState: current,
      classicGrantedLabel: '',
      justUnlockedTwoHours: false,
      justUnlockedTwelveHours: false,
      fiveCycleCount: current.shareCount % SHARE_CONSTANTS.FIVE_SHARE_TARGET
    };
  }

  const newCount = Math.max(0, current.shareCount) + 1;

  // Classic reward: every share gives 30m, every 3rd gives 2h
  const isThreeBonus = newCount % SHARE_CONSTANTS.THREE_SHARE_TARGET === 0;
  const classicGrantMs = isThreeBonus
    ? SHARE_CONSTANTS.THREE_SHARE_UNLOCK_DURATION_MS
    : SHARE_CONSTANTS.SINGLE_SHARE_UNLOCK_DURATION_MS;
  const classicBase = Math.max(nowMs, current.adBreakUnlockedUntilMs || 0);

  // New 5-share reward: every 5th share grants 12h STREAM AD-FREE ONLY
  const isFiveBonus = newCount % SHARE_CONSTANTS.FIVE_SHARE_TARGET === 0;
  const streamGrantMs = isFiveBonus ? SHARE_CONSTANTS.TWELVE_HOUR_STREAM_AD_FREE_MS : 0;
  const streamBase = Math.max(nowMs, current.streamAdFreeUntilMs || 0);

  return {
    counted: true,
    nextState: {
      ...current,
      shareCount: newCount,
      adBreakUnlockedUntilMs: classicBase + classicGrantMs,
      streamAdFreeUntilMs: isFiveBonus ? streamBase + streamGrantMs : current.streamAdFreeUntilMs || 0,
      totalClaimedDurationMs:
        Math.max(0, current.totalClaimedDurationMs) + classicGrantMs + streamGrantMs,
      lastShareTimestampMs: nowMs,
      pendingShareStartedAtMs: 0,
      pendingShareTarget: ''
    },
    classicGrantedLabel: isThreeBonus ? '2 hours' : '30 min',
    justUnlockedTwoHours: isThreeBonus,
    justUnlockedTwelveHours: isFiveBonus,
    fiveCycleCount: isFiveBonus ? SHARE_CONSTANTS.FIVE_SHARE_TARGET : newCount % SHARE_CONSTANTS.FIVE_SHARE_TARGET
  };
}
