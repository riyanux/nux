import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Lock, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { rankServersForPlayback, resolveEmbedUrl } from '../config/servers';
import { evaluateMovieReleaseState, formatDateShort, tr } from '../utils/i18n';
import {
  detectServerDownloadOptions,
  isDirectVideoUrl,
  sanitizeHttpUrl,
  triggerRealDownload
} from '../utils/streamProbe';

export const DownloadModal: React.FC = () => {
  const {
    nowMs,
    downloadTarget,
    closeDownload,
    allServers,
    settings,
    showToast,
    recordDownload,
    openLibraryDownloads
  } = useApp();

  const isAnime = downloadTarget?.media.kind === 'anime';
  const isEpisodic = downloadTarget ? downloadTarget.media.kind !== 'movie' : false;
  const lang = settings.appLanguage;

  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [selectedLangId, setSelectedLangId] = useState('');
  const [selectedQuality, setSelectedQuality] = useState('');

  useEffect(() => {
    if (downloadTarget) {
      setSeason(Math.max(1, downloadTarget.season || 1));
      setEpisode(Math.max(1, downloadTarget.episode || 1));
    }
  }, [downloadTarget]);

  useEffect(() => {
    if (!downloadTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDownload();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [downloadTarget, closeDownload]);

  const effectiveCtx = useMemo(
    () =>
      downloadTarget
        ? {
            ...downloadTarget,
            season: isEpisodic ? season : 1,
            episode: isEpisodic ? episode : 1
          }
        : null,
    [downloadTarget, isEpisodic, season, episode]
  );

  // Auto-detect real qualities & audio languages from enabled servers for this title
  const detected = useMemo(() => {
    if (!effectiveCtx) return null;
    return detectServerDownloadOptions(allServers, effectiveCtx, settings.disabledServerIds);
  }, [allServers, effectiveCtx, settings.disabledServerIds]);

  useEffect(() => {
    if (!detected) return;
    if (!detected.languages.some((l) => l.id === selectedLangId)) {
      setSelectedLangId(detected.languages[0]?.id || 'hi');
    }
    if (!detected.qualities.includes(selectedQuality)) {
      setSelectedQuality(detected.qualities[0] || '1080p HD');
    }
  }, [detected, selectedLangId, selectedQuality]);

  if (!downloadTarget || !effectiveCtx || !detected) return null;

  const rel = evaluateMovieReleaseState(downloadTarget.media.releaseDateFull, undefined, nowMs);
  const isReleasedNow = downloadTarget.media.kind !== 'movie' ? true : rel.isReleased;
  const activeLang = detected.languages.find((l) => l.id === selectedLangId) || detected.languages[0];
  const activeQuality = selectedQuality || detected.qualities[0] || '720p HD';
  const titleLabel = isEpisodic
    ? `${downloadTarget.media.title} (S${season} E${episode})`
    : downloadTarget.media.title;

  const handleDownload = () => {
    if (!isReleasedNow) return;

    const ranked = rankServersForPlayback(
      allServers,
      effectiveCtx,
      activeLang.priority,
      '',
      settings.disabledServerIds
    );
    const mirrors = ranked
      .map((srv) => {
        const url = resolveEmbedUrl(srv, effectiveCtx);
        const safe = url ? sanitizeHttpUrl(url) : null;
        return safe ? { name: srv.name, lang: srv.languageLabel, url: safe } : null;
      })
      .filter((x): x is { name: string; lang: string; url: string } => Boolean(x))
      .slice(0, 4);

    const chosenMirror = activeLang.primaryMirror || mirrors[0] || null;
    const safeMirrorUrl = chosenMirror?.url ? sanitizeHttpUrl(chosenMirror.url) : null;

    // 1. Persist immediately to Downloads list so it appears right on the Downloads page
    recordDownload({
      ...downloadTarget.media,
      season: effectiveCtx.season,
      episode: effectiveCtx.episode,
      totalEpisodes: downloadTarget.totalEpisodes,
      audioLabel: activeLang.label,
      quality: activeQuality,
      mirrorName: chosenMirror?.name || detected.sourceServerName,
      mirrorUrl: safeMirrorUrl || ''
    });

    // 2. Trigger real video download ONLY for direct .mp4/.webm/.mkv/.m3u8 URLs
    const safeTitle =
      titleLabel.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'StreamNux_Video';
    const result = triggerRealDownload({
      filename: `${safeTitle}_${activeLang.id}_${activeQuality.replace(/\s+/g, '')}`,
      title: titleLabel,
      language: activeLang.label,
      quality: activeQuality,
      directUrl: safeMirrorUrl,
      mirrors
    });

    // 3. Give honest feedback and open Library -> Downloads
    if (result === 'direct') {
      showToast(
        lang === 'hi_latn'
          ? `Direct video download shuru! (${activeQuality} • ${activeLang.label})`
          : `Direct video download started! (${activeQuality} • ${activeLang.label})`
      );
    } else if (result === 'embed' && safeMirrorUrl) {
      window.open(safeMirrorUrl, '_blank', 'noopener,noreferrer');
      showToast(
        lang === 'hi_latn'
          ? 'Fake file nahi banayi — server link Downloads mein save aur open ho gaya! Offline MP4/HLS download Android app mein chalta hai.'
          : 'No fake file created — server link saved & opened in Downloads! Offline video download works in the Android app.'
      );
    } else {
      showToast(
        lang === 'hi_latn'
          ? 'Title Downloads list mein save ho gaya. Iske liye abhi direct video link nahi mila.'
          : 'Saved to Downloads list. No direct video file URL is available from this server.'
      );
    }
    openLibraryDownloads();
  };

  return (
    <div
      className="modal-backdrop snx-top-modal"
      role="dialog"
      aria-modal="true"
      aria-label={`Download ${titleLabel}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDownload();
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 420, padding: 22, borderRadius: 22 }}>
        <button
          type="button"
          className="modal-close"
          style={{ background: 'var(--surface-variant)', color: 'var(--text)' }}
          onClick={closeDownload}
          aria-label="Close download options"
        >
          <X size={18} />
        </button>

        <div style={{ paddingRight: 34 }}>
          <h2 className="panel-title" style={{ margin: '0 0 2px', fontSize: '1.2rem' }}>
            <Download size={19} color="var(--primary)" />
            {tr(lang, 'Download', 'Download')}
          </h2>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {titleLabel}
          </p>
        </div>

        {!isReleasedNow ? (
          <div className="panel" style={{ marginTop: 14, borderColor: 'var(--gold)', background: 'var(--gold-container)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Lock size={19} color="var(--gold)" />
              <div style={{ fontSize: '0.84rem' }}>
                <strong>
                  {tr(
                    lang,
                    `Available ${formatDateShort(downloadTarget.media.releaseDateFull) || 'on release'}`,
                    `${formatDateShort(downloadTarget.media.releaseDateFull) || 'Release'} ko unlock hoga`
                  )}
                </strong>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 14 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                width: 'fit-content',
                padding: '5px 10px',
                borderRadius: 999,
                background: 'var(--primary-container)',
                color: 'var(--primary)',
                fontSize: '0.75rem',
                fontWeight: 700
              }}
            >
              <CheckCircle2 size={14} />
              {tr(
                lang,
                `Auto-detected • ${detected.sourceServerName} • ${detected.languages.length} audio • ${detected.qualities.length} quality`,
                `Auto-detect • ${detected.sourceServerName} • ${detected.languages.length} language • ${detected.qualities.length} quality`
              )}
            </div>

            {isEpisodic && (
              <div style={{ display: 'flex', gap: 10 }}>
                {!isAnime && (
                  <label style={{ flex: 1, fontSize: '0.78rem', fontWeight: 700 }}>
                    Season
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={season}
                      onChange={(e) => setSeason(Math.max(1, Number(e.target.value) || 1))}
                      className="form-input"
                      style={{ marginTop: 4 }}
                    />
                  </label>
                )}
                <label style={{ flex: 1, fontSize: '0.78rem', fontWeight: 700 }}>
                  Episode
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, downloadTarget.totalEpisodes || 999)}
                    value={episode}
                    onChange={(e) => setEpisode(Math.max(1, Number(e.target.value) || 1))}
                    className="form-input"
                    style={{ marginTop: 4 }}
                  />
                </label>
              </div>
            )}

            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                {tr(lang, 'Quality', 'Quality')}
              </div>
              <div className="chip-row" style={{ flexWrap: 'wrap', paddingBottom: 0 }}>
                {detected.qualities.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className={`chip ${activeQuality === q ? 'active' : ''}`}
                    onClick={() => setSelectedQuality(q)}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                {tr(lang, 'Audio Language', 'Audio Language')}
              </div>
              <div className="chip-row" style={{ flexWrap: 'wrap', paddingBottom: 0 }}>
                {detected.languages.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`chip ${activeLang.id === opt.id ? 'active' : ''}`}
                    onClick={() => setSelectedLangId(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', minHeight: 50, fontSize: '0.96rem', marginTop: 4 }}
              onClick={handleDownload}
            >
              <Download size={18} />
              {isDirectVideoUrl(activeLang.primaryMirror?.url || '')
                ? tr(
                    lang,
                    `Download Video • ${activeQuality} • ${activeLang.label}`,
                    `Download Video • ${activeQuality} • ${activeLang.label}`
                  )
                : tr(
                    lang,
                    `Save & Open Server • ${activeQuality} • ${activeLang.label}`,
                    `Save & Open Server • ${activeQuality} • ${activeLang.label}`
                  )}
            </button>
            <p
              style={{
                margin: 0,
                fontSize: '0.74rem',
                lineHeight: 1.45,
                color: 'var(--text-muted)',
                textAlign: 'center'
              }}
            >
              {isDirectVideoUrl(activeLang.primaryMirror?.url || '')
                ? tr(
                    lang,
                    'Direct video stream detected — starts a real file download.',
                    'Direct video stream mila — real video file download hogi.'
                  )
                : tr(
                    lang,
                    'Web browsers cannot rip MP4 bytes from third-party embed players (no fake .html file is created). True offline video downloads work inside the Android app.',
                    'Web browser third-party iframe se raw MP4 nahi nikaal sakta (ab koi fake file nahi banti). Real offline video download Android app mein chalta hai.'
                  )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
