import { AppSettings, DownloadItem, HistoryItem, MediaSummary, ServerProvider, ShareTaskState } from '../types/media';
import { API_CONFIG } from '../config/apiConfig';

const KEYS = {
  SETTINGS: 'snx_web_settings_v4',
  WATCHLIST: 'snx_web_watchlist_v2',
  HISTORY: 'snx_web_history_v2',
  DOWNLOADS: 'snx_web_downloads_v1',
  RECENT_SEARCHES: 'snx_web_recent_searches_v2',
  SHARE_STATE: 'snx_web_share_state_v2',
  REMOTE_PROVIDERS: 'snx_web_remote_providers_v4'
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  appLanguage: 'en',
  audioPriority: 'hi_first',
  defaultServerId: '',
  disabledServerIds: [],
  remoteServersUrl: API_CONFIG.REMOTE_SERVERS_JSON_URL,
  matureRatingEnabled: false,
  strictPopupShield: false,
  lastServerSyncAt: 0
};

export const DEFAULT_SHARE_STATE: ShareTaskState = {
  shareCount: 0,
  adBreakUnlockedUntilMs: 0,
  streamAdFreeUntilMs: 0,
  totalClaimedDurationMs: 0,
  lastShareTimestampMs: 0,
  firstOpenTimestampMs: Date.now(),
  pendingShareStartedAtMs: 0,
  pendingShareTarget: ''
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...readJson<Partial<AppSettings>>(KEYS.SETTINGS, {}) };
}

export function saveSettings(settings: AppSettings): void {
  writeJson(KEYS.SETTINGS, settings);
}

export function loadWatchlist(): MediaSummary[] {
  return readJson<MediaSummary[]>(KEYS.WATCHLIST, []);
}

export function saveWatchlist(list: MediaSummary[]): void {
  writeJson(KEYS.WATCHLIST, list);
}

export function loadHistory(): HistoryItem[] {
  return readJson<HistoryItem[]>(KEYS.HISTORY, []);
}

export function saveHistory(list: HistoryItem[]): void {
  writeJson(KEYS.HISTORY, list.slice(0, 60));
}

export function loadDownloads(): DownloadItem[] {
  return readJson<DownloadItem[]>(KEYS.DOWNLOADS, []);
}

export function saveDownloads(list: DownloadItem[]): void {
  writeJson(KEYS.DOWNLOADS, list.slice(0, 60));
}

export function loadRecentSearches(): string[] {
  return readJson<string[]>(KEYS.RECENT_SEARCHES, []);
}

export function saveRecentSearches(list: string[]): void {
  writeJson(KEYS.RECENT_SEARCHES, list.slice(0, 12));
}

export function loadShareState(): ShareTaskState {
  const loaded = readJson<Partial<ShareTaskState>>(KEYS.SHARE_STATE, {});
  const now = Date.now();
  return {
    ...DEFAULT_SHARE_STATE,
    ...loaded,
    firstOpenTimestampMs: loaded.firstOpenTimestampMs || now
  };
}

export function saveShareState(state: ShareTaskState): void {
  writeJson(KEYS.SHARE_STATE, state);
}

export function loadCachedProviders(): ServerProvider[] | null {
  const data = readJson<ServerProvider[] | null>(KEYS.REMOTE_PROVIDERS, null);
  return Array.isArray(data) && data.length > 0 ? data : null;
}

export function saveCachedProviders(providers: ServerProvider[]): void {
  writeJson(KEYS.REMOTE_PROVIDERS, providers);
}
