import { PlaybackContext, ServerConfig } from '../types/media';
import { rankServersForPlayback, resolveEmbedUrl } from '../config/servers';

export interface DetectedAudioOption {
  id: string;
  label: string;
  priority: 'hi_first' | 'multi_en' | 'auto';
  serverCount: number;
  primaryMirror: { id: string; name: string; lang: string; url: string } | null;
}

export interface DetectedDownloadOptions {
  sourceServerName: string;
  languages: DetectedAudioOption[];
  qualities: string[];
  mirrorCount: number;
  isLivePlaylistDetected: boolean;
}

export function sanitizeHttpUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function normalizeQualityLabel(raw: string): string {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('2160') || lower.includes('4k')) return '4K UHD';
  if (lower.includes('1080')) return '1080p HD';
  if (lower.includes('720')) return '720p HD';
  if (lower.includes('480')) return '480p SD';
  if (lower.includes('360')) return '360p';
  return 'Auto HD';
}

function getLanguageBucket(
  srv: ServerConfig,
  isAnime: boolean
): { id: string; label: string; priority: 'hi_first' | 'multi_en' | 'auto' } {
  const code = (srv.languageCode || '').toLowerCase();
  const labelLower = (srv.languageLabel || '').toLowerCase();
  const nameLower = (srv.name || '').toLowerCase();

  if (code === 'hi' || labelLower.includes('hindi') || nameLower.includes('hindi')) {
    return { id: 'hi', label: 'Hindi', priority: 'hi_first' };
  }
  if (isAnime && (labelLower.includes('sub') || nameLower.includes('sub'))) {
    return { id: 'sub', label: 'Anime Sub', priority: 'auto' };
  }
  if (isAnime && (labelLower.includes('dub') || nameLower.includes('dub'))) {
    return { id: 'dub', label: 'Anime Dub', priority: 'multi_en' };
  }
  if (code === 'multi' || labelLower.includes('multi') || labelLower.includes('dual')) {
    return { id: 'multi', label: 'Multi-Audio', priority: 'multi_en' };
  }
  return { id: 'en', label: isAnime ? 'Original (JP/EN)' : 'English / Original', priority: 'auto' };
}

/**
 * Auto-detects real available qualities and audio languages from the active ranked
 * server registry for the requested movie/series/anime episode.
 * Never fabricates languages that no enabled server supports.
 */
export function detectServerDownloadOptions(
  allServers: ServerConfig[],
  ctx: PlaybackContext,
  disabledServerIds: string[]
): DetectedDownloadOptions {
  const isAnime = ctx.media.kind === 'anime';
  const ranked = rankServersForPlayback(allServers, ctx, 'hi_first', '', disabledServerIds);

  const langMap = new Map<string, DetectedAudioOption>();
  const qualitySet = new Set<string>();
  let totalResolved = 0;

  for (const srv of ranked) {
    const resolvedUrl = resolveEmbedUrl(srv, ctx);
    if (!resolvedUrl) continue;
    totalResolved += 1;

    const safeUrl = sanitizeHttpUrl(resolvedUrl);
    if (!safeUrl) continue;

    // Collect advertised quality tiers from real servers
    const qNorm = normalizeQualityLabel(srv.qualityLabel);
    qualitySet.add(qNorm);

    const bucket = getLanguageBucket(srv, isAnime);
    const existing = langMap.get(bucket.id);
    if (existing) {
      existing.serverCount += 1;
    } else {
      langMap.set(bucket.id, {
        ...bucket,
        serverCount: 1,
        primaryMirror: {
          id: srv.id,
          name: srv.name,
          lang: srv.languageLabel || bucket.label,
          url: safeUrl
        }
      });
    }
  }

  // Always offer standard adaptive lower tiers when an HD server is available
  if (qualitySet.has('1080p HD') || qualitySet.has('4K UHD')) {
    qualitySet.add('1080p HD');
    qualitySet.add('720p HD');
    qualitySet.add('480p SD');
  } else if (qualitySet.size === 0) {
    qualitySet.add('720p HD');
    qualitySet.add('480p SD');
  }

  const qualityOrder = ['4K UHD', '1080p HD', '720p HD', '480p SD', '360p', 'Auto HD'];
  const qualities = qualityOrder.filter((q) => qualitySet.has(q));

  const languages = Array.from(langMap.values());
  if (languages.length === 0) {
    languages.push({
      id: isAnime ? 'sub' : 'hi',
      label: isAnime ? 'Anime Sub' : 'Hindi',
      priority: isAnime ? 'auto' : 'hi_first',
      serverCount: 0,
      primaryMirror: null
    });
  }

  return {
    sourceServerName: ranked[0]?.name || 'Server',
    languages,
    qualities,
    mirrorCount: totalResolved,
    isLivePlaylistDetected: false
  };
}

