import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Loader2,
  Maximize,
  Maximize2,
  RefreshCw,
  RotateCw,
  Shield,
  ShieldOff,
  SkipForward,
  Star,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PlayerServerFilter } from '../types/media';
import { rankServersForPlayback, resolveEmbedUrl } from '../config/servers';
import { resolveBackupTmdbIdForAnime } from '../services/tmdb';
import { ADSTERRA_CONFIG } from '../config/apiConfig';
import { formatLanguageShort, tr } from '../utils/i18n';
import { AdBannerSlot, AdSmartlinkCard, pushStreamPopunderAd, StreamingAdBreakModal } from './AdSlots';

export const PlayerModal: React.FC = () => {
  const {
    playbackCtx,
    closePlayer,
    updatePlaybackEpisode,
    allServers,
    settings,
    updateSettings,
    showToast,
    streamAdsAllowed,
    openDownload,
    setActiveTab
  } = useApp();

  const [filter, setFilter] = useState<PlayerServerFilter>('all');
  const [selectedServerId, setSelectedServerId] = useState<string>('');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [iframeLoading, setIframeLoading] = useState(true);
  const [resolvedBackupTmdbId, setResolvedBackupTmdbId] = useState<number | null>(null);
  const [showAdBreak, setShowAdBreak] = useState(false);
  const [frameModeIdx, setFrameModeIdx] = useState(0);
  const [isLandscapeLocked, setIsLandscapeLocked] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const lang = settings.appLanguage;

  const FRAME_MODES = [
    { id: 'fit', label: 'Fit' },
    { id: 'fill', label: 'Fill' },
    { id: 'zoom', label: 'Zoom' },
    { id: 'fullzoom', label: '1.4×' },
    { id: '16:9', label: '16:9' },
    { id: '4:3', label: '4:3' }
  ] as const;
  const activeFrameMode = FRAME_MODES[frameModeIdx % FRAME_MODES.length];

  // Attempt AniList -> TMDB bridge so Hindi & Multi-audio servers work for Anime
  useEffect(() => {
    if (!playbackCtx) return;
    if (playbackCtx.backupTmdbId) {
      setResolvedBackupTmdbId(playbackCtx.backupTmdbId);
      return;
    }
    if (playbackCtx.media.kind !== 'anime' || playbackCtx.media.tmdbId > 0) {
      setResolvedBackupTmdbId(null);
      return;
    }
    let cancelled = false;
    resolveBackupTmdbIdForAnime(playbackCtx.media.title).then((id) => {
      if (!cancelled && id) setResolvedBackupTmdbId(id);
    });
    return () => {
      cancelled = true;
    };
  }, [playbackCtx]);

  const effectiveCtx = useMemo(() => {
    if (!playbackCtx) return null;
    return {
      ...playbackCtx,
      backupTmdbId: resolvedBackupTmdbId ?? playbackCtx.backupTmdbId ?? null
    };
  }, [playbackCtx, resolvedBackupTmdbId]);

  const rankedServers = useMemo(() => {
    if (!effectiveCtx) return [];
    return rankServersForPlayback(
      allServers,
      effectiveCtx,
      settings.audioPriority,
      settings.defaultServerId,
      settings.disabledServerIds
    );
  }, [allServers, effectiveCtx, settings.audioPriority, settings.defaultServerId, settings.disabledServerIds]);

  const filteredServers = useMemo(() => {
    if (filter === 'hi') {
      return rankedServers.filter((s) => (s.languageCode || '').toLowerCase() === 'hi');
    }
    if (filter === 'multi_en') {
      return rankedServers.filter((s) => {
        const c = (s.languageCode || '').toLowerCase();
        return c === 'multi' || c === 'en';
      });
    }
    return rankedServers;
  }, [rankedServers, filter]);

  // Select top-ranked Hindi/preferred server when opening new media
  useEffect(() => {
    if (!playbackCtx) {
      setSelectedServerId('');
      setFilter('all');
      setShowAdBreak(false);
      return;
    }
    if (rankedServers.length > 0 && !rankedServers.some((s) => s.id === selectedServerId)) {
      setSelectedServerId(rankedServers[0].id);
    }
  }, [playbackCtx, rankedServers, selectedServerId]);

  // Reset iframe loading spinner whenever source changes
  useEffect(() => {
    setIframeLoading(true);
    const fallback = window.setTimeout(() => setIframeLoading(false), 6000);
    return () => window.clearTimeout(fallback);
  }, [selectedServerId, playbackCtx?.season, playbackCtx?.episode, reloadNonce, settings.strictPopupShield]);

  // Push user's Popunder script + stream ad break after 90s (1.5 min) AND every 10 minutes
  // (Paused when user completes shares; does not reset on episode switch)
  const isPlayerOpen = Boolean(playbackCtx);
  useEffect(() => {
    if (!ADSTERRA_CONFIG.ADS_ENABLED || !isPlayerOpen || !streamAdsAllowed) {
      setShowAdBreak(false);
      return;
    }
    const initialTimer = window.setTimeout(() => {
      pushStreamPopunderAd();
      setShowAdBreak(true);
    }, ADSTERRA_CONFIG.STREAM_AD_INITIAL_DELAY_MS);
    const repeatTimer = window.setInterval(() => {
      pushStreamPopunderAd();
      setShowAdBreak(true);
    }, ADSTERRA_CONFIG.STREAM_AD_REPEAT_INTERVAL_MS);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(repeatTimer);
    };
  }, [isPlayerOpen, streamAdsAllowed]);

  useEffect(() => {
    if (!playbackCtx) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePlayer();
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsLandscapeLocked(false);
        try {
          (screen.orientation as ScreenOrientation & { unlock?: () => void })?.unlock?.();
        } catch {
          // ignore unsupported browser API
        }
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [playbackCtx, closePlayer]);

  if (!playbackCtx || !effectiveCtx) return null;

  const activeServer =
    rankedServers.find((s) => s.id === selectedServerId) || rankedServers[0] || null;
  const embedUrl = activeServer ? resolveEmbedUrl(activeServer, effectiveCtx) : null;
  const isEpisodic = playbackCtx.media.kind !== 'movie';
  const isDefault = activeServer ? settings.defaultServerId === activeServer.id : false;

  const handleNextServer = () => {
    if (streamAdsAllowed) pushStreamPopunderAd();
    const pool = filteredServers.length > 0 ? filteredServers : rankedServers;
    if (pool.length <= 1) return;
    const idx = pool.findIndex((s) => s.id === activeServer?.id);
    const next = pool[(idx + 1) % pool.length];
    setSelectedServerId(next.id);
    showToast(`${next.name} (${next.languageLabel})`);
  };

  const handleSetDefault = () => {
    if (!activeServer) return;
    updateSettings({ defaultServerId: activeServer.id });
    showToast(
      lang === 'hi_latn'
        ? `${activeServer.name} default server ban gaya`
        : `${activeServer.name} set as default`
    );
  };

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      try {
        (screen.orientation as ScreenOrientation & { unlock?: () => void })?.unlock?.();
      } catch {
        // ignore unsupported browser API
      }
      setIsLandscapeLocked(false);
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  const handleToggleLandscape = async () => {
    const next = !isLandscapeLocked;
    setIsLandscapeLocked(next);
    const el = stageRef.current;
    const ori = screen.orientation as ScreenOrientation & {
      lock?: (mode: string) => Promise<void>;
      unlock?: () => void;
    };
    if (next) {
      try {
        if (el && !document.fullscreenElement && el.requestFullscreen) {
          await el.requestFullscreen();
        }
        await ori?.lock?.('landscape');
      } catch {
        // Browser may block orientation lock; CSS rotated frame remains available
      }
      showToast(tr(lang, 'Landscape view ON', 'Landscape mode ON'));
    } else {
      try {
        ori?.unlock?.();
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore
      }
      showToast(tr(lang, 'Portrait view ON', 'Portrait mode ON'));
    }
  };

  const handleCycleFrameMode = () => {
    const nextIdx = (frameModeIdx + 1) % FRAME_MODES.length;
    setFrameModeIdx(nextIdx);
    showToast(tr(lang, `Frame: ${FRAME_MODES[nextIdx].label}`, `Frame: ${FRAME_MODES[nextIdx].label}`));
  };

  const hindiCount = rankedServers.filter((s) => (s.languageCode || '').toLowerCase() === 'hi').length;
  const multiEnCount = rankedServers.filter((s) => {
    const c = (s.languageCode || '').toLowerCase();
    return c === 'multi' || c === 'en';
  }).length;

  return (
    <div className="player-modal" role="dialog" aria-modal="true" aria-label={`Playing ${playbackCtx.media.title}`}>
      <div className="player-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#FFF', borderColor: 'rgba(255,255,255,0.12)' }}
            onClick={closePlayer}
            aria-label="Close player"
          >
            <X size={20} />
          </button>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.02rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '58vw' }}>
              {playbackCtx.media.title}
              {isEpisodic ? ` · S${playbackCtx.season} E${playbackCtx.episode}` : ''}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#9FB1BF', fontFamily: 'var(--font-mono)' }}>
              {activeServer
                ? `${activeServer.name} · ${activeServer.languageLabel} · ${activeServer.qualityLabel}`
                : tr(lang, 'No active server', 'Koi active server nahi mila')}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm btn-glass"
            onClick={handleCycleFrameMode}
            title="Adjust video frame (Fit / Fill / Zoom / 16:9 / 4:3)"
          >
            <Maximize size={14} />
            {activeFrameMode.label}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${isLandscapeLocked ? 'btn-primary' : 'btn-glass'}`}
            onClick={() => void handleToggleLandscape()}
            title="Rotate landscape / portrait"
            aria-label="Rotate landscape"
          >
            <RotateCw size={14} />
            {isLandscapeLocked ? 'Landscape' : 'Rotate'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${settings.strictPopupShield ? 'btn-primary' : 'btn-glass'}`}
            onClick={() => {
              const next = !settings.strictPopupShield;
              updateSettings({ strictPopupShield: next });
              showToast(
                next
                  ? tr(lang, 'Strict Popup Shield ON (turn off if a video refuses to load)', 'Strict Popup Shield ON (video na chale to band kar dein)')
                  : tr(lang, 'Popup Shield standard mode', 'Popup Shield standard mode')
              );
            }}
            title="Toggle iframe sandbox popup blocker"
          >
            {settings.strictPopupShield ? <Shield size={15} /> : <ShieldOff size={15} />}
            {settings.strictPopupShield ? 'Shield ON' : 'Shield'}
          </button>
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#FFF', borderColor: 'rgba(255,255,255,0.12)' }}
            onClick={handleFullscreen}
            aria-label="Toggle fullscreen"
          >
            <Maximize2 size={18} />
          </button>
        </div>
      </div>

      <div
        className="player-stage"
        ref={stageRef}
        style={{
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#000'
        }}
      >
        {iframeLoading && embedUrl && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 3,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              background: 'rgba(10, 16, 22, 0.86)',
              color: '#F8F4E8',
              pointerEvents: 'none'
            }}
          >
            <Loader2 size={32} style={{ animation: 'snx-spin 0.9s linear infinite' }} />
            <span style={{ fontSize: '0.88rem', color: '#B3C3CE' }}>
              {tr(lang, `Connecting to ${activeServer?.name || 'server'}...`, `${activeServer?.name || 'Server'} connect ho raha hai...`)}
            </span>
          </div>
        )}

        {embedUrl ? (
          <iframe
            key={`${activeServer?.id}-${playbackCtx.season}-${playbackCtx.episode}-${reloadNonce}-${settings.strictPopupShield}`}
            src={embedUrl}
            title={`${playbackCtx.media.title} player`}
            className="player-iframe"
            style={{
              width: activeFrameMode.id === '4:3' ? 'auto' : '100%',
              height: activeFrameMode.id === '16:9' ? 'auto' : '100%',
              maxWidth: '100%',
              maxHeight: '100%',
              aspectRatio:
                activeFrameMode.id === '16:9'
                  ? '16 / 9'
                  : activeFrameMode.id === '4:3'
                    ? '4 / 3'
                    : undefined,
              transform:
                activeFrameMode.id === 'zoom'
                  ? 'scale(1.22)'
                  : activeFrameMode.id === 'fullzoom'
                    ? 'scale(1.38)'
                    : activeFrameMode.id === 'fill'
                      ? 'scaleY(1.18)'
                      : undefined,
              transformOrigin: 'center center',
              transition: 'transform 180ms ease'
            }}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media; accelerometer; gyroscope; clipboard-write; web-share"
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
          <div style={{ height: '100%', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', color: '#B3C3CE' }}>
            <div>
              <p style={{ fontWeight: 700, fontSize: '1.05rem', color: '#FFF' }}>
                {tr(lang, 'No compatible server available for this title.', 'Is title ke liye server unavailable hai.')}
              </p>
              <p style={{ fontSize: '0.88rem' }}>
                {tr(lang, 'Try switching audio filter or enabling more servers in Settings.', 'Filter change karo ya Settings mein servers enable karo.')}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="player-controls">
        {/* Visible In-Stream Sponsor Strip (auto-hidden when Share stream ad-free reward is active) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <AdBannerSlot slotKey="player-stream-top" placement="stream" compact />
          <AdSmartlinkCard slotKey="player-stream-smart" placement="stream" compact />
        </div>

        {/* Quick actions row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={handleNextServer}>
              <SkipForward size={15} />
              {tr(lang, 'Next Server', 'Agla Server')}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-glass"
              onClick={() => setReloadNonce((n) => n + 1)}
            >
              <RefreshCw size={15} />
              {tr(lang, 'Reload', 'Reload')}
            </button>
            {activeServer && (
              <button
                type="button"
                className={`btn btn-sm ${isDefault ? 'btn-crimson' : 'btn-glass'}`}
                onClick={handleSetDefault}
              >
                <Star size={14} fill={isDefault ? 'currentColor' : 'none'} />
                {isDefault ? tr(lang, 'Default', 'Default') : tr(lang, 'Set Default', 'Default Banao')}
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm btn-glass"
              onClick={() => openDownload(effectiveCtx)}
            >
              <Download size={14} />
              {tr(lang, 'Download', 'Download')}
            </button>
            {embedUrl && (
              <a
                href={embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-glass"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={14} />
                {tr(lang, 'Open Tab', 'Naye Tab Mein')}
              </a>
            )}
          </div>

          {isEpisodic && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-sm btn-glass"
                disabled={playbackCtx.episode <= 1}
                onClick={() => updatePlaybackEpisode(playbackCtx.season, Math.max(1, playbackCtx.episode - 1))}
              >
                <ChevronLeft size={16} />
                Prev Ep
              </button>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: '#B3C3CE' }}>
                E{playbackCtx.episode}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-glass"
                onClick={() => updatePlaybackEpisode(playbackCtx.season, playbackCtx.episode + 1)}
              >
                Next Ep
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Language filter tabs */}
        <div className="chip-row" style={{ paddingBottom: 2 }}>
          <button
            type="button"
            className={`server-chip ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            {tr(lang, `All (${rankedServers.length})`, `Sab (${rankedServers.length})`)}
          </button>
          <button
            type="button"
            className={`server-chip ${filter === 'hi' ? 'active' : ''}`}
            onClick={() => setFilter('hi')}
          >
            {tr(lang, `Hindi First (${hindiCount})`, `Hindi (${hindiCount})`)}
          </button>
          <button
            type="button"
            className={`server-chip ${filter === 'multi_en' ? 'active' : ''}`}
            onClick={() => setFilter('multi_en')}
          >
            {tr(lang, `Multi / EN (${multiEnCount})`, `Multi / EN (${multiEnCount})`)}
          </button>
        </div>

        {/* Server picker chips */}
        <div className="chip-row">
          {filteredServers.map((srv) => {
            const isActive = srv.id === activeServer?.id;
            const isHi = (srv.languageCode || '').toLowerCase() === 'hi';
            return (
              <button
                key={srv.id}
                type="button"
                className={`server-chip ${isActive ? 'active' : ''}`}
                onClick={() => setSelectedServerId(srv.id)}
              >
                <span>{srv.name}</span>
                <span className={`server-chip-lang ${isHi ? 'hi' : ''}`}>
                  {formatLanguageShort(srv.languageCode)}
                </span>
              </button>
            );
          })}
        </div>

        <p style={{ margin: 0, fontSize: '0.78rem', color: '#8FA3B1' }}>
          {tr(
            lang,
            'Shield ON blocks popups/redirects from third-party servers. If a video fails to load, switch servers or turn Shield off briefly.',
            'Shield ON third-party servers ke popups/redirects rokta hai. Agar koi video na chale to server badlo ya Shield temporarily off karo.'
          )}
        </p>
      </div>

      <StreamingAdBreakModal
        open={showAdBreak}
        onClose={() => setShowAdBreak(false)}
        onGoShare={() => {
          setShowAdBreak(false);
          closePlayer();
          setActiveTab('share');
        }}
      />
    </div>
  );
};
