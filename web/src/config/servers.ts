import { API_CONFIG } from './apiConfig';
import { AudioPriorityMode, PlaybackContext, ServerConfig, ServerProvider } from '../types/media';

/**
 * Domains verified dead / 403 / 404 / parked / wrong-redirect in browser checks.
 * Filtered out from both built-in and remote servers.json merges so users never
 * hit broken black screens or error pages.
 */
const BLOCKED_EMBED_HOSTS = [
  'embed.su',
  'player.autoembed.cc',
  'vidsync.pro',
  'vidking.net',
  'vidsrc.xyz',
  'vidsrc.net',
  'vidsrc.icu',
  'vidsrc.cc',
  'player.vidplus.to',
  '2embed.cc',
  'embedmaster.link',
  'multiembed.mov',
  'vidora.su',
  'streamed.su',
  'rivestream.org',
  '111movies.com',
  'vidify.top',
  'smashy.stream',
  'moviesapi.club',
  'player.videasy.net',
  'player.videasy.to',
  'player.vidzee.wtf',
  'vidfast.vc',
  'vidfast.pro'
];

function isBlockedUrl(url: string | undefined): boolean {
  if (!url) return true;
  const lower = url.toLowerCase();
  return BLOCKED_EMBED_HOSTS.some((host) => lower.includes(host));
}

function normalizeEmbedTemplate(url: string): string {
  let out = url.trim();
  // AutoEmbed CO redirects to autoembed.me and requires dash format for TV
  out = out.replace('https://autoembed.co/movie/tmdb/', 'https://autoembed.me/movie/tmdb/');
  out = out.replace(
    'https://autoembed.co/tv/tmdb/{tmdbId}/{season}/{episode}',
    'https://autoembed.me/tv/tmdb/{tmdbId}-{season}-{episode}'
  );
  out = out.replace(
    'https://autoembed.me/tv/tmdb/{tmdbId}/{season}/{episode}',
    'https://autoembed.me/tv/tmdb/{tmdbId}-{season}-{episode}'
  );
  // VidNest moved from .fun to .org and dropped /embed/ prefix
  out = out.replace('vidnest.fun/embed/movie/', 'vidnest.org/movie/');
  out = out.replace('vidnest.fun/embed/tv/', 'vidnest.org/tv/');
  out = out.replace('vidnest.fun/embed/anime/', 'vidnest.org/anime/');
  out = out.replace('vidnest.fun/movie/', 'vidnest.org/movie/');
  out = out.replace('vidnest.fun/tv/', 'vidnest.org/tv/');
  out = out.replace('vidnest.fun/anime/', 'vidnest.org/anime/');
  out = out.replace('vidnest.org/embed/movie/', 'vidnest.org/movie/');
  out = out.replace('vidnest.org/embed/tv/', 'vidnest.org/tv/');
  out = out.replace('vidnest.org/embed/anime/', 'vidnest.org/anime/');
  // VidSrc ME moved to vidsrc.sh (HTTP 200, no X-Frame-Options)
  out = out.replace('https://vidsrc.me/', 'https://vidsrc.sh/');
  // VidSrc PM redirects to vidprime.top
  out = out.replace('https://vidsrc.pm/embed/movie/', 'https://vidprime.top/movie/');
  out = out.replace('https://vidsrc.pm/embed/tv/', 'https://vidprime.top/tv/');
  return out;
}

/**
 * Live-verified built-in server registry for web browser playback.
 * Every enabled endpoint below was verified live with HTTP 200 OK.
 * Hindi-capable servers (VidZee Hindi, Widrift Hindi) rank first by default.
 */
