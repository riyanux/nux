import React from 'react';
import { MediaSummary } from '../types/media';
import { useApp } from '../context/AppContext';
import { evaluateMovieReleaseState, formatDateCompact, formatKindLabel, formatRating } from '../utils/i18n';

interface PosterCardProps {
  media: MediaSummary;
  onClick: (media: MediaSummary) => void;
  subtitleOverride?: string;
}

export const PosterCard: React.FC<PosterCardProps> = ({ media, onClick, subtitleOverride }) => {
  const { nowMs } = useApp();
  const isHindi = (media.originalLanguage || '').toLowerCase() === 'hi';
  const rel = evaluateMovieReleaseState(media.releaseDateFull, undefined, nowMs);
  const isReleasedNow = media.kind === 'tv' ? true : rel.isReleased;
  const compactDate = media.releaseDateFull ? formatDateCompact(media.releaseDateFull) : '';

  return (
    <button
      type="button"
      className="poster-card"
      onClick={() => onClick(media)}
      aria-label={`Open ${media.title}`}
    >
      <div className="poster-frame">
        {media.posterUrl ? (
          <img
            src={media.posterUrl}
            alt={media.title}
            className="poster-img"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="poster-placeholder">{media.title}</div>
        )}

        <div className="poster-badges-top">
          {media.isMatureR ? (
            <span className="poster-pill mature">18+</span>
          ) : !isReleasedNow ? (
            <span className="poster-pill upcoming">{compactDate || 'SOON'}</span>
          ) : isHindi ? (
            <span className="poster-pill hindi">HI</span>
          ) : (
            <span className="poster-pill">{formatKindLabel(media.kind)}</span>
          )}

          {media.rating > 0 && (
            <span className="poster-pill rating">★ {formatRating(media.rating)}</span>
          )}
        </div>
      </div>

      <h3 className="poster-title">{media.title}</h3>
      <p className="poster-meta">
        {subtitleOverride ||
          (!isReleasedNow && compactDate
            ? `Releases ${compactDate}`
            : [media.releaseYear, formatKindLabel(media.kind)].filter(Boolean).join(' • '))}
      </p>
    </button>
  );
};
