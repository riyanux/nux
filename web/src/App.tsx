import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { DetailsModal } from './components/DetailsModal';
import { PlayerModal } from './components/PlayerModal';
import { TrailerModal } from './components/TrailerModal';
import { DownloadModal } from './components/DownloadModal';
import { ShareReminderModal } from './components/ShareReminderModal';
import {
  AdsterraGlobalLoader,
  InterstitialAdModal,
  StickyBottomAdBar
} from './components/AdSlots';
import { AntiAdBlockGuard } from './components/AntiAdBlockGuard';
import { HomeView } from './views/HomeView';
import { GenreView } from './views/GenreView';
import { SearchView } from './views/SearchView';
import { ShareView } from './views/ShareView';
import { LibraryView } from './views/LibraryView';
import { SettingsView } from './views/SettingsView';
import { LegalView } from './views/LegalView';
import { AnimeView } from './views/AnimeView';
import { QuickTvView } from './views/QuickTvView';

const AppShell: React.FC = () => {
  const { activeTab, toast } = useApp();

  return (
    <div className="app-shell">
      <AdsterraGlobalLoader />
      <Navbar />

      <main className="app-main">
        {activeTab === 'home' && <HomeView />}
        {activeTab === 'anime' && <AnimeView />}
        {activeTab === 'quicktv' && <QuickTvView />}
        {activeTab === 'genre' && <GenreView />}
        {activeTab === 'search' && <SearchView />}
        {activeTab === 'share' && <ShareView />}
        {activeTab === 'library' && <LibraryView />}
        {activeTab === 'settings' && <SettingsView />}
        {activeTab === 'legal' && <LegalView />}
      </main>

      <Footer />
      <StickyBottomAdBar />

      <DetailsModal />
      <PlayerModal />
      <TrailerModal />
      <DownloadModal />
      <ShareReminderModal />
      <InterstitialAdModal />
      <AntiAdBlockGuard />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <AppShell />
  </AppProvider>
);

export default App;
