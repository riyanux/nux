import React, { useEffect, useState } from 'react';
import { ChevronDown, Search, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaSummary } from '../types/media';
import { fetchAniListAiring, fetchAniListByGenre, fetchAniListTrending, searchAniList } from '../services/anilist';
import { PosterGridWithAds } from '../components/PosterGridWithAds';
import { AdBannerSlot, AdHighCpmSlot } from '../components/AdSlots';
import { tr } from '../utils/i18n';

const ANIME_GENRES: Array<{ id: number; label: string }> = [
  { id: 0, label: 'All Anime' },
  { id: 28, label: 'Action' },
  { id: 12, label: 'Adventure' },
  { id: 14, label: 'Fantasy' },
  { id: 35, label: 'Comedy' },
  { id: 10749, label: 'Romance' },
  { id: 878, label: 'Sci-Fi' },
  { id: 9648, label: 'Mystery' },
  { id: 27, label: 'Horror' }
];

type AnimeFeedMode = 'trending' | 'airing' | 'top';

export const AnimeView: React.FC = () => {
  const { openDetails, settings } = useApp();
  const lang = settings.appLanguage;

  const [mode, setMode] = useState<AnimeFeedMode>('trending');
  const [genreId, setGenreId] = useState(0);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<MediaSummary[]>([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    let cancelled = false;
    setLoading(true);
    setPage(1);

    const timer = window.setTimeout(() => {
      const task = trimmed
        ? searchAniList(trimmed, 1, 24).then((list) => ({ items: list, hasNextPage: false }))
        : genreId > 0 || mode === 'top'
          ? fetchAniListByGenre(genreId, 1, 24, mode === 'top' ? 'rating' : 'popularity')
          : mode === 'airing'
            ? fetchAniListAiring(1, 24).then((list) => ({ items: list, hasNextPage: true }))
            : fetchAniListTrending(1, 24).then((list) => ({ items: list, hasNextPage: true }));

      task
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
    }, trimmed ? 320 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mode, genreId, query]);

  const handleLoadMore = () => {
    if (loadingMore || !hasNextPage || query.trim()) return;
    const nextPage = page + 1;
    setLoadingMore(true);

    const task =
      genreId > 0 || mode === 'top'
        ? fetchAniListByGenre(genreId, nextPage, 24, mode === 'top' ? 'rating' : 'popularity')
        : mode === 'airing'
          ? fetchAniListAiring(nextPage, 24).then((list) => ({ items: list, hasNextPage: list.length >= 20 }))
          : fetchAniListTrending(nextPage, 24).then((list) => ({ items: list, hasNextPage: list.length >= 20 }));

    task
      .then((res) => {
        setPage(nextPage);
        setItems((prev) => {
          const seen = new Set(prev.map((x) => x.id));
          return [...prev, ...res.items.filter((x) => !seen.has(x.id))];
        });
        setHasNextPage(res.hasNextPage);
      })
      .finally(() => setLoadingMore(false));
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.65rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={22} color="var(--live-cyan)" />
            {tr(lang, 'Anime Hub (Sub & Dub)', 'Anime Hub (Sub, Dub & Hindi)')}
          </h1>
          <p className="section-subtitle" style={{ margin: '2px 0 0' }}>
            {tr(
              lang,
              'Powered by AniList · Japanese Sub, English Dub & Hindi-bridged mirrors',
              'AniList se powered · Sub, Dub aur Hindi servers ready'
            )}
          </p>
        </div>
      </div>

      <div className="search-box" style={{ marginBottom: 12 }}>
        <Search size={19} color="var(--text-muted)" />
        <input
          type="search"
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr(lang, 'Search Naruto, One Piece, Solo Leveling, Attack on Titan...', 'Anime search karo (Naruto, One Piece, Solo Leveling...)')}
        />
        {query && (
          <button
            type="button"
            className="icon-btn"
            style={{ minWidth: 36, minHeight: 36, border: 'none', background: 'transparent' }}
            onClick={() => setQuery('')}
            aria-label="Clear anime search"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="chip-row" style={{ marginBottom: 10 }}>
        {([
          ['trending', tr(lang, 'Trending', 'Trending')],
          ['airing', tr(lang, 'Airing Now', 'Abhi Chal Rahe')],
          ['top', tr(lang, 'Top Rated', 'Top Rated')]
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`chip ${mode === id && !query.trim() ? 'active' : ''}`}
            onClick={() => {
              setQuery('');
              setMode(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="chip-row" style={{ marginBottom: 14 }}>
        {ANIME_GENRES.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`chip ${genreId === g.id ? 'server-active' : ''}`}
            onClick={() => {
              setQuery('');
              setGenreId(g.id);
            }}
          >
            {g.label}
          </button>
        ))}
      </div>

      <AdBannerSlot slotKey="anime-top" />

      {loading ? (
        <div className="poster-grid">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i}>
              <div className="skeleton" style={{ width: '100%', aspectRatio: '2 / 3' }} />
              <div className="skeleton" style={{ height: 14, width: '78%', marginTop: 10 }} />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="panel empty-state">
          <Sparkles size={34} color="var(--live-cyan)" />
          <h3>{tr(lang, 'No anime found', 'Koi anime nahi mila')}</h3>
          <p>{tr(lang, 'Try a different keyword or genre.', 'Koi aur naam ya genre try karo.')}</p>
        </div>
      ) : (
        <>
          <PosterGridWithAds items={items} groupPrefix={`anime-${mode}-${genreId}`} onItemClick={openDetails} />

          {hasNextPage && !query.trim() && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 22 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={loadingMore}
                onClick={handleLoadMore}
              >
                <ChevronDown size={17} />
                {loadingMore ? tr(lang, 'Loading...', 'Load ho raha hai...') : tr(lang, 'Load More Anime', 'Aur Anime Dekho')}
              </button>
            </div>
          )}
        </>
      )}

      <AdHighCpmSlot slotKey="anime-bottom" />
    </div>
  );
};
