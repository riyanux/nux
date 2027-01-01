import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Gift,
  Info,
  MessageCircle,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Timer,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildShareMessage, SHARE_CONSTANTS } from '../utils/shareTask';
import { AdBannerSlot, AdHighCpmSlot } from '../components/AdSlots';
import { tr } from '../utils/i18n';

interface ShareChannel {
  id: 'whatsapp' | 'telegram' | 'facebook' | 'twitter' | 'native';
  label: string;
  url: string;
}

export const ShareView: React.FC = () => {
  const {
    nowMs,
    shareProgress,
    shareState,
    startPendingShare,
    verifyManualShareReturn,
    shareRewardPopup,
    dismissShareRewardPopup,
    showToast,
    settings
  } = useApp();
  const lang = settings.appLanguage;
  const message = buildShareMessage();
  const shareUrl = 'https://riyanux.github.io/nux-share/';
  const classicTarget = SHARE_CONSTANTS.THREE_SHARE_TARGET;
  const fiveTarget = SHARE_CONSTANTS.FIVE_SHARE_TARGET;

  const [activeShareModal, setActiveShareModal] = useState<ShareChannel | null>(null);
  const [claimWaitSec, setClaimWaitSec] = useState(0);

  const hasPending = shareState.pendingShareStartedAtMs > 0;

  useEffect(() => {
    if (!hasPending) {
      setClaimWaitSec(0);
      return;
    }
    const elapsed = nowMs - shareState.pendingShareStartedAtMs;
    const left = Math.max(0, Math.ceil((SHARE_CONSTANTS.MIN_SHARE_AWAY_DURATION_MS - elapsed) / 1000));
    setClaimWaitSec(left);
  }, [hasPending, nowMs, shareState.pendingShareStartedAtMs]);

  useEffect(() => {
    if (shareRewardPopup) {
      setActiveShareModal(null);
    }
  }, [shareRewardPopup]);

  const openShareChannel = async (channel: ShareChannel) => {
    startPendingShare(channel.id);
    setActiveShareModal(channel);

    if (channel.id === 'native' && navigator.share) {
      try {
        await navigator.share({
          title: 'StreamNux - Free Movies, TV Shows & Anime',
          text: message,
          url: shareUrl
        });
        verifyManualShareReturn();
        return;
      } catch {
        // Fallback: keep in-app share modal open so user can copy/share & verify
      }
    }

    if (channel.url) {
      window.open(channel.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      showToast(tr(lang, 'Share message & link copied!', 'Link aur message copy ho gaya!'));
    } catch {
      showToast(tr(lang, 'Copy failed — please tap a share app above.', 'Copy nahi hua — upar se share app chuno.'));
    }
  };

  const channels: ShareChannel[] = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      url: `https://wa.me/?text=${encodeURIComponent(message)}`
    },
    {
      id: 'telegram',
      label: 'Telegram',
      url: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(message)}`
    },
    {
      id: 'facebook',
      label: 'Facebook',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(message)}`
    },
    {
      id: 'twitter',
      label: 'X / Twitter',
      url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}`
    },
    {
      id: 'native',
      label: tr(lang, 'More Apps', 'Aur Apps'),
      url: `https://wa.me/?text=${encodeURIComponent(message)}`
    }
  ];

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      <AdBannerSlot slotKey="share-top" />

      {/* Compact VIP Header */}
      <section className="share-hero" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.2)', padding: '5px 12px', borderRadius: 999, fontSize: '0.76rem', fontWeight: 800, fontFamily: 'var(--font-mono)', marginBottom: 8 }}>
              {shareProgress.isAnyStreamAdFreeActive ? <ShieldCheck size={14} /> : <Gift size={14} />}
              {shareProgress.tierLabel.toUpperCase()}
            </div>
            <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-display)', fontSize: 'clamp(1.45rem, 3.2vw, 2rem)' }}>
              {tr(lang, 'VIP Share Pass', 'VIP Share Pass')}
            </h1>
            <p style={{ margin: 0, opacity: 0.94, fontSize: '0.9rem' }}>
              {tr(
                lang,
                '1× = 30m · 3× = +2h · 5× = 12h VIP · Keeps Banner & Native Banner only',
                '1× = 30m · 3× = +2h · 5× = 12h VIP · Sirf Banner aur Native Banner rahenge'
              )}
            </p>
          </div>

          <div
            style={{
              background: 'rgba(0,0,0,0.22)',
              borderRadius: 16,
              padding: '10px 16px',
              textAlign: 'center',
              minWidth: 146
            }}
          >
            <div style={{ fontSize: '0.7rem', opacity: 0.85, fontFamily: 'var(--font-mono)' }}>
              {shareProgress.isAnyStreamAdFreeActive ? 'ADS BACK IN' : '5-SHARE GOAL'}
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
              {shareProgress.isAnyStreamAdFreeActive
                ? shareProgress.remainingFormatted
                : `${shareProgress.fiveCycleCompleted}/${fiveTarget}`}
            </div>
          </div>
        </div>

        <div className="progress-track" aria-label="5-share progress">
          <div
            className="progress-fill"
            style={{ width: `${Math.max(shareProgress.fiveCycleCompleted > 0 ? 12 : 4, Math.round(shareProgress.fiveProgressFraction * 100))}%` }}
          />
        </div>
      </section>

      {/* 1. CHOOSE SHARE APP — MOVED TO THE VERY TOP */}
      <section className="panel" style={{ marginBottom: 16, borderColor: 'var(--share-crimson)' }}>
        <h2 className="panel-title">
          <Share2 size={18} color="var(--share-crimson)" />
          {tr(lang, 'Choose Share App', 'Kis App se Share Karein')}
        </h2>
        <p className="panel-sub">
          {tr(
            lang,
            'Tap any app below — a share popup opens immediately so you can send & claim your ad-free pass.',
            'Kisi bhi app par tap karo — share popup turant khulega aur verify karte hi popups/stream ads band ho jayenge.'
          )}
        </p>

        <div className="share-grid">
          <button type="button" className="share-target-btn whatsapp" onClick={() => void openShareChannel(channels[0])}>
            <MessageCircle size={19} />
            WhatsApp
          </button>
          <button type="button" className="share-target-btn telegram" onClick={() => void openShareChannel(channels[1])}>
            <Send size={19} />
            Telegram
          </button>
          <button type="button" className="share-target-btn" onClick={() => void openShareChannel(channels[2])}>
            <ExternalLink size={18} />
            Facebook
          </button>
          <button type="button" className="share-target-btn" onClick={() => void openShareChannel(channels[3])}>
            <Share2 size={18} />
            X / Twitter
          </button>
          <button type="button" className="share-target-btn" onClick={() => void openShareChannel(channels[4])}>
            <Share2 size={18} />
            {tr(lang, 'More Apps', 'Aur Apps')}
          </button>
          <button type="button" className="share-target-btn" onClick={() => void handleCopy()}>
            <Copy size={18} />
            {tr(lang, 'Copy Link', 'Copy Link')}
          </button>
        </div>
      </section>

      {hasPending && (
        <div
          className="panel"
          style={{ marginBottom: 16, borderColor: 'var(--share-crimson)', background: 'var(--share-container)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 800, color: 'var(--share-ink)' }}>
                {tr(lang, 'Share verification ready', 'Share verify karne ke liye ready')}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--share-ink)', opacity: 0.88 }}>
                {claimWaitSec > 0
                  ? tr(lang, `Complete share (${claimWaitSec}s left)...`, `Share complete karo (${claimWaitSec}s baki)...`)
                  : tr(lang, 'Tap Claim Reward below to unlock & turn off popups.', 'Popup & stream ads band karne ke liye Claim Reward dabao.')}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-crimson btn-sm"
              disabled={claimWaitSec > 0}
              onClick={verifyManualShareReturn}
            >
              <CheckCircle2 size={16} />
              {claimWaitSec > 0 ? `${claimWaitSec}s` : tr(lang, 'Claim Reward', 'Reward Lo')}
            </button>
          </div>
        </div>
      )}

      {/* 2. YOUR STATS — COMPLETE SCHEDULE, COUNTDOWN & AD PLACEMENTS */}
      <section className="panel" style={{ marginBottom: 16, borderColor: shareProgress.isAnyStreamAdFreeActive ? 'var(--success)' : 'var(--gold)' }}>
        <h2 className="panel-title">
          <Sparkles size={18} color="var(--gold)" />
          {tr(lang, 'Your Stats & Ads Schedule', 'Aapke Stats aur Ads Ka Time')}
        </h2>

        <div className="setting-row">
          <span>{tr(lang, 'Total Shares Done', 'Total Shares Hue')}</span>
          <strong>{shareProgress.shareCount}</strong>
        </div>
        <div className="setting-row">
          <span>{tr(lang, 'Total Ad-Free Earned', 'Total Ad-Free Mila')}</span>
          <strong>{shareProgress.totalClaimedFormatted}</strong>
        </div>
        <div className="setting-row">
          <span>{tr(lang, 'Ads Return In (Countdown)', 'Kitni Der Baad Ads Aayenge')}</span>
          <strong style={{ color: shareProgress.isAnyStreamAdFreeActive ? 'var(--success)' : 'var(--share-crimson)' }}>
            {shareProgress.isAnyStreamAdFreeActive
              ? tr(lang, `${shareProgress.remainingFormatted} left`, `${shareProgress.remainingFormatted} baad ads aayenge`)
              : tr(lang, 'Active Now (Share to turn OFF)', 'Abhi ON hain (Share karke OFF karo)')}
          </strong>
        </div>
        <div className="setting-row">
          <span>{tr(lang, 'Next Share Reward', 'Agla Share Karne Pe')}</span>
          <strong style={{ color: 'var(--primary)' }}>
            {shareProgress.sharesRemainingFor12h === 1
              ? '12h VIP Pass'
              : `+${shareProgress.nextClassicRewardLabel}`}
          </strong>
        </div>

        {/* Kitne Share Pe Kitne Ads Free */}
        <div style={{ marginTop: 12, padding: 12, borderRadius: 12, background: 'var(--surface-variant)', border: '1px solid var(--border)' }}>
          <div style={{ fontWeight: 800, fontSize: '0.84rem', marginBottom: 6 }}>
            {tr(lang, 'How Many Shares = How Long Ad-Free', 'Kitne Share Pe Kitne Ads Free')}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 6, fontSize: '0.82rem' }}>
            <div><strong>1 Share:</strong> 30 min OFF</div>
            <div><strong>2 Shares:</strong> 1 hour total</div>
            <div><strong>3 Shares:</strong> +2 hours bonus</div>
            <div><strong>5 Shares:</strong> 12 hours VIP</div>
          </div>
        </div>

        {/* Kon-Kon Si Jagah Ke Ads Hatenge vs Rahenge */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginTop: 10 }}>
          <div style={{ padding: 12, borderRadius: 12, background: 'var(--primary-container)', color: 'var(--primary-container-ink)' }}>
            <div style={{ fontWeight: 800, fontSize: '0.8rem', marginBottom: 4 }}>
              {tr(lang, 'REMOVED (OFF AFTER SHARE)', 'HATENGE (Share Ke Baad OFF)')}
            </div>
            <div style={{ fontSize: '0.8rem', lineHeight: 1.55 }}>
              • Popunder ads (site &amp; stream)<br />
              • Social Bar &amp; Popup modal<br />
              • 8s / 10m Video Break popup<br />
              • Player banner &amp; Smartlink cards
            </div>
          </div>
          <div style={{ padding: 12, borderRadius: 12, background: 'var(--surface-variant)', color: 'var(--text)' }}>
            <div style={{ fontWeight: 800, fontSize: '0.8rem', marginBottom: 4 }}>
              {tr(lang, 'STAYS ON (LIGHTWEIGHT ONLY)', 'RAHENGE (Sirf Ye Chalu)')}
            </div>
            <div style={{ fontSize: '0.8rem', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
              • Standard Banner ads<br />
              • Native Banner ads (4-in-1 grid)<br />
              • Keeps StreamNux free for all
            </div>
          </div>
        </div>
      </section>

      {/* Dual Reward Checklists */}
      <div className="settings-grid" style={{ marginBottom: 16 }}>
        <section className="panel" style={{ borderColor: shareProgress.isAdBreakUnlocked ? 'var(--success)' : undefined }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
            <h2 className="panel-title" style={{ margin: 0 }}>
              <Timer size={18} color="var(--gold)" />
              {tr(lang, 'Classic Tier (1× / 3×)', 'Classic Tier (1× / 3×)')}
            </h2>
            <span className="badge badge-gold">
              {shareProgress.classicCycleCompleted}/{classicTarget}
            </span>
          </div>
          <div className="setting-row">
            <span>1 Share</span>
            <span className={`badge ${shareProgress.isSingleShareDone ? 'badge-hindi' : 'badge-gold'}`}>
              {shareProgress.isSingleShareDone ? 'DONE' : '30 MIN'}
            </span>
          </div>
          <div className="setting-row">
            <span>2 Shares</span>
            <span className={`badge ${shareProgress.isTwoSharesDone ? 'badge-hindi' : 'badge-gold'}`}>
              {shareProgress.isTwoSharesDone ? 'DONE' : '+30 MIN'}
            </span>
          </div>
          <div className="setting-row">
            <span>3rd Share Bonus</span>
            <span className={`badge ${shareProgress.isThreeShareBonusDone ? 'badge-hindi' : 'badge-gold'}`}>
              {shareProgress.isThreeShareBonusDone ? 'DONE' : '+2 HOURS'}
            </span>
          </div>
        </section>

        <section className="panel" style={{ borderColor: shareProgress.isStreamAdFree12hUnlocked ? 'var(--success)' : 'var(--share-crimson)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
            <h2 className="panel-title" style={{ margin: 0 }}>
              <Info size={18} color="var(--share-crimson)" />
              {tr(lang, 'VIP 5-Share Tier', 'VIP 5-Share Tier')}
            </h2>
            <span className="badge badge-hindi">
              {shareProgress.fiveCycleCompleted}/{fiveTarget}
            </span>
          </div>
          {[1, 2, 3, 4, 5].map((step) => {
            const done = shareProgress.fiveCycleCompleted >= step;
            return (
              <div key={step} className="setting-row" style={{ padding: '6px 0' }}>
                <span>
                  Share {step}
                  {step === 5 ? ' (12h VIP)' : ''}
                </span>
                <span className={`badge ${step === 5 ? 'badge-hindi' : 'badge-gold'}`}>
                  {done ? 'DONE' : step === 5 ? '12H OFF' : `${step}/5`}
                </span>
              </div>
            );
          })}
        </section>
      </div>

      <AdHighCpmSlot slotKey="share-bottom" />

      {/* In-App Share Action Popup (always opens cleanly even when window.open is blocked) */}
      {activeShareModal && (
        <div
          className="modal-backdrop snx-top-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`Share via ${activeShareModal.label}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveShareModal(null);
          }}
        >
          <div className="modal-sheet" style={{ maxWidth: 440, padding: 22, borderRadius: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>
                {tr(lang, `Share via ${activeShareModal.label}`, `${activeShareModal.label} se Share Karo`)}
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setActiveShareModal(null)}
                aria-label="Close share popup"
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.5 }}>
              {tr(
                lang,
                'Send the invite below to a friend or group, then tap Claim Reward to remove Popups & Stream Ads right away.',
                'Niche wala invite friend/group ko bhejo, phir Claim Reward dabao — Popups aur Stream Ads turant hat jayenge.'
              )}
            </p>
            <div
              style={{
                padding: 10,
                borderRadius: 12,
                background: 'var(--surface-variant)',
                fontSize: '0.78rem',
                whiteSpace: 'pre-wrap',
                marginBottom: 12,
                maxHeight: 120,
                overflowY: 'auto'
              }}
            >
              {message}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <a
                href={activeShareModal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={16} />
                {tr(lang, `Open ${activeShareModal.label}`, `${activeShareModal.label} Kholo`)}
              </a>
              <button type="button" className="btn btn-secondary" onClick={() => void handleCopy()}>
                <Copy size={16} />
                {tr(lang, 'Copy Share Link', 'Link Copy Karo')}
              </button>
              <button
                type="button"
                className="btn btn-crimson"
                disabled={claimWaitSec > 0}
                onClick={verifyManualShareReturn}
              >
                <CheckCircle2 size={17} />
                {claimWaitSec > 0
                  ? tr(lang, `Please wait ${claimWaitSec}s...`, `${claimWaitSec}s ruko...`)
                  : tr(lang, 'I Shared — Claim Reward', 'Share Ho Gaya — Ads Hatao')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reward Unlocked Confirmation Popup */}
      {shareRewardPopup && (
        <div
          className="modal-backdrop snx-top-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Share reward unlocked"
          onClick={(e) => {
            if (e.target === e.currentTarget) dismissShareRewardPopup();
          }}
        >
          <div className="modal-sheet" style={{ maxWidth: 420, padding: 24, borderRadius: 22, textAlign: 'center' }}>
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 999,
                background: 'var(--primary-container)',
                color: 'var(--success)',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 12px'
              }}
            >
              <ShieldCheck size={28} />
            </div>
            <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)' }}>
              {tr(lang, 'Ads Removed!', 'Ads Hat Gaye!')}
            </h3>
            <p style={{ margin: '0 0 12px', fontWeight: 700, color: 'var(--primary)' }}>
              {shareRewardPopup}
            </p>
            <p style={{ margin: '0 0 16px', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {tr(
                lang,
                `OFF: Popunder, Social Bar, Popup, Video Break & Smartlinks. ON: Banner & Native Banner only. Ads return in ${shareProgress.remainingFormatted}.`,
                `OFF: Popunder, Social Bar, Popup, Video Break & Smartlinks. ON: Sirf Banner & Native Banner. Ads wapas aayenge ${shareProgress.remainingFormatted} baad.`
              )}
            </p>
            <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={dismissShareRewardPopup}>
              {tr(lang, 'Awesome!', 'Theek Hai')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
