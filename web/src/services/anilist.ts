import { API_CONFIG } from '../config/apiConfig';
import {
  EpisodeItem,
  MediaDetails,
  MediaSummary,
  SeasonSummary,
  TmdbGenre
} from '../types/media';
import { evaluateMovieReleaseState } from '../utils/i18n';

interface AniListRawMedia {
  id: number;
  idMal?: number | null;
  title?: { english?: string | null; romaji?: string | null; native?: string | null };
  coverImage?: { extraLarge?: string | null; large?: string | null };
  bannerImage?: string | null;
  description?: string | null;
  averageScore?: number | null;
  seasonYear?: number | null;
  startDate?: { year?: number | null; month?: number | null; day?: number | null };
  episodes?: number | null;
  duration?: number | null;
  status?: string | null;
  genres?: string[] | null;
  isAdult?: boolean | null;
  trailer?: { id?: string | null; site?: string | null } | null;
  characters?: {
    edges?: Array<{
      role?: string | null;
      node?: { id: number; name?: { full?: string | null }; image?: { medium?: string | null } };
    }>;
  };
}

const TMDB_TO_ANILIST_GENRE: Record<number, string> = {
  28: 'Action',
  10759: 'Action',
  12: 'Adventure',
  35: 'Comedy',
  18: 'Drama',
  14: 'Fantasy',
  27: 'Horror',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10765: 'Sci-Fi',
  53: 'Thriller',
  80: 'Mystery',
  16: 'Action',
  10751: 'Slice of Life',
  10402: 'Music',
  10752: 'Action',
  10768: 'Action'
};

const ANILIST_LIST_FIELDS = `
  id
  title { english romaji native }
  coverImage { extraLarge large }
  bannerImage
  description(asHtml: false)
  averageScore
  seasonYear
  startDate { year month day }
  episodes
  status
  genres
  isAdult
`;

function stripHtml(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .trim();
}

function buildDateFromAniList(d?: { year?: number | null; month?: number | null; day?: number | null }): string {
  if (!d?.year) return '';
  const m = d.month ? String(d.month).padStart(2, '0') : '01';
  const day = d.day ? String(d.day).padStart(2, '0') : '01';
  return `${d.year}-${m}-${day}`;
}

function mapAniListToSummary(item: AniListRawMedia): MediaSummary {
  const title = item.title?.english || item.title?.romaji || item.title?.native || 'Untitled Anime';
  const releaseDateFull = buildDateFromAniList(item.startDate);
  const rel = evaluateMovieReleaseState(releaseDateFull, item.status || undefined);
  const year = item.seasonYear ? String(item.seasonYear) : rel.releaseYear;
  const rating = item.averageScore ? Number((item.averageScore / 10).toFixed(1)) : 0;

  return {
    id: item.id,
    tmdbId: 0,
    anilistId: item.id,
    kind: 'anime',
    title,
    posterUrl: item.coverImage?.extraLarge || item.coverImage?.large || null,
    backdropUrl: item.bannerImage || item.coverImage?.extraLarge || item.coverImage?.large || null,
    overview: stripHtml(item.description),
    rating,
    releaseYear: year,
    releaseDateFull,
    isReleased: (item.status || '').toUpperCase() !== 'NOT_YET_RELEASED' && rel.isReleased,
    isInCinemasOnly: false,
    originalLanguage: 'ja',
    genreIds: [16],
    isAdult: Boolean(item.isAdult)
  };
}

async function queryAniList<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(API_CONFIG.ANILIST_GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables })
  });
  if (!res.ok) throw new Error(`AniList HTTP ${res.status}`);
  const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (json.errors?.length && !json.data) {
    throw new Error(json.errors[0].message);
  }
  if (!json.data) throw new Error('Empty AniList response');
  return json.data;
}

export async function fetchAniListTrending(page = 1, perPage = 16): Promise<MediaSummary[]> {
  const q = `
    query ($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
          ${ANILIST_LIST_FIELDS}
        }
      }
    }
  `;
  const data = await queryAniList<{ Page: { media: AniListRawMedia[] } }>(q, { page, perPage });
  return (data.Page?.media || []).map(mapAniListToSummary);
}

