import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppSettings,
  AppTab,
  DownloadItem,
  GenreMediaFilter,
  GenreViewState,
  HistoryItem,
  LegalSectionId,
  LibraryTab,
  MediaSummary,
  PlaybackContext,
  ServerConfig,
  ServerProvider,
  ShareTaskState
} from '../types/media';
import {
  BUILTIN_PROVIDERS,
  fetchRemoteRegistry,
  flattenProviders
} from '../config/servers';
import { ADSTERRA_CONFIG } from '../config/apiConfig';
import {
  loadCachedProviders,
  loadDownloads,
  loadHistory,
  loadRecentSearches,
  loadSettings,
  loadShareState,
  loadWatchlist,
  saveCachedProviders,
  saveDownloads,
  saveHistory,
  saveRecentSearches,
  saveSettings,
  saveShareState,
  saveWatchlist
} from '../utils/storage';
import {
  applyVerifiedShareReward,
  computeShareProgress,
  isStartupAdGraceActive,
  SHARE_CONSTANTS,
  ShareTaskProgress
} from '../utils/shareTask';

interface TrailerState {
  title: string;
  youtubeKey: string;
}

interface TabSnapshot {
  tab: AppTab;
  genreState: GenreViewState;
  legalSection: LegalSectionId;
}

interface AppContextValue {
  nowMs: number;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  toggleTheme: () => void;
  providers: ServerProvider[];
  allServers: ServerConfig[];
  syncingServers: boolean;
  syncServers: (customUrl?: string, silent?: boolean) => Promise<void>;
  watchlist: MediaSummary[];
  isInWatchlist: (media: MediaSummary) => boolean;
  toggleWatchlist: (media: MediaSummary) => void;
  history: HistoryItem[];
  recordHistory: (ctx: PlaybackContext) => void;
  clearHistory: () => void;
  downloads: DownloadItem[];
  recordDownload: (item: Omit<DownloadItem, 'downloadKey' | 'startedAt'>) => void;
  removeDownload: (downloadKey: string) => void;
  clearDownloads: () => void;
  libraryTab: LibraryTab;
  setLibraryTab: (tab: LibraryTab) => void;
  openLibraryDownloads: () => void;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  legalSection: LegalSectionId;
  setLegalSection: (section: LegalSectionId) => void;
  openLegal: (section?: LegalSectionId) => void;
  genreState: GenreViewState;
  openGenreView: (genreId: number, genreName: string, filter?: GenreMediaFilter) => void;
  detailsTarget: MediaSummary | null;
  openDetails: (media: MediaSummary) => void;
  closeDetails: () => void;
  playbackCtx: PlaybackContext | null;
  openPlayer: (ctx: PlaybackContext) => void;
  updatePlaybackEpisode: (season: number, episode: number) => void;
  closePlayer: () => void;
  trailerState: TrailerState | null;
  openTrailer: (title: string, youtubeKey: string) => void;
  closeTrailer: () => void;
  downloadTarget: PlaybackContext | null;
  openDownload: (ctx: PlaybackContext) => void;
  closeDownload: () => void;
  shareState: ShareTaskState;
  shareProgress: ShareTaskProgress;
  siteAdsAllowed: boolean;
  streamAdsAllowed: boolean;
  startPendingShare: (target: string) => void;
  verifyManualShareReturn: () => void;
  shareRewardPopup: string | null;
  dismissShareRewardPopup: () => void;
  showShareReminder: boolean;
  dismissShareReminder: () => void;
  showInterstitialAd: boolean;
  dismissInterstitialAd: () => void;
  maybeShowInterstitialAd: (force?: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [providers, setProviders] = useState<ServerProvider[]>(() => loadCachedProviders() || BUILTIN_PROVIDERS);
  const [syncingServers, setSyncingServers] = useState(false);

  const [watchlist, setWatchlist] = useState<MediaSummary[]>(() => loadWatchlist());
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const [downloads, setDownloads] = useState<DownloadItem[]>(() => loadDownloads());
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('watchlist');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [shareState, setShareState] = useState<ShareTaskState>(() => loadShareState());
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [activeTab, setActiveTabRaw] = useState<AppTab>('home');
  const [legalSection, setLegalSection] = useState<LegalSectionId>('how_it_works');
  const [genreState, setGenreState] = useState<GenreViewState>({
    genreId: 0,
    genreName: 'Explore All',
    filter: 'all'
  });

  const [detailsTarget, setDetailsTarget] = useState<MediaSummary | null>(null);
  const [playbackCtx, setPlaybackCtx] = useState<PlaybackContext | null>(null);
  const [trailerState, setTrailerState] = useState<TrailerState | null>(null);
  const [downloadTarget, setDownloadTarget] = useState<PlaybackContext | null>(null);
  const [showShareReminder, setShowShareReminder] = useState(false);
  const [showInterstitialAd, setShowInterstitialAd] = useState(false);
  const [shareRewardPopup, setShareRewardPopup] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Refs synced for popstate (step-by-step hardware/browser Back button support)
  const activeTabRef = useRef<AppTab>('home');
  const genreStateRef = useRef<GenreViewState>(genreState);
  const legalSectionRef = useRef<LegalSectionId>(legalSection);
  const tabHistoryRef = useRef<TabSnapshot[]>([]);
  const detailsRef = useRef<MediaSummary | null>(null);
  const playbackRef = useRef<PlaybackContext | null>(null);
  const trailerRef = useRef<TrailerState | null>(null);
  const downloadRef = useRef<PlaybackContext | null>(null);
  const shareReminderRef = useRef(false);
  const interstitialRef = useRef(false);
  const pushedDepthRef = useRef(0);
  const suppressPopCountRef = useRef(0);
  const lastInterstitialAtRef = useRef(0);

  useEffect(() => { activeTabRef.current = activeTab; }, [activeTab]);
  useEffect(() => { genreStateRef.current = genreState; }, [genreState]);
  useEffect(() => { legalSectionRef.current = legalSection; }, [legalSection]);
  useEffect(() => { detailsRef.current = detailsTarget; }, [detailsTarget]);
  useEffect(() => { playbackRef.current = playbackCtx; }, [playbackCtx]);
  useEffect(() => { trailerRef.current = trailerState; }, [trailerState]);
  useEffect(() => { downloadRef.current = downloadTarget; }, [downloadTarget]);
  useEffect(() => { shareReminderRef.current = showShareReminder; }, [showShareReminder]);
  useEffect(() => { interstitialRef.current = showInterstitialAd; }, [showInterstitialAd]);

  const pushHistoryStep = useCallback((tag: string) => {
    try {
      window.history.pushState({ snxStep: tag, depth: pushedDepthRef.current + 1 }, '');
      pushedDepthRef.current += 1;
    } catch {
      // ignore if history API is restricted
    }
  }, []);

  const popHistoryStepFromUi = useCallback(() => {
    if (pushedDepthRef.current <= 0) return;
    pushedDepthRef.current -= 1;
    suppressPopCountRef.current += 1;
    try {
      window.history.back();
    } catch {
      suppressPopCountRef.current = Math.max(0, suppressPopCountRef.current - 1);
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Theme sync on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  // Persist changes
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveWatchlist(watchlist), [watchlist]);
  useEffect(() => saveHistory(history), [history]);
  useEffect(() => saveDownloads(downloads), [downloads]);
  useEffect(() => saveRecentSearches(recentSearches), [recentSearches]);
  useEffect(() => saveShareState(shareState), [shareState]);

  // Live clock tick for Share timer & Coming Soon auto-unlock check
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const shareProgress = useMemo(() => computeShareProgress(shareState, nowMs), [shareState, nowMs]);
  const graceActive = useMemo(
    () => isStartupAdGraceActive(shareState.firstOpenTimestampMs, nowMs),
    [shareState.firstOpenTimestampMs, nowMs]
  );
  // Classic 1/3-share (30m/2h) + New 5-share (12h) keep Banner & Native Banner ON,
  // and remove Popunder, Social Bar, Popup dialog & Stream Break ads!
  const siteAdsAllowed = ADSTERRA_CONFIG.ADS_ENABLED && !graceActive;
  const streamAdsAllowed = ADSTERRA_CONFIG.ADS_ENABLED && !shareProgress.isAnyStreamAdFreeActive && !graceActive;

  // Sudden App-Wide Popup trigger (removed while Share reward is active)
  const maybeShowInterstitialAd = useCallback(
    (force = false) => {
      if (!ADSTERRA_CONFIG.ADS_ENABLED || !streamAdsAllowed) return;
      if (interstitialRef.current) return;
      // Do not interrupt active video playback (stream has its own dedicated ad break)
      if (playbackRef.current && !force) return;
      const now = Date.now();
      if (!force && now - lastInterstitialAtRef.current < ADSTERRA_CONFIG.INTERSTITIAL_COOLDOWN_MS) {
        return;
      }
      lastInterstitialAtRef.current = now;
      pushHistoryStep('interstitial');
      setShowInterstitialAd(true);
    },
    [streamAdsAllowed, pushHistoryStep]
  );

  // Automatic periodic popup ad across the app every 3 minutes (paused while Share reward is active)
  useEffect(() => {
    if (!streamAdsAllowed) {
      setShowInterstitialAd(false);
      return;
    }
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !playbackRef.current) {
        maybeShowInterstitialAd(false);
      }
    }, ADSTERRA_CONFIG.INTERSTITIAL_AUTO_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [streamAdsAllowed, maybeShowInterstitialAd]);

  // Periodic 10-min Share reminder popup (never interrupts while already on Share Hub)
  useEffect(() => {
    if (!ADSTERRA_CONFIG.ADS_ENABLED || shareProgress.isAnyStreamAdFreeActive || graceActive) return;
    const id = window.setInterval(() => {
      if (activeTabRef.current !== 'share' && !shareReminderRef.current) {
        pushHistoryStep('share-reminder');
        setShowShareReminder(true);
      }
    }, SHARE_CONSTANTS.PERIODIC_SHARE_REMINDER_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [shareProgress.isAnyStreamAdFreeActive, graceActive, pushHistoryStep]);

  // Step-by-step Hardware / Browser Back button handler (closes 1 overlay or steps back 1 tab at a time)
  useEffect(() => {
    const onPopState = () => {
      if (suppressPopCountRef.current > 0) {
        suppressPopCountRef.current -= 1;
        return;
      }
      pushedDepthRef.current = Math.max(0, pushedDepthRef.current - 1);

      if (interstitialRef.current) {
        setShowInterstitialAd(false);
        return;
      }
      if (shareReminderRef.current) {
        setShowShareReminder(false);
        return;
      }
      if (trailerRef.current) {
        setTrailerState(null);
        return;
      }
      if (downloadRef.current) {
        setDownloadTarget(null);
        return;
      }
      if (playbackRef.current) {
        setPlaybackCtx(null);
        return;
      }
      if (detailsRef.current) {
        setDetailsTarget(null);
        return;
      }
      if (tabHistoryRef.current.length > 0) {
        const prev = tabHistoryRef.current.pop()!;
        setGenreState(prev.genreState);
        setLegalSection(prev.legalSection);
        setActiveTabRaw(prev.tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (activeTabRef.current !== 'home') {
        setActiveTabRaw('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const setActiveTab = useCallback(
    (tab: AppTab) => {
      if (tab === activeTabRef.current) return;
      tabHistoryRef.current.push({
        tab: activeTabRef.current,
        genreState: genreStateRef.current,
        legalSection: legalSectionRef.current
      });
      pushHistoryStep(`tab:${tab}`);
      setActiveTabRaw(tab);
    },
    [pushHistoryStep]
  );

  const openLegal = useCallback(
    (section: LegalSectionId = 'how_it_works') => {
      setDetailsTarget(null);
      setPlaybackCtx(null);
      setTrailerState(null);
      setDownloadTarget(null);
      setLegalSection(section);
      if (activeTabRef.current !== 'legal') {
        tabHistoryRef.current.push({
          tab: activeTabRef.current,
          genreState: genreStateRef.current,
          legalSection: legalSectionRef.current
        });
        pushHistoryStep(`legal:${section}`);
        setActiveTabRaw('legal');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushHistoryStep]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  }, []);

  const syncServers = useCallback(
    async (customUrl?: string, silent = false) => {
      const targetUrl = (customUrl ?? settings.remoteServersUrl).trim();
      if (!targetUrl) return;
      setSyncingServers(true);
      try {
        const merged = await fetchRemoteRegistry(targetUrl);
        setProviders(merged);
        saveCachedProviders(merged);
        setSettings((prev) => ({ ...prev, lastServerSyncAt: Date.now(), remoteServersUrl: targetUrl }));
        if (!silent) {
          showToast(
            settings.appLanguage === 'hi_latn'
              ? `Servers update ho gaye (${flattenProviders(merged).length} active)`
              : `Servers synced (${flattenProviders(merged).length} active)`
          );
        }
      } catch {
        if (!silent) {
          showToast(
            settings.appLanguage === 'hi_latn'
              ? 'Remote server sync fail hua — built-in list active hai'
              : 'Remote sync failed — using built-in servers'
          );
        }
      } finally {
        setSyncingServers(false);
      }
    },
    [settings.appLanguage, settings.remoteServersUrl, showToast]
  );

  // Auto-sync remote servers silently on boot
  useEffect(() => {
    void syncServers(undefined, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allServers = useMemo(() => flattenProviders(providers), [providers]);

  const isInWatchlist = useCallback(
    (media: MediaSummary) => watchlist.some((item) => item.kind === media.kind && item.id === media.id),
    [watchlist]
  );

  const toggleWatchlist = useCallback(
    (media: MediaSummary) => {
      setWatchlist((prev) => {
        const exists = prev.some((item) => item.kind === media.kind && item.id === media.id);
        if (exists) {
          showToast(settings.appLanguage === 'hi_latn' ? 'Watchlist se hata diya' : 'Removed from Watchlist');
          return prev.filter((item) => !(item.kind === media.kind && item.id === media.id));
        }
        showToast(settings.appLanguage === 'hi_latn' ? 'Watchlist mein save ho gaya' : 'Saved to Watchlist');
        return [media, ...prev];
      });
    },
    [settings.appLanguage, showToast]
  );

  const recordHistory = useCallback((ctx: PlaybackContext) => {
    const entry: HistoryItem = {
      ...ctx.media,
      season: ctx.season,
      episode: ctx.episode,
      totalEpisodes: ctx.totalEpisodes,
      watchedAt: Date.now()
    };
    setHistory((prev) => [
      entry,
      ...prev.filter((item) => !(item.kind === entry.kind && item.id === entry.id))
    ]);
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    showToast(settings.appLanguage === 'hi_latn' ? 'Watch history clear ho gayi' : 'Watch history cleared');
  }, [settings.appLanguage, showToast]);

  const recordDownload = useCallback((item: Omit<DownloadItem, 'downloadKey' | 'startedAt'>) => {
    const key = `${item.kind}:${item.id}:${item.season}:${item.episode}:${item.quality}:${item.audioLabel}`;
    const entry: DownloadItem = {
      ...item,
      downloadKey: key,
      startedAt: Date.now()
    };
    setDownloads((prev) => [entry, ...prev.filter((d) => d.downloadKey !== key)]);
  }, []);

  const removeDownload = useCallback((downloadKey: string) => {
    setDownloads((prev) => prev.filter((d) => d.downloadKey !== downloadKey));
  }, []);

  const clearDownloads = useCallback(() => {
    setDownloads([]);
    showToast(settings.appLanguage === 'hi_latn' ? 'Downloads list clear ho gayi' : 'Downloads list cleared');
  }, [settings.appLanguage, showToast]);

  const openLibraryDownloads = useCallback(() => {
    setDownloadTarget(null);
    setPlaybackCtx(null);
    setDetailsTarget(null);
    setLibraryTab('downloads');
    if (activeTabRef.current !== 'library') {
      tabHistoryRef.current.push({
        tab: activeTabRef.current,
        genreState: genreStateRef.current,
        legalSection: legalSectionRef.current
      });
      pushHistoryStep('library:downloads');
      setActiveTabRaw('library');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pushHistoryStep]);

  const addRecentSearch = useCallback((q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => [trimmed, ...prev.filter((x) => x.toLowerCase() !== trimmed.toLowerCase())]);
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  const openGenreView = useCallback(
    (genreId: number, genreName: string, filter: GenreMediaFilter = 'all') => {
      tabHistoryRef.current.push({
        tab: activeTabRef.current,
        genreState: genreStateRef.current,
        legalSection: legalSectionRef.current
      });
      pushHistoryStep(`genre:${filter}`);
      setGenreState({ genreId, genreName, filter });
      setActiveTabRaw('genre');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      maybeShowInterstitialAd(filter === 'mature_r');
    },
    [pushHistoryStep, maybeShowInterstitialAd]
  );

  const openDetails = useCallback(
    (media: MediaSummary) => {
      if (!detailsRef.current) pushHistoryStep(`details:${media.id}`);
      setDetailsTarget(media);
      maybeShowInterstitialAd(false);
    },
    [pushHistoryStep, maybeShowInterstitialAd]
  );

  const closeDetails = useCallback(() => {
    if (!detailsRef.current) return;
    setDetailsTarget(null);
    popHistoryStepFromUi();
  }, [popHistoryStepFromUi]);

  const openPlayer = useCallback(
    (ctx: PlaybackContext) => {
      // Keep detailsTarget underneath PlayerModal so Back returns step-by-step: Player -> Details -> List
      if (!playbackRef.current) pushHistoryStep(`player:${ctx.media.id}`);
      setPlaybackCtx(ctx);
      recordHistory(ctx);
    },
    [recordHistory, pushHistoryStep]
  );

  const updatePlaybackEpisode = useCallback(
    (season: number, episode: number) => {
      setPlaybackCtx((prev) => {
        if (!prev) return null;
        const next = { ...prev, season, episode };
        recordHistory(next);
        return next;
      });
    },
    [recordHistory]
  );

  const closePlayer = useCallback(() => {
    if (!playbackRef.current) return;
    setPlaybackCtx(null);
    popHistoryStepFromUi();
  }, [popHistoryStepFromUi]);

  const openTrailer = useCallback(
    (title: string, youtubeKey: string) => {
      if (!trailerRef.current) pushHistoryStep('trailer');
      setTrailerState({ title, youtubeKey });
    },
    [pushHistoryStep]
  );

  const closeTrailer = useCallback(() => {
    if (!trailerRef.current) return;
    setTrailerState(null);
    popHistoryStepFromUi();
  }, [popHistoryStepFromUi]);

  const openDownload = useCallback(
    (ctx: PlaybackContext) => {
      if (!downloadRef.current) pushHistoryStep('download');
      setDownloadTarget(ctx);
    },
    [pushHistoryStep]
  );

  const closeDownload = useCallback(() => {
    if (!downloadRef.current) return;
    setDownloadTarget(null);
    popHistoryStepFromUi();
  }, [popHistoryStepFromUi]);

  // Share Task verification on visibilitychange / window focus
  const startPendingShare = useCallback((target: string) => {
    setShareState((prev) => ({
      ...prev,
      pendingShareStartedAtMs: Date.now(),
      pendingShareTarget: target
    }));
  }, []);

  const verifyPendingShare = useCallback((showEarlyFeedback = false) => {
    setShareState((prev) => {
      if (!prev.pendingShareStartedAtMs) {
        if (showEarlyFeedback) {
          window.setTimeout(() => {
            showToast(
              settings.appLanguage === 'hi_latn'
                ? 'Pehle upar se koi share app chuno!'
                : 'Pick a share app above first!'
            );
          }, 0);
        }
        return prev;
      }
      const elapsed = Date.now() - prev.pendingShareStartedAtMs;
      if (elapsed < SHARE_CONSTANTS.MIN_SHARE_AWAY_DURATION_MS) {
        if (showEarlyFeedback) {
          const waitSec = Math.max(1, Math.ceil((SHARE_CONSTANTS.MIN_SHARE_AWAY_DURATION_MS - elapsed) / 1000));
          window.setTimeout(() => {
            showToast(
              settings.appLanguage === 'hi_latn'
                ? `Share complete hone mein ${waitSec}s baki hain...`
                : `Please wait ${waitSec}s while share completes...`
            );
          }, 0);
        }
        return prev;
      }
      const res = applyVerifiedShareReward(prev, Date.now());
      if (res.counted) {
        const msg = res.justUnlockedTwelveHours
          ? `12h VIP Pass unlocked! (+${res.classicGrantedLabel} added)`
          : res.justUnlockedTwoHours
            ? `2h Bonus unlocked! (${res.fiveCycleCount}/5 toward 12h VIP)`
            : `+${res.classicGrantedLabel} unlocked! (${res.fiveCycleCount}/5 toward 12h VIP)`;
        window.setTimeout(() => {
          showToast(msg);
          setShowShareReminder(false);
          setShowInterstitialAd(false);
          setShareRewardPopup(msg);
        }, 20);
        return res.nextState;
      }
      return { ...prev, pendingShareStartedAtMs: 0, pendingShareTarget: '' };
    });
  }, [showToast, settings.appLanguage]);

  const verifyManualShareReturn = useCallback(() => {
    verifyPendingShare(true);
  }, [verifyPendingShare]);

  const dismissShareRewardPopup = useCallback(() => {
    setShareRewardPopup(null);
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') verifyPendingShare();
    };
    const onFocus = () => verifyPendingShare();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    };
  }, [verifyPendingShare]);

  const dismissShareReminder = useCallback(() => {
    if (!shareReminderRef.current) return;
    setShowShareReminder(false);
    popHistoryStepFromUi();
  }, [popHistoryStepFromUi]);

  const dismissInterstitialAd = useCallback(() => {
    if (!interstitialRef.current) return;
    setShowInterstitialAd(false);
    popHistoryStepFromUi();
  }, [popHistoryStepFromUi]);

  const value = useMemo<AppContextValue>(
    () => ({
      nowMs,
      settings,
      updateSettings,
      toggleTheme,
      providers,
      allServers,
      syncingServers,
      syncServers,
      watchlist,
      isInWatchlist,
      toggleWatchlist,
      history,
      recordHistory,
      clearHistory,
      downloads,
      recordDownload,
      removeDownload,
      clearDownloads,
      libraryTab,
      setLibraryTab,
      openLibraryDownloads,
      recentSearches,
      addRecentSearch,
      clearRecentSearches,
      activeTab,
      setActiveTab,
      legalSection,
      setLegalSection,
      openLegal,
      genreState,
      openGenreView,
      detailsTarget,
      openDetails,
      closeDetails,
      playbackCtx,
      openPlayer,
      updatePlaybackEpisode,
      closePlayer,
      trailerState,
      openTrailer,
      closeTrailer,
      downloadTarget,
      openDownload,
      closeDownload,
      shareState,
      shareProgress,
      siteAdsAllowed,
      streamAdsAllowed,
      startPendingShare,
      verifyManualShareReturn,
      shareRewardPopup,
      dismissShareRewardPopup,
      showShareReminder,
      dismissShareReminder,
      showInterstitialAd,
      dismissInterstitialAd,
      maybeShowInterstitialAd,
      toast,
      showToast
    }),
    [
      nowMs,
      settings,
      updateSettings,
      toggleTheme,
      providers,
      allServers,
      syncingServers,
      syncServers,
      watchlist,
      isInWatchlist,
      toggleWatchlist,
      history,
      recordHistory,
      clearHistory,
      downloads,
      recordDownload,
      removeDownload,
      clearDownloads,
      libraryTab,
      setLibraryTab,
      openLibraryDownloads,
      recentSearches,
      addRecentSearch,
      clearRecentSearches,
      activeTab,
      setActiveTab,
      legalSection,
      setLegalSection,
      openLegal,
      genreState,
      openGenreView,
      detailsTarget,
      openDetails,
      closeDetails,
      playbackCtx,
      openPlayer,
      updatePlaybackEpisode,
      closePlayer,
      trailerState,
      openTrailer,
      closeTrailer,
      downloadTarget,
      openDownload,
      closeDownload,
      shareState,
      shareProgress,
      siteAdsAllowed,
      streamAdsAllowed,
      startPendingShare,
      verifyManualShareReturn,
      shareRewardPopup,
      dismissShareRewardPopup,
      showShareReminder,
      dismissShareReminder,
      showInterstitialAd,
      dismissInterstitialAd,
      maybeShowInterstitialAd,
      toast,
      showToast
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