export const BUILTIN_PROVIDERS: ServerProvider[] = [
  {
    id: 'widrift',
    name: 'Widrift',
    badge: 'VIDRIFT',
    description: 'VidRift Hindi & adaptive HD HLS player (verified embeddable)',
    enabled: true,
    priority: 1,
    supportsMovies: true,
    supportsTv: true,
    supportsAnime: true,
    servers: [
      {
        id: 'widrift_hindi',
        providerId: 'widrift',
        name: 'Widrift Hindi',
        badge: 'VIDRIFT',
        languageCode: 'hi',
        languageLabel: 'Hindi',
        qualityLabel: '1080p',
        speedTag: 'Hindi',
        movieUrlTemplate: 'https://embed.vidrift.net/embed/movie/{tmdbId}?lang=hi',
        tvUrlTemplate: 'https://embed.vidrift.net/embed/tv/{tmdbId}/{season}/{episode}?lang=hi',
        animeUrlTemplate: 'https://embed.vidrift.net/embed/tv/{tmdbId}/{season}/{episode}?lang=hi',
        enabled: true,
        priority: 1,
        isDefaultFallback: false
      },
      {
        id: 'widrift_hd',
        providerId: 'widrift',
        name: 'Widrift HD',
        badge: 'VIDRIFT',
        languageCode: 'en',
        languageLabel: 'Original',
        qualityLabel: '1080p',
        speedTag: 'HLS',
        movieUrlTemplate: 'https://embed.vidrift.net/embed/movie/{tmdbId}',
        tvUrlTemplate: 'https://embed.vidrift.net/embed/tv/{tmdbId}/{season}/{episode}',
        animeUrlTemplate: 'https://embed.vidrift.net/embed/tv/{tmdbId}/{season}/{episode}',
        enabled: true,
        priority: 7,
        isDefaultFallback: true
      }
    ]
  },
  {
    id: 'autoembed_me',
    name: 'AutoEmbed',
    badge: 'AUTOEMBED',
    description: 'Active AutoEmbed ME multi-audio mirror (frame-ancestors *)',
    enabled: true,
    priority: 2,
    supportsMovies: true,
    supportsTv: true,
    supportsAnime: true,
    servers: [
      {
        id: 'autoembed_me_multi',
        providerId: 'autoembed_me',
        name: 'AutoEmbed Multi',
        badge: 'AUTOEMBED',
        languageCode: 'multi',
        languageLabel: 'Multi',
        qualityLabel: '1080p',
        speedTag: 'Fast',
        movieUrlTemplate: 'https://autoembed.me/movie/tmdb/{tmdbId}',
        tvUrlTemplate: 'https://autoembed.me/tv/tmdb/{tmdbId}-{season}-{episode}',
        animeUrlTemplate: 'https://autoembed.me/tv/tmdb/{tmdbId}-{season}-{episode}',
        enabled: true,
        priority: 2,
        isDefaultFallback: true
      }
    ]
  },
  {
    id: 'nebula',
    name: 'Nebula',
    badge: 'VIDLINK',
    description: 'High-speed multi-audio HLS player (VidLink)',
    enabled: true,
    priority: 3,
    supportsMovies: true,
    supportsTv: true,
    supportsAnime: true,
    servers: [
      {
        id: 'nebula_multi',
        providerId: 'nebula',
        name: 'Nebula (VidLink)',
        badge: 'VIDLINK',
        languageCode: 'multi',
        languageLabel: 'Multi',
        qualityLabel: '1080p',
        speedTag: 'HLS',
        movieUrlTemplate: 'https://vidlink.pro/movie/{tmdbId}?autoplay=true',
        tvUrlTemplate: 'https://vidlink.pro/tv/{tmdbId}/{season}/{episode}?autoplay=true',
        animeUrlTemplate: 'https://vidlink.pro/tv/{tmdbId}/{season}/{episode}?autoplay=true',
        enabled: true,
        priority: 3,
        isDefaultFallback: true
      }
    ]
  },
  {
    id: 'widnest',
    name: 'VidNest',
    badge: 'VIDNEST',
    description: 'VidNest ORG movies, TV & anime player',
    enabled: true,
    priority: 4,
    supportsMovies: true,
    supportsTv: true,
    supportsAnime: true,
    servers: [
      {
        id: 'widnest_main',
        providerId: 'widnest',
        name: 'VidNest Multi',
        badge: 'VIDNEST',
        languageCode: 'multi',
        languageLabel: 'Multi',
        qualityLabel: '1080p',
        speedTag: 'HLS',
        movieUrlTemplate: 'https://vidnest.org/movie/{tmdbId}',
        tvUrlTemplate: 'https://vidnest.org/tv/{tmdbId}/{season}/{episode}',
        animeUrlTemplate: 'https://vidnest.org/anime/{anilistId}/{episode}/sub',
        enabled: true,
        priority: 4,
        isDefaultFallback: true
      }
    ]
  },
  {
    id: 'vidrock',
    name: 'VidRock',
    badge: 'VIDROCK',
    description: 'Multi-server adaptive embed',
    enabled: true,
    priority: 5,
    supportsMovies: true,
    supportsTv: true,
    supportsAnime: true,
    servers: [
      {
        id: 'vidrock_multi',
        providerId: 'vidrock',
        name: 'VidRock',
        badge: 'VIDROCK',
        languageCode: 'multi',
        languageLabel: 'Multi',
        qualityLabel: '1080p',
        speedTag: 'Fast',
        movieUrlTemplate: 'https://vidrock.net/embed/movie/{tmdbId}',
        tvUrlTemplate: 'https://vidrock.net/embed/tv/{tmdbId}/{season}/{episode}',
        animeUrlTemplate: 'https://vidrock.net/embed/tv/{tmdbId}/{season}/{episode}',
        enabled: true,
        priority: 5,
        isDefaultFallback: true
      }
    ]
  },
  {
    id: 'vidsrc_to',
    name: 'VidSrc To',
    badge: 'VIDSRC',
    description: 'Core multi-language HLS mirror',
    enabled: true,
    priority: 5,
    supportsMovies: true,
    supportsTv: true,
    supportsAnime: true,
    servers: [
      {
        id: 'vidsrc_to_multi',
        providerId: 'vidsrc_to',
        name: 'VidSrc To',
        badge: 'VIDSRC',
        languageCode: 'multi',
        languageLabel: 'Multi',
        qualityLabel: '1080p',
        speedTag: 'HLS',
        movieUrlTemplate: 'https://vidsrc.to/embed/movie/{tmdbId}',
        tvUrlTemplate: 'https://vidsrc.to/embed/tv/{tmdbId}/{season}/{episode}',
        animeUrlTemplate: 'https://vidsrc.to/embed/tv/{tmdbId}/{season}/{episode}',
        enabled: true,
        priority: 5,
        isDefaultFallback: true
      }
    ]
  },
  {
    id: 'vidsrc_me',
    name: 'VidSrc SH',
    badge: 'VIDSRC',
    description: 'Stable global VidSrc SH mirror (moved from vidsrc.me)',
    enabled: true,
    priority: 6,
    supportsMovies: true,
    supportsTv: true,
    supportsAnime: true,
    servers: [
      {
        id: 'vidsrc_me_multi',
        providerId: 'vidsrc_me',
        name: 'VidSrc SH',
        badge: 'VIDSRC',
        languageCode: 'multi',
        languageLabel: 'Multi',
        qualityLabel: '1080p',
        speedTag: 'Stable',
        movieUrlTemplate: 'https://vidsrc.sh/embed/movie?tmdb={tmdbId}',
        tvUrlTemplate: 'https://vidsrc.sh/embed/tv?tmdb={tmdbId}&season={season}&episode={episode}',
        animeUrlTemplate: 'https://vidsrc.sh/embed/tv?tmdb={tmdbId}&season={season}&episode={episode}',
        enabled: true,
        priority: 6,
        isDefaultFallback: true
      }
    ]
  },
  {
    id: 'cinesrc',
    name: 'CineSrc',
    badge: 'CINESRC',
    description: 'Multi-server adaptive embed',
    enabled: true,
    priority: 6,
    supportsMovies: true,
    supportsTv: true,
    supportsAnime: true,
    servers: [
      {
        id: 'cinesrc_multi',
        providerId: 'cinesrc',
        name: 'CineSrc',
        badge: 'CINESRC',
        languageCode: 'multi',
        languageLabel: 'Multi',
        qualityLabel: '1080p',
        speedTag: 'HLS',
        movieUrlTemplate: 'https://cinesrc.st/embed/movie/{tmdbId}',
        tvUrlTemplate: 'https://cinesrc.st/embed/tv/{tmdbId}?s={season}&e={episode}',
        animeUrlTemplate: 'https://cinesrc.st/embed/tv/{tmdbId}?s={season}&e={episode}',
        enabled: true,
        priority: 6,
        isDefaultFallback: true
      }
    ]
  },
  {
    id: 'analyst',
    name: 'Analyst',
    badge: 'ANILIST',
    description: 'AniList mapped anime Sub & Dub node (VidNest ORG)',
    enabled: true,
    priority: 2,
    supportsMovies: false,
    supportsTv: false,
    supportsAnime: true,
    servers: [
      {
        id: 'analyst_sub',
        providerId: 'analyst',
        name: 'Analyst Sub',
        badge: 'ANILIST',
        languageCode: 'ja',
        languageLabel: 'Japanese Sub',
        qualityLabel: '1080p',
        speedTag: 'Anime',
        movieUrlTemplate: 'https://vidnest.org/anime/{anilistId}/1/sub',
        tvUrlTemplate: 'https://vidnest.org/anime/{anilistId}/{episode}/sub',
        animeUrlTemplate: 'https://vidnest.org/anime/{anilistId}/{episode}/sub',
        requiresAniListId: true,
        enabled: true,
        priority: 2
      },
      {
        id: 'analyst_dub',
        providerId: 'analyst',
        name: 'Analyst Dub',
        badge: 'ANILIST',
        languageCode: 'en',
        languageLabel: 'English Dub',
        qualityLabel: '1080p',
        speedTag: 'Anime',
        movieUrlTemplate: 'https://vidnest.org/anime/{anilistId}/1/dub',
        tvUrlTemplate: 'https://vidnest.org/anime/{anilistId}/{episode}/dub',
        animeUrlTemplate: 'https://vidnest.org/anime/{anilistId}/{episode}/dub',
        requiresAniListId: true,
        enabled: true,
        priority: 3
      }
    ]
  },
  {
    id: 'vidprime',
    name: 'VidPrime',
    badge: 'BACKUP',
    description: 'Backup mirror (from VidSrc PM redirect)',
    enabled: true,
    priority: 9,
    supportsMovies: true,
    supportsTv: true,
    supportsAnime: true,
    servers: [
      {
        id: 'vidprime_multi',
        providerId: 'vidprime',
        name: 'VidPrime Backup',
        badge: 'BACKUP',
        languageCode: 'multi',
        languageLabel: 'Multi',
        qualityLabel: '1080p',
        speedTag: 'Backup',
        movieUrlTemplate: 'https://vidprime.top/movie/{tmdbId}',
        tvUrlTemplate: 'https://vidprime.top/tv/{tmdbId}/{season}/{episode}',
        animeUrlTemplate: 'https://vidprime.top/tv/{tmdbId}/{season}/{episode}',
        enabled: true,
        priority: 9,
        isDefaultFallback: true
      }
    ]
  }
];

