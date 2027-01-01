import React, { useEffect, useState } from 'react';
import { Film, Info, Loader2, Play, Star } from 'lucide-react';
import { MediaSummary } from '../types/media';
import { useApp } from '../context/AppContext';
import { fetchMediaDetails } from '../services/tmdb';
import { evaluateMovieReleaseState, formatDateCompact, formatKindLabel, formatRating, tr } from '../utils/i18n';

interface HeroCarouselProps {
  items: MediaSummary[];
  loading?: boolean;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({ items, loading }) => {
  const { nowMs, openDetails, openPlayer, openTrailer, showToast, settings } = useApp();
  const [index, setIndex] = useState(0);
  const [loadingTrailer, setLoadingTrailer] = useState(false);
  const lang = settings.appLanguage;

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [items.length]);

  if (loading || items.length === 0) {
    return (
      <div
        className="skeleton"
        style={{ width: '100%', minHeight: 390, borderRadius: 28, marginBottom: 22 }}
      />
    );
  }

  const current = items[index % items.length];
  const isHindi = (current.originalLanguage || '').toLowerCase() === 'hi';
  const rel = evaluateMovieReleaseState(current.releaseDateFull, undefined, nowMs);
  const isReleasedNow = current.kind === 'tv' ? true : rel.isReleased;
  const compactDate = current.releaseDateFull ? formatDateCompact(current.releaseDateFull) : '';

  const handleHeroTrailer = async () => {
    setLoadingTrailer(true);
    try {
      const details = await fetchMediaDetails(current);
      if (details.trailerKey) {
        openTrailer(current.title, details.trailerKey);
      } else {
        showToast(tr(lang, 'No trailer available for this title.', 'Is title ka trailer available nahi hai.'));
      }
    } catch {
      showToast(tr(lang, 'Unable to load trailer right now.', 'Trailer load nahi hua.'));
    } finally {
      setLoadingTrailer(false);
    }
  };

  return (
    <section className="hero" aria-label="Featured trending title">
      {(current.backdropUrl || current.posterUrl) && (
        <img
          src={current.backdropUrl || current.posterUrl || ''}
          alt={current.title}
          className="hero-bg"
        />
      )}
      <div className="hero-scrim" aria-hidden="true" />

      <div className="hero-content">
        <div className="hero-badges">
          <span className="badge badge-kind">{formatKindLabel(current.kind)}</span>
          {isHindi && <span className="badge badge-hindi">HINDI</span>}
          {!isReleasedNow && (
            <span className="badge badge-upcoming">
              {compactDate ? `COMING ${compactDate.toUpperCase()}` : 'COMING SOON'}
            </span>
          )}
          {current.rating > 0 && (
            <span className="badge badge-gold">
              <Star size={11} fill="currentColor" />
              {formatRating(current.rating)}
            </span>
          )}
          {current.releaseYear && <span className="badge badge-kind">{current.releaseYear}</span>}
        </div>

        <h1 className="hero-title">{current.title}</h1>
        {current.overview && <p className="hero-overview">{current.overview}</p>}

        <div className="hero-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (!isReleasedNow) {
                openDetails(current);
                return;
              }
              openPlayer({
                media: current,
                season: 1,
                episode: 1,
                totalEpisodes: 1
              });
            }}
          >
            <Play size={18} fill="currentColor" />
            {isReleasedNow
              ? tr(lang, 'Watch Now', 'Abhi Dekho')
              : tr(lang, `Unlocks ${compactDate || 'Soon'}`, `${compactDate || 'Jald'} Unlock Hoga`)}
          </button>

          <button
            type="button"
            className="btn btn-glass"
            onClick={handleHeroTrailer}
            disabled={loadingTrailer}
          >
            {loadingTrailer ? <Loader2 size={17} style={{ animation: 'snx-spin 0.9s linear infinite' }} /> : <Film size={17} />}
            {tr(lang, 'Trailer', 'Trailer')}
          </button>

          <button type="button" className="btn btn-glass" onClick={() => openDetails(current)}>
            <Info size={18} />
            {tr(lang, 'Details', 'Details')}
          </button>
        </div>
      </div>

      {items.length > 1 && (
        <div className="hero-dots" role="tablist" aria-label="Hero slides">
          {items.map((item, i) => (
            <button
              key={`${item.kind}:${item.id}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Slide ${i + 1}: ${item.title}`}
              className={`hero-dot ${i === index ? 'active' : ''}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
};
