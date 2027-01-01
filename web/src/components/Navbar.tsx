import React from 'react';
import {
  Bookmark,
  Home,
  Moon,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Tv
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';

export const Navbar: React.FC = () => {
  const { activeTab, setActiveTab, settings, toggleTheme, shareProgress, downloads } = useApp();
  const lang = settings.appLanguage;

  const go = (tab: typeof activeTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => go('home')}
            aria-label="StreamNux Home"
          >
            <img
              src="/logo.png"
              alt="StreamNux"
              className="brand-mark"
              style={{ objectFit: 'cover', background: '#F8F4E8', padding: 1 }}
            />
            <span className="brand-text">
              Stream<span>Nux</span>
            </span>
          </button>

          <nav className="desktop-nav" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-pill ${activeTab === 'home' || activeTab === 'genre' ? 'active' : ''}`}
              onClick={() => go('home')}
            >
              <Home size={16} />
              {tr(lang, 'Home', 'Home')}
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'anime' ? 'active' : ''}`}
              onClick={() => go('anime')}
            >
              <Sparkles size={16} />
              {tr(lang, 'Anime', 'Anime')}
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'quicktv' ? 'active' : ''}`}
              onClick={() => go('quicktv')}
            >
              <Tv size={16} />
              {tr(lang, 'Quick TV', 'Quick TV')}
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'search' ? 'active' : ''}`}
              onClick={() => go('search')}
            >
              <Search size={16} />
              {tr(lang, 'Search', 'Khojo')}
            </button>
            <button
              type="button"
              className={`nav-pill share-pill ${activeTab === 'share' ? 'active' : ''}`}
              onClick={() => go('share')}
            >
              <Share2 size={16} />
              {tr(lang, 'Share', 'Share')}
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'library' ? 'active' : ''}`}
              onClick={() => go('library')}
            >
              <Bookmark size={16} />
              {tr(lang, 'Library', 'Library')}
              {downloads.length > 0 ? ` (${downloads.length})` : ''}
            </button>
            <button
              type="button"
              className={`nav-pill ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => go('settings')}
            >
              <Settings size={16} />
              {tr(lang, 'Settings', 'Settings')}
            </button>
          </nav>

          <div className="topbar-actions">
            {shareProgress.isAnyStreamAdFreeActive && (
              <button
                type="button"
                className="chip-status share-unlocked"
                onClick={() => go('share')}
                title={tr(lang, 'Stream ad-free active', 'Stream ad-free time chalu hai')}
              >
                <ShieldCheck size={14} />
                {shareProgress.remainingFormatted}
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={settings.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {settings.theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
        </div>
      </header>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`bottom-tab ${activeTab === 'home' || activeTab === 'genre' ? 'active' : ''}`}
          onClick={() => go('home')}
        >
          <Home size={20} />
          <span>{tr(lang, 'Home', 'Home')}</span>
        </button>
        <button
          type="button"
          className={`bottom-tab ${activeTab === 'search' ? 'active' : ''}`}
          onClick={() => go('search')}
        >
          <Search size={20} />
          <span>{tr(lang, 'Search', 'Khojo')}</span>
        </button>
        <button
          type="button"
          className={`bottom-tab-share ${activeTab === 'share' ? 'active' : ''}`}
          onClick={() => go('share')}
          aria-label="Share rewards"
        >
          <span className="bottom-tab-share-fab">
            <Share2 size={20} />
          </span>
          <span>{shareProgress.isAnyStreamAdFreeActive ? 'FREE' : tr(lang, 'Share', 'Share')}</span>
        </button>
        <button
          type="button"
          className={`bottom-tab ${activeTab === 'library' ? 'active' : ''}`}
          onClick={() => go('library')}
        >
          <Bookmark size={20} />
          <span>{tr(lang, 'Library', 'Library')}</span>
        </button>
        <button
          type="button"
          className={`bottom-tab ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => go('settings')}
        >
          <Settings size={20} />
          <span>{tr(lang, 'Settings', 'Settings')}</span>
        </button>
      </nav>
    </>
  );
};
