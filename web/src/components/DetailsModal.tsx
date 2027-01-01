import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  Download,
  Film,
  Lock,
  Play,
  Star,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EpisodeItem, MediaDetails } from '../types/media';
import {
  fetchMediaDetails,
  fetchSeasonEpisodes,
  resolveBackupTmdbIdForAnime
} from '../services/tmdb';
import { buildSyntheticAnimeEpisodes } from '../services/anilist';
import { AdBannerSlot } from './AdSlots';
import {
  evaluateMovieReleaseState,
  formatDateShort,
  formatKindLabel,
  formatRating,
  formatReleaseCountdown,
  tr
} from '../utils/i18n';

export const DetailsModal: React.FC = () => {
  const {
    nowMs,
    detailsTarget,
    closeDetails,
    settings,
    isInWatchlist,
    toggleWatchlist,
    openPlayer,
    openTrailer,
    openDownload,
    openGenreView
  } = useApp();

  const [details, setDetails] = useState<MediaDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [episodes, setEpisodes] = useState<EpisodeItem[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [backupTmdbId, setBackupTmdbId] = useState<number | null>(null);

  const lang = settings.appLanguage;

  useEffect(() => {
    if (!detailsTarget) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setDetails(null);
    setEpisodes([]);
    setSelectedSeason(1);
    setBackupTmdbId(null);

    fetchMediaDetails(detailsTarget)
      .then((res) => {
        if (cancelled) return;
        setDetails(res);
        if (res.kind === 'anime' && res.anilistId && !res.tmdbId) {
          resolveBackupTmdbIdForAnime(res.title).then((id) => {
            if (!cancelled && id) setBackupTmdbId(id);
          });
        }
        if (res.seasons.length > 0) {
          setSelectedSeason(res.seasons[0].seasonNumber);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load details');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [detailsTarget]);

  useEffect(() => {
    if (!details || details.kind === 'movie') return;
    let cancelled = false;

    if (details.kind === 'anime' && details.anilistId) {
      setEpisodes(buildSyntheticAnimeEpisodes(details.totalEpisodes || 12, details.backdropUrl));
      return;
    }

    setLoadingEpisodes(true);
    fetchSeasonEpisodes(details.tmdbId, selectedSeason)
      .then((list) => {
        if (!cancelled) setEpisodes(list);
      })
      .catch(() => {
        if (!cancelled) setEpisodes([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingEpisodes(false);
      });

    return () => {
      cancelled = true;
    };
  }, [details, selectedSeason]);

  useEffect(() => {
    if (!detailsTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDetails();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailsTarget, closeDetails]);

  if (!detailsTarget) return null;

  const active = details || detailsTarget;
  const saved = isInWatchlist(active);
  const rel = evaluateMovieReleaseState(active.releaseDateFull, details?.status, nowMs);
  const isReleasedNow = active.kind === 'tv' ? true : rel.isReleased;
  const releaseDateText = active.releaseDateFull ? formatDateShort(active.releaseDateFull) : '';
  const countdownText =
    !isReleasedNow && rel.releaseTimestampMs > 0
      ? formatReleaseCountdown(rel.releaseTimestampMs, nowMs)
      : '';
  const totalEpisodes =
    details?.kind === 'movie'
      ? 1
      : episodes.length || details?.totalEpisodes || 12;

  const handlePlay = (season = 1, episode = 1) => {
    if (!isReleasedNow) return;
    openPlayer({
      media: active,
      season,
      episode,
      totalEpisodes,
      backupTmdbId
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={active.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDetails();
      }}
    >
      <div className="modal-sheet">
        <button type="button" className="modal-close" onClick={closeDetails} aria-label="Close details">
          <X size={20} />
        </button>

        <div className="details-hero">
          {(active.backdropUrl || active.posterUrl) && (
            <img src={active.backdropUrl || active.posterUrl || ''} alt={active.title} />
          )}
          <div className="details-hero-scrim" />
        </div>

        <div className="details-body">
          <div className="details-header-row">
            {active.posterUrl ? (
              <img src={active.posterUrl} alt={active.title} className="details-poster" />
            ) : (
              <div className="details-poster" />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="hero-badges" style={{ marginBottom: 8 }}>
                <span className="badge badge-server">{formatKindLabel(active.kind)}</span>
                {active.isMatureR && <span className="badge badge-hindi">18+ R</span>}
                {(active.originalLanguage || '').toLowerCase() === 'hi' && (
                  <span className="badge badge-hindi">HINDI</span>
                )}
                {active.rating > 0 && (
                  <span className="badge badge-gold">
                    <Star size={11} fill="currentColor" />
                    {formatRating(active.rating)}
                  </span>
                )}
              </div>
              <h2 className="details-title">{active.title}</h2>
              {details?.tagline && (
                <p style={{ margin: '0 0 6px', fontSize: '0.88rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                  {details.tagline}
                </p>
              )}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 12,
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)'
                }}
              >
                {active.releaseDateFull && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={14} />
                    {formatDateShort(active.releaseDateFull)}
                  </span>
                )}
                {details?.runtimeMinutes ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Clock size={14} />
                    {details.runtimeMinutes} min
                  </span>
                ) : details?.totalEpisodes ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Film size={14} />
                    {details.totalEpisodes} Eps
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {!isReleasedNow && (
            <div
              className="panel"
              style={{
                marginBottom: 14,
                borderColor: 'var(--gold)',
                background: 'var(--gold-container)',
                display: 'flex',
                alignItems: 'center',
                gap: 12
              }}
            >
              <Lock size={20} color="var(--gold)" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '0.86rem', lineHeight: 1.45 }}>
                <div style={{ fontWeight: 800, color: 'var(--text)' }}>
                  {tr(
                    lang,
                    `Coming Soon — Auto-unlocks ${releaseDateText || 'on release day'}`,
                    `Coming Soon — ${releaseDateText || 'Release date par'} khud unlock hogi`
                  )}
                  {countdownText ? ` (${countdownText})` : ''}
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                  {tr(
                    lang,
                    'Watch the official trailer or save to Watchlist. Streaming & Download unlock automatically on release date.',
                    'Tab tak Official Trailer dekho ya Watchlist mein Save karo — release date aate hi apne aap unlock ho jayegi.'
                  )}
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!isReleasedNow}
              onClick={() => handlePlay(selectedSeason, 1)}
            >
              {isReleasedNow ? <Play size={17} fill="currentColor" /> : <Lock size={16} />}
              {!isReleasedNow
                ? tr(lang, `Locked (${releaseDateText || 'Soon'})`, `Locked (${releaseDateText || 'Soon'})`)
                : active.kind === 'movie'
                  ? tr(lang, 'Watch Now', 'Abhi Dekho')
                  : tr(lang, `Play S${selectedSeason} E1`, `Play S${selectedSeason} E1`)}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={!isReleasedNow}
              onClick={() =>
                openDownload({
                  media: active,
                  season: selectedSeason,
                  episode: 1,
                  totalEpisodes,
                  backupTmdbId
                })
              }
            >
              {isReleasedNow ? <Download size={17} /> : <Lock size={16} />}
              {tr(lang, 'Download', 'Download')}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => toggleWatchlist(active)}
            >
              {saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
              {saved ? tr(lang, 'In Watchlist', 'Saved') : tr(lang, 'Watchlist', 'Save')}
            </button>

            {details?.trailerKey && (
              <button
                type="button"
                className="btn btn-crimson"
                onClick={() => openTrailer(active.title, details.trailerKey!)}
              >
                <Film size={17} />
                {tr(lang, 'Watch Trailer', 'Trailer Dekho')}
              </button>
            )}
          </div>

          <AdBannerSlot slotKey={`details-${active.id}`} compact />

          {details?.trailerKey && (
            <button
              type="button"
              onClick={() => openTrailer(active.title, details.trailerKey!)}
              aria-label={`Play ${active.title} trailer`}
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: 440,
                aspectRatio: '16 / 9',
                borderRadius: 16,
                overflow: 'hidden',
                border: '1px solid var(--outline-soft)',
                padding: 0,
                marginBottom: 18,
                background: '#0A1016',
                display: 'block',
                boxShadow: 'var(--shadow-md)'
              }}
            >
              <img
                src={`https://img.youtube.com/vi/${details.trailerKey}/hqdefault.jpg`}
                alt={`${active.title} trailer preview`}
                style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.88 }}
              />
              <span
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  background: 'rgba(10, 16, 22, 0.32)',
                  color: '#FFFFFF'
                }}
              >
                <span
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 999,
                    background: 'var(--share-crimson)',
                    display: 'grid',
                    placeItems: 'center',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
                  }}
                >
                  <Play size={22} fill="currentColor" />
                </span>
                <span style={{ fontWeight: 700, fontSize: '0.88rem', textShadow: '0 2px 8px rgba(0,0,0,0.8)' }}>
                  {tr(lang, 'Official Trailer', 'Official Trailer Dekho')}
                </span>
              </span>
            </button>
          )}

          {details?.genres && details.genres.length > 0 && (
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {details.genres.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className="chip"
                  style={{ minHeight: 34, padding: '0 12px', fontSize: '0.8rem' }}
                  onClick={() => {
                    closeDetails();
                    if (g.id < 9000) {
                      openGenreView(
                        g.id,
                        g.name,
                        active.kind === 'anime' ? 'anime' : active.kind === 'tv' ? 'tv' : 'movie'
                      );
                    }
                  }}
                >
                  {g.name}
                </button>
              ))}
            </div>
          )}

          {loading && !details && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '14px 0' }}>
              <div className="skeleton" style={{ height: 16, width: '92%' }} />
              <div className="skeleton" style={{ height: 16, width: '78%' }} />
              <div className="skeleton" style={{ height: 16, width: '60%' }} />
            </div>
          )}

          {error && (
            <div className="panel" style={{ borderColor: 'var(--error)', marginBottom: 16 }}>
              <p style={{ margin: 0, color: 'var(--error)' }}>{error}</p>
            </div>
          )}

          {active.overview && (
            <p style={{ margin: '0 0 20px', lineHeight: 1.6, color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              {active.overview}
            </p>
          )}

          {details && details.kind !== 'movie' && (
            <section style={{ marginBottom: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <h3 className="panel-title">{tr(lang, 'Episodes', 'Episodes')}</h3>
                {details.seasons.length > 1 && (
                  <select
                    className="form-select"
                    style={{ width: 'auto', minWidth: 160 }}
                    value={selectedSeason}
                    onChange={(e) => setSelectedSeason(Number(e.target.value))}
                    aria-label="Select season"
                  >
                    {details.seasons.map((s) => (
                      <option key={s.seasonNumber} value={s.seasonNumber}>
                        {s.name} ({s.episodeCount})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {loadingEpisodes ? (
                <div className="episode-grid">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="skeleton" style={{ height: 160 }} />
                  ))}
                </div>
              ) : (
                <div className="episode-grid">
                  {episodes.map((ep) => (
                    <button
                      key={ep.episodeNumber}
                      type="button"
                      className="episode-card"
                      onClick={() => handlePlay(selectedSeason, ep.episodeNumber)}
                    >
                      {ep.stillUrl ? (
                        <img src={ep.stillUrl} alt={ep.name} className="episode-thumb" loading="lazy" />
                      ) : (
                        <div className="episode-thumb" style={{ display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
                          <Play size={22} />
                        </div>
                      )}
                      <div className="episode-info">
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 3 }}>
                          E{ep.episodeNumber} · {ep.name}
                        </div>
                        {ep.overview && (
                          <div
                            style={{
                              fontSize: '0.76rem',
                              color: 'var(--text-secondary)',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden'
                            }}
                          >
                            {ep.overview}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {details?.cast && details.cast.length > 0 && (
            <section>
              <h3 className="panel-title" style={{ marginBottom: 10 }}>
                {tr(lang, 'Cast & Characters', 'Cast & Characters')}
              </h3>
              <div className="cast-row">
                {details.cast.map((c) => (
                  <div key={`${c.id}-${c.name}`} className="cast-card">
                    {c.profileUrl ? (
                      <img src={c.profileUrl} alt={c.name} className="cast-avatar" loading="lazy" />
                    ) : (
                      <div
                        className="cast-avatar"
                        style={{ display: 'grid', placeItems: 'center', fontWeight: 700, color: 'var(--text-secondary)' }}
                      >
                        {c.name.slice(0, 1)}
                      </div>
                    )}
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, lineHeight: 1.2 }}>{c.name}</div>
                    {c.character && (
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 2 }}>{c.character}</div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