export function flattenProviders(providers: ServerProvider[]): ServerConfig[] {
  const out: ServerConfig[] = [];
  for (const p of providers) {
    if (!p.enabled) continue;
    for (const s of p.servers) {
      if (!s.enabled) continue;
      if (isBlockedUrl(s.movieUrlTemplate)) continue;
      out.push({
        ...s,
        badge: s.badge || p.badge || 'HD'
      });
    }
  }
  return out;
}

export function mergeRemoteProviders(remoteJson: unknown): ServerProvider[] {
  const map = new Map<string, ServerProvider>();
  for (const p of BUILTIN_PROVIDERS) {
    map.set(p.id, { ...p, servers: p.servers.map((s) => ({ ...s })) });
  }

  if (!remoteJson || typeof remoteJson !== 'object') return Array.from(map.values());
  const rawProviders = (remoteJson as { providers?: unknown[] }).providers;
  if (!Array.isArray(rawProviders)) return Array.from(map.values());

  for (const item of rawProviders) {
    if (!item || typeof item !== 'object') continue;
    const rp = item as Partial<ServerProvider> & { servers?: Partial<ServerConfig>[] };
    if (!rp.id || !rp.name || rp.enabled === false) continue;
    if (rp.id === 'zenith' || rp.id === 'orion') continue;

    const normalizedId = rp.id === 'autoembed_co' ? 'autoembed_me' : rp.id === 'vidsrc_pm' ? 'vidprime' : rp.id;
    const existing = map.get(normalizedId);
    const mergedServers: ServerConfig[] = [];

    if (Array.isArray(rp.servers)) {
      for (const rs of rp.servers) {
        if (!rs.id || !rs.movieUrlTemplate || rs.enabled === false) continue;
        const movieUrl = normalizeEmbedTemplate(rs.movieUrlTemplate);
        const tvUrl = normalizeEmbedTemplate(rs.tvUrlTemplate || rs.movieUrlTemplate);
        const animeUrl = rs.animeUrlTemplate ? normalizeEmbedTemplate(rs.animeUrlTemplate) : undefined;
        if (isBlockedUrl(movieUrl) || isBlockedUrl(tvUrl)) continue;

        mergedServers.push({
          id: rs.id,
          providerId: normalizedId,
          name: rs.name || rs.id,
          badge: rp.badge || existing?.badge || 'HD',
          languageCode: rs.languageCode || 'multi',
          languageLabel: rs.languageLabel || 'Multi',
          qualityLabel: rs.qualityLabel || '1080p',
          speedTag: rs.speedTag || 'HD',
          movieUrlTemplate: movieUrl,
          tvUrlTemplate: tvUrl,
          animeUrlTemplate: animeUrl && !isBlockedUrl(animeUrl) ? animeUrl : undefined,
          requiresAniListId: Boolean(rs.requiresAniListId),
          requiresAtlasMapping: Boolean(rs.requiresAtlasMapping),
          enabled: true,
          priority: existing?.priority ?? (typeof rs.priority === 'number' ? rs.priority : 10),
          isDefaultFallback: Boolean(rs.isDefaultFallback)
        });
      }
    }

    // Preserve baseline Hindi/verified servers even if remote config omits them
    if (existing) {
      for (const baseSrv of existing.servers) {
        if (!mergedServers.some((m) => m.id === baseSrv.id)) {
          mergedServers.unshift(baseSrv);
        }
      }
    }

    if (mergedServers.length > 0) {
      // Deduplicate identical URL templates inside the same provider
      const seen = new Set<string>();
      const deduped = mergedServers.filter((srv) => {
        const key = `${srv.movieUrlTemplate}|${srv.tvUrlTemplate}|${srv.animeUrlTemplate || ''}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      map.set(normalizedId, {
        id: normalizedId,
        name: existing?.name || rp.name,
        badge: rp.badge || existing?.badge || 'HD',
        description: rp.description || existing?.description || '',
        enabled: true,
        priority: existing?.priority ?? (typeof rp.priority === 'number' ? rp.priority : 10),
        supportsMovies: rp.supportsMovies !== false,
        supportsTv: rp.supportsTv !== false,
        supportsAnime: rp.supportsAnime !== false,
        servers: deduped
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => a.priority - b.priority);
}

export async function fetchRemoteRegistry(url: string = API_CONFIG.REMOTE_SERVERS_JSON_URL): Promise<ServerProvider[]> {
  const clean = (url || '').trim();
  if (!clean.startsWith('https://')) throw new Error('Invalid remote registry URL');
  const res = await fetch(clean, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return mergeRemoteProviders(data);
}

export function resolveEmbedUrl(server: ServerConfig, ctx: PlaybackContext): string | null {
  const { media, season, episode, backupTmdbId } = ctx;
  const effectiveTmdbId = media.kind === 'anime' ? (backupTmdbId || (media.tmdbId > 0 ? media.tmdbId : 0)) : media.tmdbId;
  const effectiveAniListId = media.anilistId || (media.kind === 'anime' && media.id > 0 ? media.id : 0);

  let template =
    media.kind === 'movie'
      ? server.movieUrlTemplate
      : media.kind === 'anime'
        ? server.animeUrlTemplate || server.tvUrlTemplate
        : server.tvUrlTemplate;

  if (!template) return null;
  if (template.includes('{anilistId}') && !effectiveAniListId) return null;
  if (template.includes('{tmdbId}') && !effectiveTmdbId) return null;
  if (server.requiresAniListId && !effectiveAniListId) return null;

  return template
    .split('{tmdbId}').join(String(effectiveTmdbId || ''))
    .split('{anilistId}').join(String(effectiveAniListId || ''))
    .split('{season}').join(String(Math.max(1, season || 1)))
    .split('{episode}').join(String(Math.max(1, episode || 1)));
}

export function rankServersForPlayback(
  allServers: ServerConfig[],
  ctx: PlaybackContext,
  audioPriority: AudioPriorityMode,
  defaultServerId: string,
  disabledServerIds: string[]
): ServerConfig[] {
  const disabledSet = new Set(disabledServerIds);
  const available = allServers.filter((srv) => {
    if (!srv.enabled || disabledSet.has(srv.id)) return false;
    return resolveEmbedUrl(srv, ctx) !== null;
  });

  const origLang = (ctx.media.originalLanguage || '').toLowerCase();

  return available.sort((a, b) => {
    const aDef = defaultServerId && a.id === defaultServerId ? 1 : 0;
    const bDef = defaultServerId && b.id === defaultServerId ? 1 : 0;
    if (aDef !== bDef) return bDef - aDef;

    const scoreLang = (s: ServerConfig): number => {
      const code = (s.languageCode || '').toLowerCase();
      if (audioPriority === 'hi_first') {
        if (code === 'hi') return 0;
        if (code === 'multi') return 1;
        if (code === 'en') return 2;
        return 3;
      }
      if (audioPriority === 'multi_en') {
        if (code === 'multi') return 0;
        if (code === 'en') return 1;
        if (code === 'hi') return 2;
        return 3;
      }
      if (origLang === 'hi') {
        if (code === 'hi') return 0;
        if (code === 'multi') return 1;
        return 2;
      }
      if (origLang === 'ja' && ctx.media.kind === 'anime') {
        if (code === 'ja') return 0;
        if (code === 'hi') return 1;
        if (code === 'multi') return 2;
        return 3;
      }
      if (code === 'hi') return 0;
      if (code === 'multi') return 1;
      if (code === 'en') return 2;
      return 3;
    };

    const la = scoreLang(a);
    const lb = scoreLang(b);
    if (la !== lb) return la - lb;

    return a.priority - b.priority;
  });
}
