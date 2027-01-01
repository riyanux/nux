import React from 'react';
import { Gift, Share2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';

export const ShareReminderModal: React.FC = () => {
  const { showShareReminder, dismissShareReminder, setActiveTab, closePlayer, closeDetails, settings, shareProgress } = useApp();
  const lang = settings.appLanguage;

  if (!showShareReminder) return null;

  return (
    <div
      className="modal-backdrop snx-top-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Unlock ad-free time"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismissShareReminder();
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 460, padding: 26, borderRadius: 24, textAlign: 'center' }}>
        <button
          type="button"
          className="modal-close"
          style={{ background: 'var(--surface-variant)', color: 'var(--text)' }}
          onClick={dismissShareReminder}
          aria-label="Dismiss reminder"
        >
          <X size={18} />
        </button>

        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: 999,
            background: 'var(--share-container)',
            color: 'var(--share-crimson)',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 14px'
          }}
        >
          <Gift size={28} />
        </div>

        <h2 className="panel-title" style={{ justifyContent: 'center', fontSize: '1.35rem' }}>
          {tr(lang, 'Remove Stream Ads!', 'Stream Ads Band Karo!')}
        </h2>
        <p className="panel-sub">
          {tr(
            lang,
            `1 share = 30 min, 3 shares = 2 hours, or 5 shares (${shareProgress.fiveCycleCompleted}/5 done) = 12 hours Stream Ad-Free ONLY.`,
            `1 share = 30 min, 3 share = 2 ghante, ya 5 share (${shareProgress.fiveCycleCompleted}/5 done) = 12 ghante SIRF video stream ads band!`
          )}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            className="btn btn-crimson"
            onClick={() => {
              dismissShareReminder();
              closePlayer();
              closeDetails();
              setActiveTab('share');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <Share2 size={17} />
            {tr(lang, 'Open Share Hub', 'Share Hub Kholo')}
          </button>
          <button type="button" className="btn btn-secondary" onClick={dismissShareReminder}>
            {tr(lang, 'Maybe Later', 'Baad Mein')}
          </button>
        </div>
      </div>
    </div>
  );
};
