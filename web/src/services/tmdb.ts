import {
  API_CONFIG,
  buildBackdropUrl,
  buildPosterUrl,
  buildProfileUrl,
  isBearerToken
} from '../config/apiConfig';
import {
  CastMember,
  EpisodeItem,
  GenreMediaFilter,
  HomeCatalogData,
  MediaDetails,
  MediaKind,
  MediaSummary,
  SeasonSummary,
  TmdbGenre
} from '../types/media';
import { evaluateMovieReleaseState } from '../utils/i18n';
import {
  fetchAniListAiring,
  fetchAniListByGenre,
  fetchAniListDetails,
  fetchAniListTrending,
  searchAniList
} from './anilist';

const EXCLUDED_TV_GENRE_IDS = new Set([10770, 10763, 10766, 10767]);
const TV_TO_MOVIE_GENRE_MAP: Record<number, string> = {
  10759: '28|12',
  10765: '878|14',
  10768: '10752',
  10762: '10751'
};

interface TmdbRawItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  overview?: string;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  original_language?: string;
  genre_ids?: number[];
  adult?: boolean;
}

interface TmdbListResponse {
  page?: number;
  total_pages?: number;
  results?: TmdbRawItem[];
}

function buildTmdbUrl(path: string, params: Record<string, string | number | boolean | undefined>, customKey: string): {
  url: string;
  headers: HeadersInit;
} {
  const effectiveKey = (customKey || API_CONFIG.ENV_TMDB_API_KEY || '').trim();
  if (!effectiveKey) {
    throw new Error('TMDB API key missing. Please configure VITE_TMDB_API_KEY in Cloudflare.');
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = API_CONFIG.DIRECT_TMDB_BASE_URL;

  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      search.set(k, String(v));
    }
  });

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (isBearerToken(effectiveKey)) {
    headers.Authorization = `Bearer ${effectiveKey}`;
  } else {
    search.set('api_key', effectiveKey);
  }

  const qs = search.toString();
  return {
    url: `${base}${cleanPath}${qs ? `?${qs}` : ''}`,
    headers
  };
}