export async function fetchAniListAiring(page = 1, perPage = 16): Promise<MediaSummary[]> {
  const q = `
    query ($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) {
          ${ANILIST_LIST_FIELDS}
        }
      }
    }
  `;
  const data = await queryAniList<{ Page: { media: AniListRawMedia[] } }>(q, { page, perPage });
  return (data.Page?.media || []).map(mapAniListToSummary);
}

export async function searchAniList(search: string, page = 1, perPage = 18): Promise<MediaSummary[]> {
  const trimmed = search.trim();
  if (!trimmed) return [];
  const q = `
    query ($search: String, $page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, search: $search, sort: [SEARCH_MATCH, POPULARITY_DESC], isAdult: false) {
          ${ANILIST_LIST_FIELDS}
        }
      }
    }
  `;
  const data = await queryAniList<{ Page: { media: AniListRawMedia[] } }>(q, {
    search: trimmed,
    page,
    perPage
  });
  return (data.Page?.media || []).map(mapAniListToSummary);
}

export async function fetchAniListByGenre(
  tmdbGenreId: number,
  page = 1,
  perPage = 24,
  sort: 'popularity' | 'rating' | 'newest' = 'popularity'
): Promise<{ items: MediaSummary[]; hasNextPage: boolean }> {
  const mappedGenre = tmdbGenreId > 0 && tmdbGenreId !== 16 ? TMDB_TO_ANILIST_GENRE[tmdbGenreId] : undefined;
  const sortEnum =
    sort === 'rating' ? 'SCORE_DESC' : sort === 'newest' ? 'START_DATE_DESC' : 'TRENDING_DESC';

  const q = `
    query ($page: Int, $perPage: Int, $genre: String, $sort: [MediaSort]) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { hasNextPage }
        media(type: ANIME, genre: $genre, sort: $sort, isAdult: false) {
          ${ANILIST_LIST_FIELDS}
        }
      }
    }
  `;
  const variables: Record<string, unknown> = { page, perPage, sort: [sortEnum] };
  if (mappedGenre) variables.genre = mappedGenre;

  const data = await queryAniList<{
    Page: { pageInfo: { hasNextPage: boolean }; media: AniListRawMedia[] };
  }>(q, variables);

  return {
    items: (data.Page?.media || []).map(mapAniListToSummary),
    hasNextPage: Boolean(data.Page?.pageInfo?.hasNextPage)
  };
}

export async function fetchAniListDetails(anilistId: number): Promise<MediaDetails> {
  const q = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${ANILIST_LIST_FIELDS}
        duration
        trailer { id site }
        characters(sort: ROLE, page: 1, perPage: 12) {
          edges {
            role
            node {
              id
              name { full }
              image { medium }
            }
          }
        }
      }
    }
  `;
  const data = await queryAniList<{ Media: AniListRawMedia }>(q, { id: anilistId });
  const item = data.Media;
  const base = mapAniListToSummary(item);
  const totalEp = item.episodes && item.episodes > 0 ? item.episodes : 12;

  const genres: TmdbGenre[] = (item.genres || []).map((name, idx) => ({
    id: 9000 + idx,
    name
  }));

  const cast = (item.characters?.edges || []).map((edge) => ({
    id: edge.node?.id || 0,
    name: edge.node?.name?.full || 'Character',
    character: edge.role ? edge.role.toLowerCase().replace('_', ' ') : 'voice',
    profileUrl: edge.node?.image?.medium || null
  }));

  const trailerKey =
    item.trailer?.site?.toLowerCase() === 'youtube' && item.trailer?.id ? item.trailer.id : null;

  const seasons: SeasonSummary[] = [
    {
      seasonNumber: 1,
      name: 'Episodes',
      episodeCount: totalEp
    }
  ];

  return {
    ...base,
    runtimeMinutes: item.duration || null,
    totalEpisodes: totalEp,
    genres,
    cast,
    seasons,
    trailerKey,
    tagline: '',
    status: item.status || ''
  };
}

export function buildSyntheticAnimeEpisodes(count: number, backdropUrl: string | null): EpisodeItem[] {
  const safeCount = Math.min(Math.max(1, count || 12), 200);
  return Array.from({ length: safeCount }, (_, i) => ({
    episodeNumber: i + 1,
    name: `Episode ${i + 1}`,
    overview: '',
    stillUrl: backdropUrl,
    airDate: '',
    runtime: null
  }));
}
