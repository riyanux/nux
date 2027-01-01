import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaSummary } from '../types/media';
import { PosterCard } from './PosterCard';

interface MediaRowProps {
  title: string;
  subtitle?: string;
  items: MediaSummary[];
  accentColor?: string;
  seeAllLabel?: string;
  onSeeAll?: () => void;
  onSelect: (media: MediaSummary) => void;
  loading?: boolean;
}

export const MediaRow: React.FC<MediaRowProps> = ({
  title,
  subtitle,
  items,
  accentColor,
  seeAllLabel,
  onSeeAll,
  onSelect,
  loading
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const scrollBy = (dir: number) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(320, el.clientWidth * 0.78), behavior: 'smooth' });
  };

  if (!loading && items.length === 0) return null;

  return (
    <section className="media-section">
      <div className="section-header">
        <div>
          <h2 className="section-title">
            <span
              className="section-accent-bar"
              style={accentColor ? { backgroundColor: accentColor } : undefined}
              aria-hidden="true"
            />
            {title}
          </h2>
          {subtitle && <p className="section-subtitle">{subtitle}</p>}
        </div>
        {onSeeAll && (
          <button type="button" className="link-btn" onClick={onSeeAll}>
            {seeAllLabel || 'See All'}
            <ChevronRight size={16} />
          </button>
        )}
      </div>

      <div className="media-row-wrap">
        <button
          type="button"
          className="row-arrow left"
          aria-label={`Scroll ${title} left`}
          onClick={() => scrollBy(-1)}
        >
          <ChevronLeft size={18} />
        </button>

        <div className="media-row" ref={scrollRef}>
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="poster-card" style={{ pointerEvents: 'none' }}>
                  <div className="skeleton" style={{ width: '100%', aspectRatio: '2 / 3' }} />
                  <div className="skeleton" style={{ height: 14, width: '82%', marginTop: 10 }} />
                  <div className="skeleton" style={{ height: 11, width: '50%', marginTop: 6 }} />
                </div>
              ))
            : items.map((item) => (
                <PosterCard key={`${item.kind}:${item.id}`} media={item} onClick={onSelect} />
              ))}
        </div>

        <button
          type="button"
          className="row-arrow right"
          aria-label={`Scroll ${title} right`}
          onClick={() => scrollBy(1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
};