export async function tmdbGet<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {},
  customKey = ''
): Promise<T> {
  const { url, headers } = buildTmdbUrl(path, params, customKey);
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`TMDB HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

function mapTmdbItem(item: TmdbRawItem, forcedKind: MediaKind | undefined, customKey: string, isMatureR = false): MediaSummary {
  const rawType = forcedKind || (item.media_type === 'tv' ? 'tv' : 'movie');
  const kind: MediaKind = rawType === 'tv' && item.genre_ids?.includes(16) && item.original_language === 'ja' ? 'anime' : rawType;
  const rawDate = item.release_date || item.first_air_date || '';
  const rel = evaluateMovieReleaseState(rawDate);

  return {
    id: item.id,
    tmdbId: item.id,
    anilistId: null,
    kind,
    title: item.title || item.name || item.original_title || item.original_name || 'Untitled',
    posterUrl: buildPosterUrl(item.poster_path, customKey, 'w500'),
    backdropUrl: buildBackdropUrl(item.backdrop_path || item.poster_path, customKey, 'w780'),
    overview: item.overview || '',
    rating: typeof item.vote_average === 'number' ? Number(item.vote_average.toFixed(1)) : 0,
    releaseYear: rel.releaseYear,
    releaseDateFull: rawDate,
    isReleased: rel.isReleased,
    isInCinemasOnly: rel.isInCinemasOnly,
    originalLanguage: item.original_language || 'en',
    genreIds: item.genre_ids || [],
    isAdult: Boolean(item.adult),
    isMatureR
  };
}

function filterPlayableList(items: MediaSummary[]): MediaSummary[] {
  return items.filter((item) => item.id > 0 && (item.posterUrl || item.backdropUrl));
}

function dedupeByKey(items: MediaSummary[]): MediaSummary[] {
  const seen = new Set<string>();
  const out: MediaSummary[] = [];
  for (const item of items) {
    const key = `${item.kind}:${item.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export async function fetchTmdbGenres(customKey = ''): Promise<TmdbGenre[]> {
  const [movieRes, tvRes] = await Promise.all([
    tmdbGet<{ genres?: TmdbGenre[] }>('/genre/movie/list', { language: 'en-US' }, customKey).catch(() => ({ genres: [] })),
    tmdbGet<{ genres?: TmdbGenre[] }>('/genre/tv/list', { language: 'en-US' }, customKey).catch(() => ({ genres: [] }))
  ]);

  const map = new Map<number, string>();
  for (const g of movieRes.genres || []) {
    map.set(g.id, g.name);
  }
  for (const g of tvRes.genres || []) {
    if (EXCLUDED_TV_GENRE_IDS.has(g.id)) continue;
    if (!map.has(g.id)) {
      map.set(g.id, g.name);
    }
  }
  return Array.from(map.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchHomeCatalog(customKey = ''): Promise<HomeCatalogData> {
  const tomorrowIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [
    trendingAllRes,
    upcomingRes,
    trendingMoviesRes,
    hollywoodRes,
    bollywoodRes,
    popularTvRes,
    topRatedRes,
    genres,
    aniTrendingRes,
    aniAiringRes
  ] = await Promise.all([
    tmdbGet<TmdbListResponse>('/trending/all/week', { language: 'en-US', page: 1 }, customKey),
    tmdbGet<TmdbListResponse>(
      '/discover/movie',
      {
        language: 'en-US',
        sort_by: 'popularity.desc',
        'primary_release_date.gte': tomorrowIso,
        include_adult: false,
        page: 1
      },
      customKey
    ).catch(() => ({ results: [] })),
    tmdbGet<TmdbListResponse>('/trending/movie/day', { language: 'en-US', page: 1 }, customKey),
    tmdbGet<TmdbListResponse>(
      '/discover/movie',
      {
        language: 'en-US',
        with_original_language: 'en',
        sort_by: 'popularity.desc',
        include_adult: false,
        page: 1
      },
      customKey
    ),
    tmdbGet<TmdbListResponse>(
      '/discover/movie',
      {
        language: 'en-US',
        with_original_language: 'hi',
        sort_by: 'popularity.desc',
        include_adult: false,
        page: 1
      },
      customKey
    ),
    tmdbGet<TmdbListResponse>('/trending/tv/week', { language: 'en-US', page: 1 }, customKey),
    tmdbGet<TmdbListResponse>('/movie/top_rated', { language: 'en-US', page: 1 }, customKey),
    fetchTmdbGenres(customKey),
    fetchAniListTrending(1, 16).catch(() => []),
    fetchAniListAiring(1, 16).catch(() => [])
  ]);

  // Fallback to TMDB Japanese animation if AniList is rate-limited
  let topAnime = aniTrendingRes;
  let airingAnime = aniAiringRes;
  if (topAnime.length === 0) {
    const tmdbAnime = await tmdbGet<TmdbListResponse>(
      '/discover/tv',
      { with_genres: 16, with_original_language: 'ja', sort_by: 'popularity.desc', page: 1 },
      customKey
    ).catch(() => ({ results: [] }));
    topAnime = filterPlayableList((tmdbAnime.results || []).map((i) => mapTmdbItem(i, 'anime', customKey)));
  }
  if (airingAnime.length === 0) {
    airingAnime = topAnime.slice().reverse();
  }

  const trendingHero = dedupeByKey(
    filterPlayableList(
      (trendingAllRes.results || [])
        .filter((i) => i.media_type === 'movie' || i.media_type === 'tv')
        .map((i) => mapTmdbItem(i, i.media_type === 'tv' ? 'tv' : 'movie', customKey))
    )
  ).slice(0, 8);

  const upcomingSoon = dedupeByKey(
    filterPlayableList((upcomingRes.results || []).map((i) => mapTmdbItem(i, 'movie', customKey)))
  )
    .filter((m) => !m.isReleased)
    .sort((a, b) => (a.releaseDateFull || '').localeCompare(b.releaseDateFull || ''));

  const trendingMovies = dedupeByKey(
    filterPlayableList((trendingMoviesRes.results || []).map((i) => mapTmdbItem(i, 'movie', customKey)))
  );

  const hollywoodMovies = dedupeByKey(
    filterPlayableList((hollywoodRes.results || []).map((i) => mapTmdbItem(i, 'movie', customKey)))
  );

  const bollywoodMovies = dedupeByKey(
    filterPlayableList((bollywoodRes.results || []).map((i) => mapTmdbItem(i, 'movie', customKey)))
  );

  const popularTv = dedupeByKey(
    filterPlayableList((popularTvRes.results || []).map((i) => mapTmdbItem(i, 'tv', customKey)))
  );

  const topRatedMovies = dedupeByKey(
    filterPlayableList((topRatedRes.results || []).map((i) => mapTmdbItem(i, 'movie', customKey)))
  );

  return {
    trendingHero,
    upcomingSoon,
    trendingMovies,
    hollywoodMovies,
    bollywoodMovies,
    popularTv,
    topAnime,
    airingAnime,
    topRatedMovies,
    genres
  };
}

export async function fetchMatureRatedMovies(customKey = '', page = 1): Promise<{
  items: MediaSummary[];
  hasNextPage: boolean;
}> {
  const res = await tmdbGet<TmdbListResponse>(
    '/discover/movie',
    {
      language: 'en-US',
      certification_country: 'US',
      certification: 'R',
      sort_by: 'popularity.desc',
      include_adult: false,
      page
    },
    customKey
  );

  return {
    items: dedupeByKey(
      filterPlayableList((res.results || []).map((i) => mapTmdbItem(i, 'movie', customKey, true)))
    ),
    hasNextPage: (res.page || page) < (res.total_pages || 1)
  };
}

function mapSortForTmdb(sort: 'popularity' | 'rating' | 'newest', isTv: boolean): string {
  if (sort === 'rating') return 'vote_average.desc';
  if (sort === 'newest') return isTv ? 'first_air_date.desc' : 'primary_release_date.desc';
  return 'popularity.desc';
}

export async function fetchGenreCatalog(params: {
  genreId: number;
  filter: GenreMediaFilter;
  page: number;
  sort: 'popularity' | 'rating' | 'newest';
  customKey?: string;
}): Promise<{ items: MediaSummary[]; hasNextPage: boolean }> {
  const { genreId, filter, page, sort, customKey = '' } = params;

  if (filter === 'mature_r') {
    const res = await tmdbGet<TmdbListResponse>(
      '/discover/movie',
      {
        language: 'en-US',
        certification_country: 'US',
        certification: 'R',
        with_genres: genreId > 0 ? TV_TO_MOVIE_GENRE_MAP[genreId] || String(genreId) : undefined,
        sort_by: mapSortForTmdb(sort, false),
        'vote_count.gte': sort === 'rating' ? 80 : undefined,
        include_adult: false,
        page
      },
      customKey
    );
    return {
      items: dedupeByKey(filterPlayableList((res.results || []).map((i) => mapTmdbItem(i, 'movie', customKey, true)))),
      hasNextPage: (res.page || page) < (res.total_pages || 1)
    };
  }

  if (filter === 'anime') {
    try {
      return await fetchAniListByGenre(genreId, page, 24, sort);
    } catch {
      const res = await tmdbGet<TmdbListResponse>(
        '/discover/tv',
        {
          with_genres: genreId > 0 && genreId !== 16 ? `16,${genreId}` : '16',
          with_original_language: 'ja',
          sort_by: mapSortForTmdb(sort, true),
          page
        },
        customKey
      );
      return {
        items: dedupeByKey(filterPlayableList((res.results || []).map((i) => mapTmdbItem(i, 'anime', customKey)))),
        hasNextPage: (res.page || page) < (res.total_pages || 1)
      };
    }
  }

  const movieGenre = genreId > 0 ? TV_TO_MOVIE_GENRE_MAP[genreId] || String(genreId) : undefined;
  const tvGenre = genreId > 0 ? String(genreId) : undefined;

  if (filter === 'hollywood' || filter === 'bollywood' || filter === 'movie') {
    const origLang = filter === 'hollywood' ? 'en' : filter === 'bollywood' ? 'hi' : undefined;
    const res = await tmdbGet<TmdbListResponse>(
      '/discover/movie',
      {
        language: 'en-US',
        with_genres: movieGenre,
        with_original_language: origLang,
        sort_by: mapSortForTmdb(sort, false),
        'vote_count.gte': sort === 'rating' ? 100 : undefined,
        include_adult: false,
        page
      },
      customKey
    );
    return {
      items: dedupeByKey(filterPlayableList((res.results || []).map((i) => mapTmdbItem(i, 'movie', customKey)))),
      hasNextPage: (res.page || page) < (res.total_pages || 1)
    };
  }

  if (filter === 'tv') {
    const res = await tmdbGet<TmdbListResponse>(
      '/discover/tv',
      {
        language: 'en-US',
        with_genres: tvGenre,
        sort_by: mapSortForTmdb(sort, true),
        'vote_count.gte': sort === 'rating' ? 60 : undefined,
        include_adult: false,
        page
      },
      customKey
    );
    return {
      items: dedupeByKey(filterPlayableList((res.results || []).map((i) => mapTmdbItem(i, 'tv', customKey)))),
      hasNextPage: (res.page || page) < (res.total_pages || 1)
    };
  }

  // 'all' — combine movies + TV for the selected genre
  const [movieRes, tvRes] = await Promise.all([
    tmdbGet<TmdbListResponse>(
      '/discover/movie',
      {
        language: 'en-US',
        with_genres: movieGenre,
        sort_by: mapSortForTmdb(sort, false),
        'vote_count.gte': sort === 'rating' ? 100 : undefined,
        include_adult: false,
        page
      },
      customKey
    ).catch(() => ({ page: 1, total_pages: 1, results: [] })),
    tmdbGet<TmdbListResponse>(
      '/discover/tv',
      {
        language: 'en-US',
        with_genres: tvGenre,
        sort_by: mapSortForTmdb(sort, true),
        'vote_count.gte': sort === 'rating' ? 60 : undefined,
        include_adult: false,
        page
      },
      customKey
    ).catch(() => ({ page: 1, total_pages: 1, results: [] }))
  ]);

  const movies = (movieRes.results || []).map((i) => mapTmdbItem(i, 'movie', customKey));
  const tvs = (tvRes.results || []).map((i) => mapTmdbItem(i, 'tv', customKey));
  const interleaved: MediaSummary[] = [];
  const maxLen = Math.max(movies.length, tvs.length);
  for (let idx = 0; idx < maxLen; idx++) {
    if (movies[idx]) interleaved.push(movies[idx]);
    if (tvs[idx]) interleaved.push(tvs[idx]);
  }

  return {
    items: dedupeByKey(filterPlayableList(interleaved)),
    hasNextPage: (movieRes.page || page) < (movieRes.total_pages || 1) || (tvRes.page || page) < (tvRes.total_pages || 1)
  };
}

export async function searchAllCatalog(
  query: string,
  filter: 'all' | 'movie' | 'tv' | 'anime',
  customKey = ''
): Promise<MediaSummary[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const [tmdbRes, animeRes] = await Promise.all([
    filter === 'anime'
      ? Promise.resolve<TmdbListResponse>({ results: [] })
      : tmdbGet<TmdbListResponse>(
          filter === 'movie' ? '/search/movie' : filter === 'tv' ? '/search/tv' : '/search/multi',
          { query: trimmed, language: 'en-US', include_adult: false, page: 1 },
          customKey
        ).catch(() => ({ results: [] })),
    filter === 'movie' || filter === 'tv'
      ? Promise.resolve<MediaSummary[]>([])
      : searchAniList(trimmed, 1, 16).catch(() => [])
  ]);

  const tmdbItems = filterPlayableList(
    (tmdbRes.results || [])
      .filter((item) => {
        if (filter === 'movie') return true;
        if (filter === 'tv') return true;
        return item.media_type === 'movie' || item.media_type === 'tv';
      })
      .map((item) =>
        mapTmdbItem(item, filter === 'movie' ? 'movie' : filter === 'tv' ? 'tv' : item.media_type === 'tv' ? 'tv' : 'movie', customKey)
      )
  );

  if (filter === 'anime') return animeRes;
  if (filter === 'movie' || filter === 'tv') return dedupeByKey(tmdbItems);

  // Interleave top results nicely with anime matches
  return dedupeByKey([...tmdbItems.slice(0, 12), ...animeRes.slice(0, 10), ...tmdbItems.slice(12)]);
}

interface TmdbDetailsRaw extends TmdbRawItem {
  runtime?: number | null;
  number_of_episodes?: number | null;
  tagline?: string;
  status?: string;
  genres?: TmdbGenre[];
  credits?: {
    cast?: Array<{ id: number; name: string; character?: string; profile_path?: string | null }>;
  };
  videos?: {
    results?: Array<{ key: string; site: string; type: string; official?: boolean }>;
  };
  seasons?: Array<{ season_number: number; name: string; episode_count: number; air_date?: string }>;
}

export async function fetchMediaDetails(media: MediaSummary, customKey = ''): Promise<MediaDetails> {
  if (media.kind === 'anime' && media.anilistId) {
    return fetchAniListDetails(media.anilistId);
  }

  const endpoint = media.kind === 'movie' ? `/movie/${media.tmdbId}` : `/tv/${media.tmdbId}`;
  const raw = await tmdbGet<TmdbDetailsRaw>(
    endpoint,
    { language: 'en-US', append_to_response: 'credits,videos' },
    customKey
  );

  const rel = evaluateMovieReleaseState(raw.release_date || raw.first_air_date, raw.status);
  const cast: CastMember[] = (raw.credits?.cast || []).slice(0, 16).map((c) => ({
    id: c.id,
    name: c.name,
    character: c.character || '',
    profileUrl: buildProfileUrl(c.profile_path, customKey)
  }));

  const ytVideos = (raw.videos?.results || []).filter((v) => v.site?.toLowerCase() === 'youtube' && v.key);
  const bestTrailer =
    ytVideos.find((v) => v.type === 'Trailer' && v.official) ||
    ytVideos.find((v) => v.type === 'Trailer') ||
    ytVideos.find((v) => v.type === 'Teaser') ||
    ytVideos[0];

  const seasons: SeasonSummary[] = (raw.seasons || [])
    .filter((s) => s.season_number > 0 && s.episode_count > 0)
    .map((s) => ({
      seasonNumber: s.season_number,
      name: s.name || `Season ${s.season_number}`,
      episodeCount: s.episode_count,
      airDate: s.air_date
    }));

  return {
    id: raw.id,
    tmdbId: raw.id,
    anilistId: media.anilistId || null,
    kind: media.kind,
    title: raw.title || raw.name || media.title,
    posterUrl: buildPosterUrl(raw.poster_path, customKey, 'w500') || media.posterUrl,
    backdropUrl: buildBackdropUrl(raw.backdrop_path || raw.poster_path, customKey, 'w1280') || media.backdropUrl,
    overview: raw.overview || media.overview,
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : media.rating,
    releaseYear: rel.releaseYear || media.releaseYear,
    releaseDateFull: raw.release_date || raw.first_air_date || media.releaseDateFull,
    isReleased: media.kind === 'tv' ? true : rel.isReleased,
    isInCinemasOnly: rel.isInCinemasOnly,
    originalLanguage: raw.original_language || media.originalLanguage,
    genreIds: (raw.genres || []).map((g) => g.id),
    isAdult: Boolean(raw.adult),
    isMatureR: media.isMatureR,
    runtimeMinutes: raw.runtime || null,
    totalEpisodes: raw.number_of_episodes || null,
    genres: raw.genres || [],
    cast,
    seasons,
    trailerKey: bestTrailer?.key || null,
    tagline: raw.tagline || '',
    status: raw.status || ''
  };
}

export async function fetchSeasonEpisodes(tmdbId: number, seasonNumber: number, customKey = ''): Promise<EpisodeItem[]> {
  const res = await tmdbGet<{
    episodes?: Array<{
      episode_number: number;
      name?: string;
      overview?: string;
      still_path?: string | null;
      air_date?: string;
      runtime?: number | null;
    }>;
  }>(`/tv/${tmdbId}/season/${seasonNumber}`, { language: 'en-US' }, customKey);

  return (res.episodes || []).map((ep) => ({
    episodeNumber: ep.episode_number,
    name: ep.name || `Episode ${ep.episode_number}`,
    overview: ep.overview || '',
    stillUrl: buildBackdropUrl(ep.still_path, customKey, 'w500'),
    airDate: ep.air_date || '',
    runtime: ep.runtime || null
  }));
}

export async function resolveBackupTmdbIdForAnime(title: string, customKey = ''): Promise<number | null> {
  const cleanTitle = title.trim();
  if (!cleanTitle) return null;
  try {
    const res = await tmdbGet<TmdbListResponse>(
      '/search/tv',
      { query: cleanTitle, language: 'en-US', page: 1 },
      customKey
    );
    const items = res.results || [];
    const animMatch = items.find((i) => i.genre_ids?.includes(16));
    return animMatch?.id || items[0]?.id || null;
  } catch {
    return null;
  }
}

export type QuickTvStoryCategory =
  | 'trending_kahani'
  | 'hindi_drama'
  | 'daily_serials'
  | 'love_stories'
  | 'crime_kahani'
  | 'k_drama'
  | 'c_drama';

export interface QuickTvCategoryMeta {
  id: QuickTvStoryCategory;
  label: string;
  genreIds: string;
  originalLanguage?: string;
}

export const QUICK_TV_STORY_CATEGORIES: QuickTvCategoryMeta[] = [
  { id: 'trending_kahani', label: 'Trending Kahani', genreIds: '18|10766', originalLanguage: 'hi' },
  { id: 'hindi_drama', label: 'Hindi Drama', genreIds: '18', originalLanguage: 'hi' },
  { id: 'daily_serials', label: 'Daily Serials', genreIds: '10766', originalLanguage: 'hi' },
  { id: 'love_stories', label: 'Love Stories', genreIds: '18', originalLanguage: 'ko|hi' },
  { id: 'crime_kahani', label: 'Crime Kahani', genreIds: '80|9648', originalLanguage: 'hi' },
  { id: 'k_drama', label: 'K-Drama', genreIds: '18', originalLanguage: 'ko' },
  { id: 'c_drama', label: 'C-Drama', genreIds: '18', originalLanguage: 'zh' }
];

export async function fetchQuickTvStories(
  category: QuickTvStoryCategory,
  page = 1,
  customKey = ''
): Promise<{ items: MediaSummary[]; hasNextPage: boolean }> {
  const safePage = Math.max(1, page);
  const meta = QUICK_TV_STORY_CATEGORIES.find((c) => c.id === category) || QUICK_TV_STORY_CATEGORIES[0];

  if (category === 'love_stories') {
    const [hiRes, koRes] = await Promise.all([
      tmdbGet<TmdbListResponse>(
        '/discover/tv',
        {
          language: 'en-US',
          with_genres: meta.genreIds,
          with_original_language: 'hi',
          sort_by: 'popularity.desc',
          include_adult: false,
          page: safePage
        },
        customKey
      ).catch(() => ({ page: safePage, total_pages: 1, results: [] })),
      tmdbGet<TmdbListResponse>(
        '/discover/tv',
        {
          language: 'en-US',
          with_genres: meta.genreIds,
          with_original_language: 'ko',
          sort_by: 'popularity.desc',
          include_adult: false,
          page: safePage
        },
        customKey
      ).catch(() => ({ page: safePage, total_pages: 1, results: [] }))
    ]);

    const hiItems = filterPlayableList((hiRes.results || []).map((i) => mapTmdbItem(i, 'tv', customKey)));
    const koItems = filterPlayableList((koRes.results || []).map((i) => mapTmdbItem(i, 'tv', customKey)));
    const interleaved: MediaSummary[] = [];
    const maxLen = Math.max(hiItems.length, koItems.length);
    for (let i = 0; i < maxLen; i++) {
      if (hiItems[i]) interleaved.push(hiItems[i]);
      if (koItems[i]) interleaved.push(koItems[i]);
    }
    return {
      items: dedupeByKey(interleaved),
      hasNextPage:
        (hiRes.page || safePage) < (hiRes.total_pages || 1) ||
        (koRes.page || safePage) < (koRes.total_pages || 1)
    };
  }

  let res = await tmdbGet<TmdbListResponse>(
    '/discover/tv',
    {
      language: 'en-US',
      with_genres: meta.genreIds,
      with_original_language: meta.originalLanguage,
      sort_by: 'popularity.desc',
      include_adult: false,
      page: safePage
    },
    customKey
  );

  let items = dedupeByKey(filterPlayableList((res.results || []).map((i) => mapTmdbItem(i, 'tv', customKey))));

  if (items.length === 0 && safePage === 1) {
    res = await tmdbGet<TmdbListResponse>(
      '/discover/tv',
      {
        language: 'en-US',
        with_genres: '18',
        with_original_language: meta.originalLanguage,
        sort_by: 'popularity.desc',
        include_adult: false,
        page: safePage
      },
      customKey
    );
    items = dedupeByKey(filterPlayableList((res.results || []).map((i) => mapTmdbItem(i, 'tv', customKey))));
  }

  return {
    items,
    hasNextPage: (res.page || safePage) < (res.total_pages || 1)
  };
}

