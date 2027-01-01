export type MediaKind = 'movie' | 'tv' | 'anime';

export type GenreMediaFilter =
  | 'all'
  | 'hollywood'
  | 'bollywood'
  | 'movie'
  | 'tv'
  | 'anime'
  | 'mature_r';

export type AppTab = 'home' | 'anime' | 'quicktv' | 'genre' | 'search' | 'share' | 'library' | 'settings' | 'legal';
export type LegalSectionId = 'how_it_works' | 'about' | 'tmdb' | 'privacy' | 'terms' | 'dmca' | 'disclaimer' | 'cookies';
export type ThemeMode = 'light' | 'dark';
export type AppLanguageCode = 'en' | 'hi_latn';
export type AudioPriorityMode = 'hi_first' | 'multi_en' | 'auto';
export type PlayerServerFilter = 'all' | 'hi' | 'multi_en';

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface MediaSummary {
  id: number;
  tmdbId: number;
  anilistId?: number | null;
  kind: MediaKind;
  title: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  overview: string;
  rating: number;
  releaseYear: string;
  releaseDateFull: string;
  isReleased: boolean;
  isInCinemasOnly: boolean;
  digitalReleaseDate?: string | null;
  originalLanguage: string;
  genreIds: number[];
  isAdult?: boolean;
  isMatureR?: boolean;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profileUrl: string | null;
}

export interface SeasonSummary {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  airDate?: string;
}

export interface EpisodeItem {
  episodeNumber: number;
  name: string;
  overview: string;
  stillUrl: string | null;
  airDate: string;
  runtime?: number | null;
}

export interface MediaDetails extends MediaSummary {
  runtimeMinutes?: number | null;
  totalEpisodes?: number | null;
  genres: TmdbGenre[];
  cast: CastMember[];
  seasons: SeasonSummary[];
  trailerKey: string | null;
  tagline: string;
  status: string;
}

export interface HomeCatalogData {
  trendingHero: MediaSummary[];
  upcomingSoon: MediaSummary[];
  trendingMovies: MediaSummary[];
  hollywoodMovies: MediaSummary[];
  bollywoodMovies: MediaSummary[];
  popularTv: MediaSummary[];
  topAnime: MediaSummary[];
  airingAnime: MediaSummary[];
  topRatedMovies: MediaSummary[];
  genres: TmdbGenre[];
}

export interface ServerConfig {
  id: string;
  providerId: string;
  name: string;
  badge: string;
  languageCode: string;
  languageLabel: string;
  qualityLabel: string;
  speedTag: string;
  movieUrlTemplate: string;
  tvUrlTemplate: string;
  animeUrlTemplate?: string;
  requiresAniListId?: boolean;
  requiresAtlasMapping?: boolean;
  enabled: boolean;
  priority: number;
  isDefaultFallback?: boolean;
}

export interface ServerProvider {
  id: string;
  name: string;
  badge: string;
  description: string;
  enabled: boolean;
  priority: number;
  supportsMovies: boolean;
  supportsTv: boolean;
  supportsAnime: boolean;
  servers: ServerConfig[];
}

export interface HistoryItem extends MediaSummary {
  season: number;
  episode: number;
  totalEpisodes: number;
  watchedAt: number;
}

export type LibraryTab = 'watchlist' | 'history' | 'downloads';

export interface DownloadItem extends MediaSummary {
  downloadKey: string;
  season: number;
  episode: number;
  totalEpisodes: number;
  audioLabel: string;
  quality: string;
  mirrorName: string;
  mirrorUrl: string;
  startedAt: number;
}

export interface AppSettings {
  theme: ThemeMode;
  appLanguage: AppLanguageCode;
  audioPriority: AudioPriorityMode;
  defaultServerId: string;
  disabledServerIds: string[];
  remoteServersUrl: string;
  matureRatingEnabled: boolean;
  strictPopupShield: boolean;
  lastServerSyncAt: number;
}

export interface ShareTaskState {
  shareCount: number;
  adBreakUnlockedUntilMs: number;
  streamAdFreeUntilMs?: number;
  totalClaimedDurationMs: number;
  lastShareTimestampMs: number;
  firstOpenTimestampMs: number;
  pendingShareStartedAtMs: number;
  pendingShareTarget: string;
}

export interface PlaybackContext {
  media: MediaSummary;
  season: number;
  episode: number;
  totalEpisodes: number;
  backupTmdbId?: number | null;
}

export interface GenreViewState {
  genreId: number;
  genreName: string;
  filter: GenreMediaFilter;
}