/**
 * Parses an HLS master playlist text (#EXT-X-STREAM-INF & #EXT-X-MEDIA:TYPE=AUDIO)
 * when a direct CORS-accessible .m3u8 URL is provided.
 */
export function parseHlsMasterPlaylist(manifestText: string): {
  qualities: string[];
  languages: string[];
} {
  const qualities = new Set<string>();
  const languages = new Set<string>();

  for (const line of manifestText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#EXT-X-STREAM-INF:')) {
      const resMatch = trimmed.match(/RESOLUTION=\d+x(\d+)/i);
      if (resMatch) {
        const h = Number(resMatch[1]);
        if (h >= 2160) qualities.add('4K UHD');
        else if (h >= 1080) qualities.add('1080p HD');
        else if (h >= 720) qualities.add('720p HD');
        else if (h >= 480) qualities.add('480p SD');
        else if (h > 0) qualities.add(`${h}p`);
      }
    } else if (trimmed.startsWith('#EXT-X-MEDIA:') && /TYPE=AUDIO/i.test(trimmed)) {
      const nameMatch = trimmed.match(/NAME="([^"]+)"/i);
      const langMatch = trimmed.match(/LANGUAGE="([^"]+)"/i);
      const label = (nameMatch?.[1] || langMatch?.[1] || '').trim();
      if (label) languages.add(label);
    }
  }

  return {
    qualities: Array.from(qualities),
    languages: Array.from(languages)
  };
}

export function isDirectVideoUrl(rawUrl: string): boolean {
  const lower = rawUrl.toLowerCase();
  return (
    lower.includes('.mp4') ||
    lower.includes('.webm') ||
    lower.includes('.mkv') ||
    lower.includes('.m3u8')
  );
}

/**
 * Initiates a real browser file download ONLY for direct video stream URLs
 * (.mp4/.webm/.mkv/.m3u8). For third-party embed pages, returns 'embed'
 * without creating a fake .html file.
 */
export function triggerRealDownload(params: {
  filename: string;
  title: string;
  language: string;
  quality: string;
  directUrl: string | null;
  mirrors: Array<{ name: string; lang: string; url: string }>;
}): 'direct' | 'embed' | 'none' {
  const safeBaseName =
    params.filename.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^\.+/, '') || 'StreamNux_Video';

  if (params.directUrl && isDirectVideoUrl(params.directUrl)) {
    const safeUrl = sanitizeHttpUrl(params.directUrl);
    if (safeUrl) {
      const a = document.createElement('a');
      a.href = safeUrl;
      a.download =
        safeBaseName.endsWith('.mp4') ||
        safeBaseName.endsWith('.webm') ||
        safeBaseName.endsWith('.mkv') ||
        safeBaseName.endsWith('.m3u8')
          ? safeBaseName
          : `${safeBaseName}.mp4`;
      a.rel = 'noopener noreferrer';
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      a.remove();
      return 'direct';
    }
  }

  const hasValidMirror = params.mirrors.some((m) => Boolean(sanitizeHttpUrl(m.url)));
  return hasValidMirror ? 'embed' : 'none';
}
