import React from 'react';
import {
  Bookmark,
  Clock,
  Download,
  ExternalLink,
  FolderOpen,
  Play,
  Trash2,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PosterGridWithAds } from '../components/PosterGridWithAds';
import { AdBannerSlot, AdHighCpmSlot } from '../components/AdSlots';
import { formatKindLabel, tr } from '../utils/i18n';
import { isDirectVideoUrl, sanitizeHttpUrl, triggerRealDownload } from '../utils/streamProbe';

export const LibraryView: React.FC = () => {
  const {
    watchlist,
    history,
    downloads,
    libraryTab,
    setLibraryTab,
    clearHistory,
    removeDownload,
    clearDownloads,
    openDetails,
    openPlayer,
    settings
  } = useApp();
  const lang = settings.appLanguage;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
          {tr(lang, 'Your Library', 'Meri Library')}
        </h1>

        {libraryTab === 'history' && history.length > 0 && (
          <button type="button" className="btn btn-sm btn-danger" onClick={clearHistory}>
            <Trash2 size={15} />
            {tr(lang, 'Clear History', 'History Clear Karo')}
          </button>
        )}

        {libraryTab === 'downloads' && downloads.length > 0 && (
          <button type="button" className="btn btn-sm btn-danger" onClick={clearDownloads}>
            <Trash2 size={15} />
            {tr(lang, 'Clear Downloads', 'List Clear Karo')}
          </button>
        )}
      </div>

      <div className="chip-row" style={{ marginBottom: 18 }}>
        <button
          type="button"
          className={`chip ${libraryTab === 'watchlist' ? 'active' : ''}`}
          onClick={() => setLibraryTab('watchlist')}
        >
          <Bookmark size={15} />
          {tr(lang, `Watchlist (${watchlist.length})`, `Saved (${watchlist.length})`)}
        </button>
        <button
          type="button"
          className={`chip ${libraryTab === 'history' ? 'active' : ''}`}
          onClick={() => setLibraryTab('history')}
        >
          <Clock size={15} />
          {tr(lang, `Watch History (${history.length})`, `History (${history.length})`)}
        </button>
        <button
          type="button"
          className={`chip ${libraryTab === 'downloads' ? 'active' : ''}`}
          onClick={() => setLibraryTab('downloads')}
        >
          <Download size={15} />
          {tr(lang, `Downloads (${downloads.length})`, `Downloads (${downloads.length})`)}
        </button>
      </div>

      <AdBannerSlot slotKey="library-top" />

      {libraryTab === 'watchlist' ? (
        watchlist.length === 0 ? (
          <div className="panel empty-state">
            <Bookmark size={38} color="var(--text-muted)" />
            <h3>{tr(lang, 'Your Watchlist is empty', 'Watchlist khali hai')}</h3>
            <p>
              {tr(
                lang,
                'Tap "Save" on any movie, series, or anime to keep it here.',
                'Kisi bhi movie, series ya anime ko Save karo to wo yahan dikhega.'
              )}
            </p>
          </div>
        ) : (
          <PosterGridWithAds items={watchlist} groupPrefix="watchlist" onItemClick={openDetails} />
        )
      ) : libraryTab === 'history' ? (
        history.length === 0 ? (
          <div className="panel empty-state">
            <Clock size={38} color="var(--text-muted)" />
            <h3>{tr(lang, 'No watch history yet', 'Abhi kuch nahi dekha')}</h3>
            <p>
              {tr(
                lang,
                'Anything you watch will appear here for quick resume.',
                'Jo bhi dekhoge wo yahan resume karne ke liye save rahega.'
              )}
            </p>
          </div>
        ) : (
          <PosterGridWithAds
            items={history}
            groupPrefix="history"
            subtitleGetter={(item) =>
              item.kind === 'movie'
                ? formatKindLabel(item.kind)
                : `S${item.season} E${item.episode} • ${formatKindLabel(item.kind)}`
            }
            onItemClick={(item) =>
              openPlayer({
                media: item,
                season: item.season || 1,
                episode: item.episode || 1,
                totalEpisodes: item.totalEpisodes || 1
              })
            }
          />
        )
      ) : (
        <div>
          <section className="panel" style={{ marginBottom: 16, borderColor: 'var(--primary)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <span
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: 'var(--primary-container)',
                  color: 'var(--primary)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0
                }}
              >
                <FolderOpen size={20} />
              </span>
              <div style={{ fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 2 }}>
                  {tr(lang, 'How web downloads work', 'Web downloads kaise kaam karte hain')}
                </div>
                {tr(
                  lang,
                  'Direct .mp4/.m3u8 links download straight to your device Downloads folder. For third-party embed servers, browsers cannot extract raw video bytes (so no fake .html files are created) — tap Open Server or Play here. Full offline video caching works inside the Android app.',
                  'Direct .mp4/.m3u8 links seedha aapke device ke Downloads folder mein download hote hain. Third-party embed players se browser raw MP4 nahi nikaal sakta (isliye fake .html files hata di gayi hain) — yahan Open Server ya Play dabao. Real offline video download Android app mein chalta hai.'
                )}
              </div>
            </div>
          </section>

          {downloads.length === 0 ? (
            <div className="panel empty-state">
              <Download size={38} color="var(--text-muted)" />
              <h3>{tr(lang, 'No downloads tracked yet', 'Abhi koi download nahi hai')}</h3>
              <p>
                {tr(
                  lang,
                  'Tap Download on any movie, series, or anime to save its mirror link here.',
                  'Kisi bhi movie ya episode pe Download dabao, wo yahan list mein save hoga.'
                )}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {downloads.map((item) => {
                const isEp = item.kind !== 'movie';
                return (
                  <div
                    key={item.downloadKey}
                    className="panel"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      padding: 12,
                      flexWrap: 'wrap'
                    }}
                  >
                    {item.posterUrl ? (
                      <img
                        src={item.posterUrl}
                        alt={item.title}
                        style={{
                          width: 58,
                          height: 84,
                          objectFit: 'cover',
                          borderRadius: 10,
                          flexShrink: 0,
                          background: 'var(--surface-variant)'
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 58,
                          height: 84,
                          borderRadius: 10,
                          flexShrink: 0,
                          background: 'var(--surface-variant)',
                          display: 'grid',
                          placeItems: 'center'
                        }}
                      >
                        <Download size={20} color="var(--text-muted)" />
                      </div>
                    )}

                    <div style={{ flex: 1, minWidth: 160 }}>
                      <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--text)' }}>
                        {item.title}
                        {isEp ? ` · S${item.season} E${item.episode}` : ''}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 5 }}>
                        <span className="badge badge-gold">{item.quality}</span>
                        <span className="badge badge-hindi">{item.audioLabel}</span>
                        <span className="badge badge-server">{item.mirrorName}</span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 6, fontFamily: 'var(--font-mono)' }}>
                        {new Date(item.startedAt).toLocaleString()}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {(() => {
                        const safeMirror = sanitizeHttpUrl(item.mirrorUrl || '');
                        const isDirect = Boolean(safeMirror && isDirectVideoUrl(safeMirror));
                        if (isDirect && safeMirror) {
                          return (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => {
                                const titleLabel = isEp
                                  ? `${item.title} S${item.season}E${item.episode}`
                                  : item.title;
                                triggerRealDownload({
                                  filename: `${titleLabel}_${item.quality.replace(/\s+/g, '')}`,
                                  title: titleLabel,
                                  language: item.audioLabel,
                                  quality: item.quality,
                                  directUrl: safeMirror,
                                  mirrors: [
                                    { name: item.mirrorName, lang: item.audioLabel, url: safeMirror }
                                  ]
                                });
                              }}
                            >
                              <Download size={14} />
                              {tr(lang, 'Download Video', 'Download Video')}
                            </button>
                          );
                        }
                        if (safeMirror) {
                          return (
                            <a
                              href={safeMirror}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-primary"
                              style={{ textDecoration: 'none' }}
                            >
                              <ExternalLink size={14} />
                              {tr(lang, 'Open Server', 'Open Server')}
                            </a>
                          );
                        }
                        return null;
                      })()}
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() =>
                          openPlayer({
                            media: item,
                            season: item.season || 1,
                            episode: item.episode || 1,
                            totalEpisodes: item.totalEpisodes || 1
                          })
                        }
                      >
                        <Play size={14} />
                        {tr(lang, 'Play', 'Play')}
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => removeDownload(item.downloadKey)}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <AdHighCpmSlot slotKey="library-bottom" />
    </div>
  );
};
