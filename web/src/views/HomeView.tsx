import React, { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, ShieldAlert, Sparkles, Tv } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GenreMediaFilter, HomeCatalogData, MediaSummary } from '../types/media';
import { fetchHomeCatalog, fetchMatureRatedMovies } from '../services/tmdb';
import { HeroCarousel } from '../components/HeroCarousel';
import { MediaRow } from '../components/MediaRow';
import { AdBannerSlot, AdHighCpmSlot, AdNativeSlot, AdSmartlinkCard } from '../components/AdSlots';
import { evaluateMovieReleaseState, tr } from '../utils/i18n';

const QUICK_CATEGORIES: Array<{ id: GenreMediaFilter; en: string; hi: string }> = [
  { id: 'all', en: 'All', hi: 'Sab' },
  { id: 'bollywood', en: 'Bollywood', hi: 'Bollywood' },
  { id: 'hollywood', en: 'Hollywood', hi: 'Hollywood' },
  { id: 'movie', en: 'Movies', hi: 'Movies' },
  { id: 'tv', en: 'TV Series', hi: 'TV Series' }
];

export const HomeView: React.FC = () => {
  const { nowMs, settings, updateSettings, setActiveTab, openDetails, openGenreView, showToast } = useApp();
  const [catalog, setCatalog] = useState<HomeCatalogData | null>(null);
  const [matureItems, setMatureItems] = useState<MediaSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAgeModal, setShowAgeModal] = useState(false);

  const lang = settings.appLanguage;

  const loadData = () => {
    setLoading(true);
    setError(null);
    fetchHomeCatalog()
      .then((data) => {
        setCatalog(data);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load catalog');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!settings.matureRatingEnabled) {
      setMatureItems([]);
      return;
    }
    fetchMatureRatedMovies('', 1)
      .then((res) => setMatureItems(res.items))
      .catch(() => setMatureItems([]));
  }, [settings.matureRatingEnabled]);

  const handleCategoryClick = (filter: GenreMediaFilter, label: string) => {
    if (filter === 'all') return;
    if (filter === 'mature_r' && !settings.matureRatingEnabled) {
      setShowAgeModal(true);
      return;
    }
    openGenreView(0, label, filter);
  };

  return (
    <div>
      {/* Quick Category Pills */}
      <div className="chip-row" style={{ marginBottom: 14 }}>
        {QUICK_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`chip ${cat.id === 'all' ? 'active' : ''}`}
            onClick={() => handleCategoryClick(cat.id, tr(lang, cat.en, cat.hi))}
          >
            {tr(lang, cat.en, cat.hi)}
          </button>
        ))}

        <button
          type="button"
          className="chip"
          onClick={() => {
            setActiveTab('anime');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <Sparkles size={14} />
          {tr(lang, 'Anime Hub', 'Anime Hub')}
        </button>

        <button
          type="button"
          className="chip"
          onClick={() => {
            setActiveTab('quicktv');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <Tv size={14} />
          {tr(lang, 'Quick TV', 'Quick TV')}
        </button>

        <button
          type="button"
          className={`chip mature ${settings.matureRatingEnabled ? 'active' : ''}`}
          onClick={() => {
            if (settings.matureRatingEnabled) {
              openGenreView(0, '18+ Mature Cinema', 'mature_r');
            } else {
              setShowAgeModal(true);
            }
          }}
        >
          <ShieldAlert size={14} />
          18+ R-Rated
        </button>
      </div>

      {error && !catalog ? (
        <div className="panel empty-state">
          <AlertTriangle size={36} color="var(--error)" />
          <h3>{tr(lang, 'Could not load catalog', 'Catalog load nahi hua')}</h3>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={loadData}>
            <RefreshCw size={16} />
            {tr(lang, 'Retry', 'Dobara Try Karo')}
          </button>
        </div>
      ) : (
        <>
          <HeroCarousel items={catalog?.trendingHero || []} loading={loading} />

          <AdBannerSlot slotKey="home-top" />

          <MediaRow
            title={tr(lang, 'Bollywood Hits', 'Bollywood Hits (Hindi)')}
            subtitle={tr(lang, 'Latest Hindi cinema & fan favorites', 'Latest Hindi movies aur superhits')}
            items={catalog?.bollywoodMovies || []}
            accentColor="#D92638"
            seeAllLabel={tr(lang, 'See All', 'Sab Dekho')}
            onSeeAll={() => openGenreView(0, 'Bollywood', 'bollywood')}
            onSelect={openDetails}
            loading={loading}
          />

          <AdBannerSlot slotKey="home-mid-1" />

          <MediaRow
            title={tr(lang, 'Hollywood Blockbusters', 'Hollywood Blockbusters')}
            subtitle={tr(lang, 'Popular English titles — Hindi Dub & Multi-Audio servers ready', 'Popular English movies — Hindi Dub servers available')}
            items={catalog?.hollywoodMovies || []}
            accentColor="#4F46E5"
            seeAllLabel={tr(lang, 'See All', 'Sab Dekho')}
            onSeeAll={() => openGenreView(0, 'Hollywood', 'hollywood')}
            onSelect={openDetails}
            loading={loading}
          />

          <AdSmartlinkCard slotKey="home-smart-1" />

          <MediaRow
            title={tr(lang, 'Trending Movies', 'Trending Movies')}
            items={catalog?.trendingMovies || []}
            accentColor="#5D8868"
            seeAllLabel={tr(lang, 'See All', 'Sab Dekho')}
            onSeeAll={() => openGenreView(0, 'Movies', 'movie')}
            onSelect={openDetails}
            loading={loading}
          />

          <AdNativeSlot slotKey="home-native-main" />

          <MediaRow
            title={tr(lang, 'Popular TV Series', 'Popular TV Series')}
            items={catalog?.popularTv || []}
            accentColor="#5D788D"
            seeAllLabel={tr(lang, 'See All', 'Sab Dekho')}
            onSeeAll={() => openGenreView(0, 'TV Series', 'tv')}
            onSelect={openDetails}
            loading={loading}
          />

          <MediaRow
            title={tr(lang, 'Trending Anime', 'Trending Anime')}
            subtitle="Powered by AniList"
            items={catalog?.topAnime || []}
            accentColor="#06B6D4"
            seeAllLabel={tr(lang, 'See All', 'Sab Dekho')}
            onSeeAll={() => {
              setActiveTab('anime');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelect={openDetails}
            loading={loading}
          />

          <AdBannerSlot slotKey="home-mid-2" />

          <MediaRow
            title={tr(lang, 'Airing This Season', 'Airing This Season')}
            items={catalog?.airingAnime || []}
            accentColor="#06B6D4"
            seeAllLabel={tr(lang, 'See All', 'Sab Dekho')}
            onSeeAll={() => {
              setActiveTab('anime');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelect={openDetails}
            loading={loading}
          />

          <AdSmartlinkCard slotKey="home-smart-2" />

          <MediaRow
            title={tr(lang, 'Coming Soon (Auto-Unlock)', 'Coming Soon (Date Ke Saath)')}
            subtitle={tr(
              lang,
              'Exact release dates shown — movies unlock automatically on release day',
              'Release date ke saath — movie aate hi khud unlock ho jayegi'
            )}
            items={(catalog?.upcomingSoon || []).filter(
              (m) => !evaluateMovieReleaseState(m.releaseDateFull, undefined, nowMs).isReleased
            )}
            accentColor="#9C7632"
            onSelect={openDetails}
            loading={loading}
          />

          <MediaRow
            title={tr(lang, 'Top Rated Movies', 'Top Rated Movies')}
            items={catalog?.topRatedMovies || []}
            accentColor="#9C7632"
            seeAllLabel={tr(lang, 'See All', 'Sab Dekho')}
            onSeeAll={() => openGenreView(0, 'Top Rated Movies', 'movie')}
            onSelect={openDetails}
            loading={loading}
          />

          {settings.matureRatingEnabled && matureItems.length > 0 ? (
            <>
              <AdHighCpmSlot slotKey="home-18plus-top" matureTheme />
              <MediaRow
                title="18+ R-Rated Mature Cinema"
                subtitle={tr(lang, 'US R-rated mature catalog — non-explicit (Age Verified)', '18+ Age-verified R-rated movies (non-explicit)')}
                items={matureItems}
                accentColor="#C94A5A"
                seeAllLabel={tr(lang, 'See All 18+', 'Sab 18+ Dekho')}
                onSeeAll={() => openGenreView(0, '18+ Mature Cinema', 'mature_r')}
                onSelect={openDetails}
              />
            </>
          ) : (
            <section className="panel" style={{ margin: '18px 0', borderColor: 'var(--share-crimson)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div className="badge badge-hindi" style={{ marginBottom: 6 }}>18+ MATURE CINEMA</div>
                  <h2 className="panel-title" style={{ margin: '0 0 4px' }}>
                    <ShieldAlert size={18} color="var(--share-crimson)" />
                    {tr(lang, 'Unlock 18+ R-Rated Mature Cinema', '18+ R-Rated Mature Movies Unlock Karo')}
                  </h2>
                  <p className="panel-sub" style={{ margin: 0 }}>
                    {tr(
                      lang,
                      'Confirm you are 18+ to browse mainstream R-rated mature cinema (non-explicit) & partner offers.',
                      '18+ confirm karo aur R-rated mature movies (non-explicit) + partner offers dekho.'
                    )}
                  </p>
                </div>
                <button type="button" className="btn btn-crimson" onClick={() => setShowAgeModal(true)}>
                  <ShieldAlert size={16} />
                  {tr(lang, 'Unlock 18+ Section', '18+ Kholo')}
                </button>
              </div>
            </section>
          )}

          {/* Genres Explorer Grid */}
          {catalog?.genres && catalog.genres.length > 0 && (
            <section className="media-section">
              <div className="section-header">
                <h2 className="section-title">
                  <span className="section-accent-bar" style={{ backgroundColor: 'var(--secondary)' }} />
                  {tr(lang, 'Browse by Genre', 'Genre ke hisaab se Dekho')}
                </h2>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
                {catalog.genres.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className="chip"
                    onClick={() => openGenreView(g.id, g.name, 'all')}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            </section>
          )}

          <AdHighCpmSlot slotKey="home-bottom" />
        </>
      )}

      {/* Age verification modal for 18+ R-Rated */}
      {showAgeModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Age verification"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAgeModal(false);
          }}
        >
          <div className="modal-sheet" style={{ maxWidth: 440, padding: 24, borderRadius: 24 }}>
            <h2 className="panel-title" style={{ color: 'var(--error)' }}>
              <ShieldAlert size={20} />
              18+ Age Verification
            </h2>
            <p className="panel-sub">
              {tr(
                lang,
                'This section contains US R-rated mature cinema (strictly non-explicit). Confirm you are 18+ to unlock.',
                'Is section mein US R-rated mature movies hain (adult explicit nahi). Unlock karne ke liye confirm karo ki aap 18+ ho.'
              )}
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn btn-crimson"
                style={{ flex: 1 }}
                onClick={() => {
                  updateSettings({ matureRatingEnabled: true });
                  setShowAgeModal(false);
                  showToast('18+ R-Rated Cinema unlocked');
                  openGenreView(0, '18+ Mature Cinema', 'mature_r');
                }}
              >
                I am 18+
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowAgeModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
