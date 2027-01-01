export const API_CONFIG = {
  ENV_TMDB_API_KEY: (import.meta.env.VITE_TMDB_API_KEY || '').trim(),
  REMOTE_SERVERS_JSON_URL: 'https://riyanux.github.io/nux/servers.json',
  ANILIST_GRAPHQL_URL: 'https://graphql.anilist.co/',
  DIRECT_TMDB_BASE_URL: 'https://api.themoviedb.org/3',
  DIRECT_TMDB_IMAGE_BASE: 'https://image.tmdb.org/t/p/',
  DEFAULT_SHARE_URL: 'https://riyanux.github.io/nux-share/'
} as const;

export const ADSTERRA_CONFIG = {
  ADS_ENABLED: true,
  POPUNDER_SCRIPT_URL: 'https://aarems.org/1/0aa771b8488822a3dcec8893fe7446a8',
  STREAM_POPUNDER_SCRIPT_URL: 'https://aarems.org/1/0aa771b8488822a3dcec8893fe7446a8',
  SOCIAL_BAR_SCRIPT_URL: 'https://bancadeltempoidea.org/14/8f6d6a71693c24f7d7e8318e18b2b44e',
  BANNER_KEY: 'bb804603cb8ddf31c7fac5168801bc29',
  BANNER_WIDTH_PX: 468,
  BANNER_HEIGHT_PX: 60,
  BANNER_SCRIPT_URL: 'https://bancadeltempoidea.org/22/bb804603cb8ddf31c7fac5168801bc29',
  NATIVE_BANNER_KEY: '469c3cbb54d4cd0358c83a6905323d62',
  NATIVE_BANNER_CONTAINER_ID: 'container-469c3cbb54d4cd0358c83a6905323d62',
  NATIVE_BANNER_SCRIPT_URL: 'https://bancadeltempoidea.org/21/469c3cbb54d4cd0358c83a6905323d62',
  HIGH_CPM_SMARTLINK_URL: 'https://directyp.org/4/12087811dba452f5c5fdbe71d319e0c9',
  AD_REFRESH_INTERVAL_MS: 2 * 60 * 1000,
  POPUNDER_INITIAL_DELAY_MS: 90_000,
  POPUNDER_COOLDOWN_MS: 90_000,
  STREAM_AD_INITIAL_DELAY_MS: 90_000,
  STREAM_AD_REPEAT_INTERVAL_MS: 10 * 60 * 1000,
  INTERSTITIAL_COOLDOWN_MS: 90_000,
  INTERSTITIAL_AUTO_INTERVAL_MS: 3 * 60 * 1000
} as const;

export function isBearerToken(key: string): boolean {
  const trimmed = key.trim();
  return trimmed.startsWith('eyJ') || trimmed.length > 48;
}

export function getTmdbImageBase(_customKey?: string): string {
  return API_CONFIG.DIRECT_TMDB_IMAGE_BASE;
}

export function buildPosterUrl(path: string | null | undefined, customKey: string, size = 'w500'): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${getTmdbImageBase(customKey)}${size}${path}`;
}

export function buildBackdropUrl(path: string | null | undefined, customKey: string, size = 'w780'): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${getTmdbImageBase(customKey)}${size}${path}`;
}

export function buildProfileUrl(path: string | null | undefined, customKey: string): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${getTmdbImageBase(customKey)}w185${path}`;
}
