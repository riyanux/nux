import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Maximize2,
  RefreshCw,
  Server,
  Shield,
  ShieldOff,
  Shuffle,
  SkipForward
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaSummary } from '../types/media';
import {
  QUICK_TV_STORY_CATEGORIES,
  QuickTvStoryCategory,
  fetchQuickTvStories
} from '../services/tmdb';
import { resolveEmbedUrl } from '../config/servers';
import {
  AdBannerSlot,
  AdHighCpmSlot,
  AdSmartlinkCard,
  pushStreamPopunderAd
} from '../components/AdSlots';
import { tr } from '../utils/i18n';

export const QuickTvView: React.FC = () => {
  const { allServers, settings, updateSettings, openPlayer, openDownload, streamAdsAllowed, showToast } = useApp();
  const lang = settings.appLanguage;

  const [category, setCategory] = useState<QuickTvStoryCategory>('trending_kahani');
  const [stories, setStories] = useState<MediaSummary[]>([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedServerId, setSelectedServerId] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [iframeLoading, setIframeLoading] = useState(true);

  const disabledSet = useMemo(
    () => new Set(settings.disabledServerIds || []),
    [settings.disabledServerIds]
  );

  // Live TV/Drama servers sorted Hindi-priority first
  const dramaServers = useMemo(() => {
    return allServers
      .filter((s) => s.enabled && !disabledSet.has(s.id) && Boolean(s.tvUrlTemplate) && !s.requiresAniListId)
      .slice()
      .sort((a, b) => {
        const aHindi = a.languageCode === 'hi' || a.languageLabel.toLowerCase().includes('hindi') ? 0 : 1;
        const bHindi = b.languageCode === 'hi' || b.languageLabel.toLowerCase().includes('hindi') ? 0 : 1;
        if (aHindi !== bHindi) return aHindi - bHindi;
        return a.priority - b.priority;
      });
  }, [allServers, disabledSet]);

  const activeServer = useMemo(() => {
    if (dramaServers.length === 0) return null;
    if (selectedServerId) {
      const found = dramaServers.find((s) => s.id === selectedServerId);
      if (found) return found;
    }
    const pref = dramaServers.find((s) => s.id === settings.defaultServerId);
    return pref || dramaServers[0];
  }, [dramaServers, selectedServerId, settings.defaultServerId]);

  const loadStories = useCallback(
    async (targetCategory: QuickTvStoryCategory, targetPage: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetchQuickTvStories(targetCategory, targetPage);
        setStories((prev) => {
          if (!append) return res.items;
          const seen = new Set(prev.map((m) => m.tmdbId));
          return [...prev, ...res.items.filter((m) => !seen.has(m.tmdbId))];
        });
        setPage(targetPage);
        setHasNextPage(res.hasNextPage);
        if (!append) setActiveIdx(0);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to fetch stories from server.';
        setErrorMsg(message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadStories(category, 1, false);
  }, [category, loadStories]);

  const activeMedia = stories[activeIdx % Math.max(1, stories.length)] || null;

  const playbackCtx = useMemo(
    () =>
      activeMedia
        ? {
            media: activeMedia,
            season: 1,
            episode: 1,
            totalEpisodes: 20
          }
        : null,
    [activeMedia]
  );

  const embedUrl = activeServer && playbackCtx ? resolveEmbedUrl(activeServer, playbackCtx) : null;

  useEffect(() => {
    setIframeLoading(true);
    const t = window.setTimeout(() => setIframeLoading(false), 5000);
    return () => window.clearTimeout(t);
  }, [activeMedia?.id, activeServer?.id, reloadNonce]);

  const switchStory = (nextIdx: number) => {
    if (stories.length === 0) return;
    if (streamAdsAllowed) pushStreamPopunderAd();
    setActiveIdx((nextIdx + stories.length) % stories.length);
  };

  const handleShuffle = () => {
    if (stories.length <= 1) return;
    const rnd = Math.floor(Math.random() * stories.length);
    switchStory(rnd === activeIdx ? (rnd + 1) % stories.length : rnd);
  };

  const cycleServer = () => {
    if (dramaServers.length <= 1 || !activeServer) return;
    if (streamAdsAllowed) pushStreamPopunderAd();
    const cur = dramaServers.findIndex((s) => s.id === activeServer.id);
    const next = dramaServers[(cur + 1) % dramaServers.length];
    setSelectedServerId(next.id);
    showToast(tr(lang, `Switched to ${next.name}`, `${next.name} server chalu hua`));
  };

  const activeCategoryMeta =
    QUICK_TV_STORY_CATEGORIES.find((c) => c.id === category) || QUICK_TV_STORY_CATEGORIES[0];

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 12
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-display)',
              fontSize: '1.65rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <BookOpen size={22} color="var(--gold)" />
            {tr(lang, 'Quick TV — Kahani, Serials & Drama', 'Quick TV — Kahani aur Drama')}
          </h1>
          <p className="section-subtitle" style={{ margin: '2px 0 0' }}>
            {tr(
              lang,
              'Live server-fetched Hindi Dramas, Daily Serials, Love Stories, Crime Kahani, K-Drama & C-Drama',
              'Server se live Hindi Drama, Serial, Love Story, Crime Kahani, K-Drama aur C-Drama dekho'
            )}
          </p>
        </div>

        <button type="button" className="btn btn-sm btn-primary" onClick={handleShuffle} disabled={stories.length <= 1}>
          <Shuffle size={15} />
          {tr(lang, 'Next Story', 'Random Kahani')}
        </button>
      </div>

      {/* Category chips — only Kahani, Serials & Drama (no All Channels / TV Series / Anime / Bollywood / Hollywood) */}
      <div className="chip-row" style={{ marginBottom: 10 }}>
        {QUICK_TV_STORY_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`chip ${category === cat.id ? 'active' : ''}`}
            onClick={() => setCategory(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Live Quick TV Drama Server switcher */}
      {dramaServers.length > 0 && (
        <div
          className="panel"
          style={{
            padding: '10px 12px',
            borderRadius: 14,
            marginBottom: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 8
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.78rem',
                fontWeight: 700,
                color: 'var(--text-muted)'
              }}
            >
              <Server size={14} color="var(--primary)" />
              {tr(
                lang,
                `Quick TV Drama Servers (${dramaServers.length} Live)`,
                `Drama Servers (${dramaServers.length} Chalu)`
              )}
            </span>
            {activeServer && (
              <span className="badge badge-hindi" style={{ fontSize: '0.68rem' }}>
                {activeServer.name} · {activeServer.languageLabel}
              </span>
            )}
          </div>
          <div className="chip-row" style={{ marginBottom: 0 }}>
            {dramaServers.map((srv) => {
              const selected = activeServer?.id === srv.id;
              return (
                <button
                  key={srv.id}
                  type="button"
                  className={`chip ${selected ? 'active' : ''}`}
                  style={{ fontSize: '0.75rem', padding: '5px 11px' }}
                  onClick={() => {
                    if (streamAdsAllowed) pushStreamPopunderAd();
                    setSelectedServerId(srv.id);
                    showToast(tr(lang, `Server: ${srv.name}`, `Server badla: ${srv.name}`));
                  }}
                >
                  {srv.name}
                  {srv.languageCode === 'hi' || srv.languageLabel.toLowerCase().includes('hindi') ? ' · HI' : ''}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loading ? (
        <div className="skeleton" style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: 20, marginBottom: 14 }} />
      ) : errorMsg && stories.length === 0 ? (
        <section className="panel" style={{ padding: 20, borderRadius: 18, marginBottom: 16, textAlign: 'center' }}>
          <p style={{ margin: '0 0 12px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{errorMsg}</p>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => void loadStories(category, 1, false)}>
            <RefreshCw size={15} />
            {tr(lang, 'Retry Server', 'Dobara Try Karo')}
          </button>
        </section>
      ) : activeMedia && playbackCtx ? (
        <section className="panel" style={{ padding: 12, borderRadius: 20, marginBottom: 16 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 10
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span className="badge badge-hindi">
                EP 01 · #{String((activeIdx % stories.length) + 1).padStart(2, '0')}
              </span>
              <strong
                style={{
                  fontSize: '0.98rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {activeMedia.title}
              </strong>
              <span className="badge badge-server">{activeCategoryMeta.label}</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {activeServer ? `${activeServer.name} · ${activeServer.languageLabel}` : 'No server'}
            </span>
          </div>

          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16 / 9',
              borderRadius: 14,
              overflow: 'hidden',
              background: '#0A1016'
            }}
          >
            {iframeLoading && embedUrl && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  background: 'rgba(10,16,22,0.82)',
                  color: '#FFF',
                  pointerEvents: 'none'
                }}
              >
                <Loader2 size={28} style={{ animation: 'snx-spin 0.9s linear infinite' }} />
                <span style={{ fontSize: '0.84rem' }}>{activeMedia.title}</span>
              </div>
            )}

            {embedUrl ? (
              <iframe
                key={`qtv-story-${activeMedia.id}-${activeServer?.id}-${reloadNonce}-${settings.strictPopupShield}`}
                src={embedUrl}
                title={`Quick TV ${activeMedia.title}`}
                style={{ width: '100%', height: '100%', border: 'none' }}
                allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                onLoad={() => setIframeLoading(false)}
                sandbox={
                  settings.strictPopupShield
                    ? 'allow-scripts allow-same-origin allow-forms allow-presentation'
                    : undefined
                }
              />
            ) : (
              <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#B3C3CE', fontSize: '0.9rem' }}>
                {tr(lang, 'Select another server above to stream this drama.', 'Upar se dusra server chuno.')}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => switchStory(activeIdx - 1)}>
                <ChevronLeft size={16} />
                {tr(lang, 'Prev', 'Pichla')}
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => switchStory(activeIdx + 1)}>
                {tr(lang, 'Next', 'Agla')}
                <ChevronRight size={16} />
              </button>
              <button type="button" className="btn btn-sm btn-secondary" onClick={cycleServer}>
                <SkipForward size={15} />
                {tr(lang, 'Switch Server', 'Server Badlo')}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${settings.strictPopupShield ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  const next = !settings.strictPopupShield;
                  updateSettings({ strictPopupShield: next });
                  setIframeLoading(true);
                }}
                aria-label="Toggle sandbox shield"
              >
                {settings.strictPopupShield ? <Shield size={15} /> : <ShieldOff size={15} />}
                {settings.strictPopupShield ? 'Shield ON' : 'Shield'}
              </button>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setReloadNonce((n) => n + 1)} aria-label="Reload stream">
                <RefreshCw size={15} />
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => openDownload(playbackCtx)}>
                <Download size={15} />
                {tr(lang, 'Download', 'Download')}
              </button>
              <button type="button" className="btn btn-sm btn-crimson" onClick={() => openPlayer(playbackCtx)}>
                <Maximize2 size={15} />
                {tr(lang, 'Full Player', 'Full Player')}
              </button>
            </div>
          </div>
          {settings.strictPopupShield && (
            <p style={{ margin: '8px 0 0', fontSize: '0.76rem', color: 'var(--error)' }}>
              {tr(
                lang,
                'Shield ON enables iframe sandbox. If a server shows "Please Disable Sandbox", tap Shield ON above to turn it off.',
                'Shield ON se sandbox lagta hai. Agar "Please Disable Sandbox" likha aaye to upar Shield ON button daba kar off kar do.'
              )}
            </p>
          )}
        </section>
      ) : null}

      <AdBannerSlot slotKey="quicktv-mid" />
      <AdSmartlinkCard slotKey="quicktv-smart" />

      <h2 className="section-title" style={{ margin: '18px 0 12px' }}>
        <span className="section-accent-bar" style={{ backgroundColor: 'var(--gold)' }} />
        {tr(
          lang,
          `${activeCategoryMeta.label} (${stories.length})`,
          `${activeCategoryMeta.label} (${stories.length} Live)`
        )}
      </h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
        {stories.map((item, idx) => {
          const isCurrent = idx === activeIdx % Math.max(1, stories.length);
          return (
            <button
              key={`${item.kind}:${item.id}`}
              type="button"
              onClick={() => {
                switchStory(idx);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="panel"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: 10,
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: isCurrent ? 'var(--primary)' : undefined,
                background: isCurrent ? 'var(--primary-container)' : undefined
              }}
            >
              {item.posterUrl ? (
                <img
                  src={item.posterUrl}
                  alt={item.title}
                  style={{ width: 42, height: 60, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                  loading="lazy"
                />
              ) : (
                <div style={{ width: 42, height: 60, borderRadius: 8, background: 'var(--surface-variant)', flexShrink: 0 }} />
              )}
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.66rem',
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    color: isCurrent ? 'var(--primary)' : 'var(--text-muted)'
                  }}
                >
                  #{String(idx + 1).padStart(2, '0')} · {item.releaseYear || 'DRAMA'}
                  {item.rating > 0 ? ` · ★${item.rating}` : ''}
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {item.title}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {hasNextPage && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 18 }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loadingMore}
            onClick={() => void loadStories(category, page + 1, true)}
          >
            {loadingMore && <Loader2 size={15} style={{ animation: 'snx-spin 0.9s linear infinite' }} />}
            {tr(lang, 'Load More Dramas', 'Aur Kahani Load Karo')}
          </button>
        </div>
      )}

      <AdHighCpmSlot slotKey="quicktv-bottom" />
    </div>
  );
};
