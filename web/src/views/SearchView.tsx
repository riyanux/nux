import React, { useEffect, useState } from 'react';
import { Clock, Search, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaSummary } from '../types/media';
import { searchAllCatalog } from '../services/tmdb';
import { PosterGridWithAds } from '../components/PosterGridWithAds';
import { AdBannerSlot, AdHighCpmSlot } from '../components/AdSlots';
import { tr } from '../utils/i18n';

const SEARCH_FILTERS: Array<{ id: 'all' | 'movie' | 'tv' | 'anime'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'TV Series' },
  { id: 'anime', label: 'Anime' }
];

export const SearchView: React.FC = () => {
  const { settings, recentSearches, addRecentSearch, clearRecentSearches, openDetails } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'movie' | 'tv' | 'anime'>('all');
  const [results, setResults] = useState<MediaSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const lang = settings.appLanguage;

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      searchAllCatalog(trimmed, filter)
        .then((list) => {
          if (cancelled) return;
          setResults(list);
          if (list.length > 0) addRecentSearch(trimmed);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 360);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, filter, addRecentSearch]);

  return (
    <div>
      <h1 style={{ margin: '0 0 14px', fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
        {tr(lang, 'Search Catalog', 'Movies, Series & Anime Khojo')}
      </h1>

      <div className="search-box">
        <Search size={20} color="var(--text-muted)" />
        <input
          type="search"
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr(lang, 'Search Hollywood, Bollywood, Web Series, Anime...', 'Hollywood, Bollywood, Web Series, Anime search karo...')}
          autoFocus
        />
        {query && (
          <button
            type="button"
            className="icon-btn"
            style={{ minWidth: 36, minHeight: 36, border: 'none', background: 'transparent' }}
            onClick={() => setQuery('')}
            aria-label="Clear search"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="chip-row" style={{ marginBottom: 14 }}>
        {SEARCH_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`chip ${filter === f.id ? 'active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {!query.trim() && recentSearches.length > 0 && (
        <section className="panel" style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h2 className="panel-title" style={{ margin: 0 }}>
              <Clock size={16} />
              {tr(lang, 'Recent Searches', 'Pehle Khoje Hue')}
            </h2>
            <button type="button" className="link-btn" onClick={clearRecentSearches}>
              <Trash2 size={14} />
              Clear
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                className="chip"
                onClick={() => setQuery(term)}
              >
                {term}
              </button>
            ))}
          </div>
        </section>
      )}

      <AdBannerSlot slotKey="search-top" />

      {loading ? (
        <div className="poster-grid">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i}>
              <div className="skeleton" style={{ width: '100%', aspectRatio: '2 / 3' }} />
              <div className="skeleton" style={{ height: 14, width: '75%', marginTop: 10 }} />
            </div>
          ))}
        </div>
      ) : query.trim() && results.length === 0 ? (
        <div className="panel empty-state">
          <Search size={36} color="var(--text-muted)" />
          <h3>{tr(lang, 'No results found', 'Kuch nahi mila')}</h3>
          <p>{tr(lang, `Try a different keyword instead of "${query}".`, `"${query}" ke alawa koi aur naam try karo.`)}</p>
        </div>
      ) : results.length > 0 ? (
        <PosterGridWithAds items={results} groupPrefix="search" onItemClick={openDetails} />
      ) : (
        <div className="panel empty-state">
          <Search size={38} color="var(--primary)" />
          <h3>{tr(lang, 'Ready to discover', 'Kuch naya khojo')}</h3>
          <p>
            {tr(
              lang,
              'Search across TMDB movies, TV shows, and AniList anime in one place.',
              'Movies, Bollywood, TV Series aur Anime ek hi jagah se search karo.'
            )}
          </p>
        </div>
      )}

      <AdHighCpmSlot slotKey="search-bottom" />
    </div>
  );
};
