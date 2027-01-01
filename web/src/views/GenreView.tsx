import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GenreMediaFilter, MediaSummary } from '../types/media';
import { fetchGenreCatalog } from '../services/tmdb';
import { PosterGridWithAds } from '../components/PosterGridWithAds';
import { AdBannerSlot, AdHighCpmSlot, AdSmartlinkCard } from '../components/AdSlots';
import { tr } from '../utils/i18n';

const FILTERS: Array<{ id: GenreMediaFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'bollywood', label: 'Bollywood' },
  { id: 'hollywood', label: 'Hollywood' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'TV Series' },
  { id: 'anime', label: 'Anime' },
  { id: 'mature_r', label: '18+ R' }
];

export const GenreView: React.FC = () => {
  const { genreState, openGenreView, setActiveTab, openDetails, settings } = useApp();
  const [sort, setSort] = useState<'popularity' | 'rating' | 'newest'>('popularity');
  const [items, setItems] = useState<MediaSummary[]>([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const lang = settings.appLanguage;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setPage(1);

    fetchGenreCatalog({
      genreId: genreState.genreId,
      filter: genreState.filter,
      page: 1,
      sort
    })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setHasNextPage(res.hasNextPage);
      })
      .catch(() => {
        if (!cancelled) {
          setItems([]);
          setHasNextPage(false);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [genreState.genreId, genreState.filter, sort]);

  const handleLoadMore = () => {
    if (loadingMore || !hasNextPage) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    fetchGenreCatalog({
      genreId: genreState.genreId,
      filter: genreState.filter,
      page: nextPage,
      sort
    })
      .then((res) => {
        setPage(nextPage);
        setItems((prev) => {
          const seen = new Set(prev.map((x) => `${x.kind}:${x.id}`));
          return [...prev, ...res.items.filter((x) => !seen.has(`${x.kind}:${x.id}`))];
        });
        setHasNextPage(res.hasNextPage);
      })
      .finally(() => setLoadingMore(false));
  };

  const visibleFilters = settings.matureRatingEnabled
    ? FILTERS
    : FILTERS.filter((f) => f.id !== 'mature_r');

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setActiveTab('home')}
            aria-label="Back to home"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
              {genreState.genreName}
            </h1>
            <p className="section-subtitle">
              {items.length} {tr(lang, 'titles loaded', 'titles load hue')}
            </p>
          </div>
        </div>

        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 160 }}
          value={sort}
          onChange={(e) => setSort(e.target.value as 'popularity' | 'rating' | 'newest')}
          aria-label="Sort results"
        >
          <option value="popularity">{tr(lang, 'Most Popular', 'Most Popular')}</option>
          <option value="rating">{tr(lang, 'Top Rated', 'Top Rated')}</option>
          <option value="newest">{tr(lang, 'Newest First', 'Newest First')}</option>
        </select>
      </div>

      <div className="chip-row" style={{ marginBottom: 14 }}>
        {visibleFilters.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`chip ${f.id === 'mature_r' ? 'mature' : ''} ${genreState.filter === f.id ? 'active' : ''}`}
            onClick={() => openGenreView(genreState.genreId, genreState.genreName, f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <AdBannerSlot slotKey={`genre-${genreState.genreId}-${genreState.filter}`} />

      {genreState.filter === 'mature_r' && (
        <AdSmartlinkCard slotKey="genre-18plus-top" matureTheme />
      )}

      {loading ? (
        <div className="poster-grid">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i}>
              <div className="skeleton" style={{ width: '100%', aspectRatio: '2 / 3' }} />
              <div className="skeleton" style={{ height: 14, width: '80%', marginTop: 10 }} />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="panel empty-state">
          <h3>{tr(lang, 'No titles found', 'Koi title nahi mila')}</h3>
          <p>{tr(lang, 'Try another category filter or sort option.', 'Koi aur filter try karo.')}</p>
        </div>
      ) : (
        <>
          <PosterGridWithAds
            items={items}
            groupPrefix={`genre-${genreState.genreId}-${genreState.filter}`}
            onItemClick={openDetails}
          />

          {hasNextPage && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 26 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={loadingMore}
                onClick={handleLoadMore}
              >
                <ChevronDown size={17} />
                {loadingMore ? tr(lang, 'Loading...', 'Load ho raha hai...') : tr(lang, 'Load More', 'Aur Dekho')}
              </button>
            </div>
          )}

          <AdHighCpmSlot
            slotKey={`genre-bottom-${genreState.genreId}-${genreState.filter}`}
            matureTheme={genreState.filter === 'mature_r'}
          />
        </>
      )}
    </div>
  );
};
