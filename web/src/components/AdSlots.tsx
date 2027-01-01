import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Share2, Sparkles, X } from 'lucide-react';
import { ADSTERRA_CONFIG } from '../config/apiConfig';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';

function notifyAdScriptBlocked(): void {
  window.dispatchEvent(new Event('snx-ad-script-blocked'));
}

declare global {
  interface Window {
    __snxAdsFreeActive?: boolean;
  }
}

const THIRD_PARTY_AD_HOSTS = [
  'bancadeltempoidea.org',
  'aarems.org',
  'directyp.org',
  'highperformanceformat.com',
  'profitablegatecpm.com'
];

/**
 * Removes injected third-party Popunder / Social Bar scripts and any floating
 * overlay DOM nodes appended outside #root by ad scripts after share reward activates.
 */
export function purgeFloatingAdOverlays(): void {
  try {
    document.getElementById('snx-adsterra-popunder')?.remove();
    document.getElementById('snx-adsterra-socialbar')?.remove();
    document.getElementById('snx-stream-popunder-push')?.remove();

    document.querySelectorAll('script').forEach((s) => {
      const src = (s.getAttribute('src') || '').toLowerCase();
      if (
        src.includes('bancadeltempoidea.org') ||
        src.includes('aarems.org') ||
        src.includes('directyp.org')
      ) {
        s.remove();
      }
    });

    const rootEl = document.getElementById('root');
    Array.from(document.body.children).forEach((el) => {
      if (el === rootEl) return;
      const tag = el.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'link') return;

      const html = (el.outerHTML || '').toLowerCase();
      const matchesHost = THIRD_PARTY_AD_HOSTS.some((h) => html.includes(h));
      const style = window.getComputedStyle(el);
      const isFloatingOverlay =
        (style.position === 'fixed' || style.position === 'sticky' || style.position === 'absolute') &&
        Number(style.zIndex || 0) >= 999;

      if (matchesHost || isFloatingOverlay || tag === 'iframe') {
        el.remove();
      }
    });
  } catch {
    // ignore DOM cleanup errors
  }
}

let lastPopunderPushAtMs = 0;

/**
 * Re-injects the user's Popunder script cleanly so it pushes a fresh popunder ad
 * at most once every 90 seconds (1.5 min). Strictly blocked whenever a Share
 * ad-free pass is active.
 */
export function pushStreamPopunderAd(): void {
  if (!ADSTERRA_CONFIG.ADS_ENABLED || window.__snxAdsFreeActive) return;
  const now = Date.now();
  if (now - lastPopunderPushAtMs < ADSTERRA_CONFIG.POPUNDER_COOLDOWN_MS) return;
  lastPopunderPushAtMs = now;

  const id = 'snx-stream-popunder-push';
  const existing = document.getElementById(id);
  if (existing) existing.remove();

  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.setAttribute('data-cfasync', 'false');
  script.src = `${ADSTERRA_CONFIG.STREAM_POPUNDER_SCRIPT_URL}?t=${now}`;
  script.onerror = () => notifyAdScriptBlocked();
  document.body.appendChild(script);
}

/**
 * Loads global Adsterra Popunder (delayed 1.5 min) + Social Bar scripts for the website.
 * Automatically removed and purged while a Share reward pass is active
 * (only Banner & Native Banner stay ON).
 */
export const AdsterraGlobalLoader: React.FC = () => {
  const { streamAdsAllowed } = useApp();
  const loadedRef = useRef(false);

  useEffect(() => {
    window.__snxAdsFreeActive = !ADSTERRA_CONFIG.ADS_ENABLED || !streamAdsAllowed;

    if (!ADSTERRA_CONFIG.ADS_ENABLED || !streamAdsAllowed) {
      purgeFloatingAdOverlays();
      loadedRef.current = false;
      // Keep sweeping briefly in case a delayed Social Bar timer injects a node
      const sweepId = window.setInterval(purgeFloatingAdOverlays, 1200);
      return () => window.clearInterval(sweepId);
    }
    if (loadedRef.current) return;
    loadedRef.current = true;

    const inject = (src: string, id: string) => {
      if (document.getElementById(id)) return;
      const script = document.createElement('script');
      script.id = id;
      script.src = src;
      script.async = true;
      script.setAttribute('data-cfasync', 'false');
      script.onerror = () => notifyAdScriptBlocked();
      document.body.appendChild(script);
    };

    // Load Social Bar immediately, delay Popunder by 90s (1.5 min) so it doesn't fire instantly
    inject(ADSTERRA_CONFIG.SOCIAL_BAR_SCRIPT_URL, 'snx-adsterra-socialbar');
    const popTimer = window.setTimeout(() => {
      if (!window.__snxAdsFreeActive) {
        lastPopunderPushAtMs = Date.now();
        inject(ADSTERRA_CONFIG.POPUNDER_SCRIPT_URL, 'snx-adsterra-popunder');
      }
    }, ADSTERRA_CONFIG.POPUNDER_INITIAL_DELAY_MS);

    return () => window.clearTimeout(popTimer);
  }, [streamAdsAllowed]);

  return null;
};

/**
 * 468x60 Adsterra Banner slot isolated inside a safe iframe using neutral class names
 * so cosmetic ad-block filters cannot collapse the container.
 * Automatically refreshes every 2 minutes for maximum impressions.
 * - placement="site"   -> Home/Search/Genre/Library/Share/Settings/Legal (always ON when ADS_ENABLED)
 * - placement="stream" -> Inside Video Player (removed during active Share stream ad-free reward)
 */
export const AdBannerSlot: React.FC<{ slotKey?: string; placement?: 'site' | 'stream'; compact?: boolean }> = ({
  slotKey = 'top',
  placement = 'site',
  compact = false
}) => {
  const { siteAdsAllowed, streamAdsAllowed, settings } = useApp();
  const lang = settings.appLanguage;
  const allowed = placement === 'stream' ? streamAdsAllowed : siteAdsAllowed;
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!ADSTERRA_CONFIG.ADS_ENABLED || !allowed) return;
    const id = window.setInterval(() => {
      setRefreshTick((t) => t + 1);
    }, ADSTERRA_CONFIG.AD_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [allowed]);

  if (!ADSTERRA_CONFIG.ADS_ENABLED || !allowed) return null;

  const srcDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;overflow:hidden;background:transparent;display:flex;align-items:center;justify-content:center;height:60px;font-family:system-ui,sans-serif;}.fb{display:none;align-items:center;gap:8px;padding:8px 16px;border-radius:999px;background:#D92638;color:#fff;font-size:12px;font-weight:700;text-decoration:none;}</style></head><body><a id="snxFb" class="fb" href="${ADSTERRA_CONFIG.HIGH_CPM_SMARTLINK_URL}" target="_blank" rel="noopener noreferrer">${tr(lang, 'Sponsored Offer — Open HD Partner', 'Sponsored Offer Kholo')}</a><script type="text/javascript">atOptions={'key':'${ADSTERRA_CONFIG.BANNER_KEY}','format':'iframe','height':${ADSTERRA_CONFIG.BANNER_HEIGHT_PX},'width':${ADSTERRA_CONFIG.BANNER_WIDTH_PX},'params':{}};</script><script type="text/javascript" src="${ADSTERRA_CONFIG.BANNER_SCRIPT_URL}?r=${refreshTick}" onerror="document.getElementById('snxFb').style.display='inline-flex';try{parent.dispatchEvent(new Event('snx-ad-script-blocked'));}catch(e){}"></script></body></html>`;

  return (
    <div
      className="snx-partner-slot"
      style={compact ? { margin: '8px 0', padding: '6px 8px' } : undefined}
      aria-label="Featured partner"
    >
      {!compact && <span className="snx-partner-tag">Featured Partner</span>}
      <div className="snx-partner-frame">
        <iframe
          key={`${slotKey}-${refreshTick}`}
          title={`snx-frame-${slotKey}`}
          srcDoc={srcDoc}
          width={ADSTERRA_CONFIG.BANNER_WIDTH_PX}
          height={ADSTERRA_CONFIG.BANNER_HEIGHT_PX}
          style={{ border: 'none', maxWidth: '100%' }}
          scrolling="no"
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin"
        />
      </div>
    </div>
  );
};

/**
 * 4-in-1 Native Banner frame (Adsterra Native 4-card unit) isolated inside its own
 * srcDoc iframe so multiple instances NEVER collide on container ID across pages or
 * after every 8 posters! Auto-refreshes every 2 minutes.
 */
export const AdNativeSlot: React.FC<{ slotKey?: string }> = ({ slotKey = 'native-main' }) => {
  const { siteAdsAllowed, settings } = useApp();
  const isDark = settings.theme === 'dark';
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    if (!ADSTERRA_CONFIG.ADS_ENABLED || !siteAdsAllowed) return;
    const id = window.setInterval(() => {
      setRefreshTick((t) => t + 1);
    }, ADSTERRA_CONFIG.AD_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [siteAdsAllowed]);

  if (!ADSTERRA_CONFIG.ADS_ENABLED || !siteAdsAllowed) return null;

  const ink = isDark ? '#F2ECE0' : '#1B2B36';
  const cardBg = isDark ? '#1A242D' : '#F4EFE4';
  const borderCol = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(27,43,54,0.14)';
  const subInk = isDark ? '#B2C0CC' : '#536574';

  const fallbackTiles = [
    { badge: 'HD STREAM', title: 'Top Featured Offer' },
    { badge: 'FAST APP', title: 'Trending Partner Pick' },
    { badge: 'BONUS', title: 'Popular User Choice' },
    { badge: 'SPECIAL', title: 'Recommended Deal' }
  ]
    .map(
      (tile) =>
        `<a class="snx-fb-card" href="${ADSTERRA_CONFIG.HIGH_CPM_SMARTLINK_URL}" target="_blank" rel="noopener noreferrer"><span class="snx-fb-badge">${tile.badge}</span><span class="snx-fb-title">${tile.title}</span><span class="snx-fb-cta">Open →</span></a>`
    )
    .join('');

  const srcDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
    *{box-sizing:border-box}
    html,body{margin:0;padding:4px;background:transparent;font-family:system-ui,-apple-system,sans-serif;color:${ink};overflow-x:hidden;}
    #${ADSTERRA_CONFIG.NATIVE_BANNER_CONTAINER_ID}{width:100%;}
    .snx-fb-grid{display:none;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;width:100%;}
    @media(max-width:640px){.snx-fb-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}
    .snx-fb-card{display:flex;flex-direction:column;justify-content:space-between;gap:8px;padding:12px;border-radius:12px;background:${cardBg};border:1px solid ${borderCol};text-decoration:none;color:${ink};min-height:110px;}
    .snx-fb-badge{display:inline-block;width:fit-content;font-size:10px;font-weight:800;letter-spacing:.06em;padding:3px 7px;border-radius:999px;background:#D92638;color:#fff;}
    .snx-fb-title{font-size:13px;font-weight:700;line-height:1.3;}
    .snx-fb-cta{font-size:11px;font-weight:700;color:${subInk};}
  </style></head><body>
    <div id="${ADSTERRA_CONFIG.NATIVE_BANNER_CONTAINER_ID}"></div>
    <div id="snxFbGrid" class="snx-fb-grid">${fallbackTiles}</div>
    <script async="async" data-cfasync="false" src="${ADSTERRA_CONFIG.NATIVE_BANNER_SCRIPT_URL}?r=${refreshTick}" onerror="document.getElementById('snxFbGrid').style.display='grid';try{parent.dispatchEvent(new Event('snx-ad-script-blocked'));}catch(e){}"></script>
    <script>
      setTimeout(function(){
        var c=document.getElementById('${ADSTERRA_CONFIG.NATIVE_BANNER_CONTAINER_ID}');
        if(c && (!c.innerHTML || c.innerHTML.trim()==='')){
          document.getElementById('snxFbGrid').style.display='grid';
        }
      },4500);
    </script>
  </body></html>`;

  return (
    <div className="snx-partner-slot" aria-label="Recommended partners grid">
      <span className="snx-partner-tag">Featured Partners • 4-in-1</span>
      <iframe
        key={`${slotKey}-${refreshTick}-${isDark ? 'd' : 'l'}`}
        title={`snx-native-grid-${slotKey}`}
        srcDoc={srcDoc}
        className="snx-native-frame"
        scrolling="auto"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin"
      />
    </div>
  );
};

/**
 * High-CPM Direct Smartlink sponsor card (directyp.org) using neutral class names
 * so cosmetic filters do not hide it.
 */
export const AdSmartlinkCard: React.FC<{
  slotKey?: string;
  compact?: boolean;
  placement?: 'site' | 'stream';
  matureTheme?: boolean;
}> = ({ slotKey = 'smart', compact = false, placement = 'site', matureTheme = false }) => {
  const { streamAdsAllowed, settings } = useApp();
  const lang = settings.appLanguage;
  const allowed = streamAdsAllowed;
  void placement;
  if (!ADSTERRA_CONFIG.ADS_ENABLED || !allowed) return null;

  return (
    <a
      key={slotKey}
      href={ADSTERRA_CONFIG.HIGH_CPM_SMARTLINK_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="snx-partner-slot"
      style={{
        textDecoration: 'none',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: compact ? '10px 14px' : '16px 20px',
        margin: compact ? '6px 0' : undefined,
        background: matureTheme
          ? 'linear-gradient(135deg, rgba(217, 38, 56, 0.16) 0%, var(--surface) 100%)'
          : 'linear-gradient(135deg, var(--gold-container) 0%, var(--surface) 100%)',
        borderStyle: 'solid',
        borderColor: matureTheme
          ? 'color-mix(in srgb, var(--share-crimson) 45%, transparent)'
          : 'color-mix(in srgb, var(--gold) 45%, transparent)',
        cursor: 'pointer'
      }}
      aria-label="Partner recommendation"
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
        <span
          style={{
            width: compact ? 34 : 40,
            height: compact ? 34 : 40,
            borderRadius: 12,
            background: matureTheme ? 'var(--share-crimson)' : 'var(--gold)',
            color: '#FFF',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0
          }}
        >
          <Sparkles size={compact ? 16 : 19} />
        </span>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              color: matureTheme ? 'var(--share-crimson)' : 'var(--gold)',
              letterSpacing: '0.06em'
            }}
          >
            {matureTheme ? '18+ FEATURED PARTNER' : 'PARTNER OFFER'}
          </div>
          <div style={{ fontWeight: 700, fontSize: compact ? '0.86rem' : '0.94rem', color: 'var(--text)' }}>
            {matureTheme
              ? tr(lang, 'Exclusive 18+ VIP Partner Offer', '18+ Special Partner Offer Dekhein')
              : tr(lang, 'Recommended HD Partner Offer', 'Special Partner Offer Dekhein')}
          </div>
        </div>
      </div>

      <span className={`btn btn-sm ${matureTheme ? 'btn-crimson' : 'btn-primary'}`} style={{ flexShrink: 0 }}>
        {tr(lang, 'Open', 'Open')}
        <ExternalLink size={14} />
      </span>
    </a>
  );
};

/**
 * High-earning combo placed on EVERY page and after EVERY 8 posters:
 * - Direct Smartlink Card (directyp.org)
 * - Isolated 4-in-1 Native Banner Frame (auto-refreshes every 2 minutes)
 */
export const AdHighCpmSlot: React.FC<{ slotKey: string; matureTheme?: boolean }> = ({
  slotKey,
  matureTheme = false
}) => {
  const { siteAdsAllowed } = useApp();
  if (!ADSTERRA_CONFIG.ADS_ENABLED || !siteAdsAllowed) return null;

  return (
    <div style={{ margin: '14px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <AdSmartlinkCard slotKey={`${slotKey}-smart`} matureTheme={matureTheme} />
      <AdNativeSlot slotKey={`${slotKey}-native`} />
    </div>
  );
};

/**
 * Floating Sticky Bottom Ad Strip (always visible on browse pages, auto-refreshes every 2 min).
 * Can be minimized for the current view; re-appears automatically later.
 */
export const StickyBottomAdBar: React.FC = () => {
  const { siteAdsAllowed, playbackCtx, showInterstitialAd } = useApp();
  const [hidden, setHidden] = useState(false);

  if (!ADSTERRA_CONFIG.ADS_ENABLED || !siteAdsAllowed || playbackCtx || showInterstitialAd || hidden) {
    return null;
  }

  return (
    <div className="snx-sticky-ad" role="region" aria-label="Sponsored bottom strip">
      <div className="snx-sticky-ad-inner">
        <AdBannerSlot slotKey="sticky-bottom" compact />
        <button
          type="button"
          className="snx-sticky-ad-close"
          onClick={() => setHidden(true)}
          aria-label="Hide bottom sponsor banner"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};

/**
 * Dedicated Social Banner iframe slot loading:
 * <script data-cfasync="false" src="https://bancadeltempoidea.org/14/8f6d6a71693c24f7d7e8318e18b2b44e"></script>
 * Uses neutral class names and provides a fallback offer button if blocked.
 */
export const AdSocialBarSlot: React.FC<{ slotKey?: string }> = ({ slotKey = 'social-popup' }) => {
  const { settings } = useApp();
  const lang = settings.appLanguage;
  const fallbackTitle = tr(lang, 'Featured Partner Offer', 'Special Partner Offer');
  const fallbackSub = tr(
    lang,
    'Tap below to open the live sponsor offer while Social Banner loads.',
    'Social Banner load na ho to neeche sponsor offer kholo.'
  );
  const fallbackCta = tr(lang, 'Open Offer', 'Offer Kholo');

  const srcDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><style>
    *{box-sizing:border-box}
    html,body{margin:0;padding:8px;min-height:200px;background:transparent;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;}
    .fb{display:none;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:18px;border-radius:16px;background:rgba(217,38,56,0.10);border:1px solid rgba(217,38,56,0.28);width:100%;max-width:340px;}
    .fb-tag{font-size:10px;font-weight:800;letter-spacing:.08em;color:#D92638;text-transform:uppercase;}
    .fb-title{font-size:15px;font-weight:800;color:#1B2B36;}
    .fb-sub{font-size:12px;color:#536574;line-height:1.4;}
    .fb-btn{display:inline-flex;align-items:center;gap:6px;padding:10px 20px;border-radius:999px;background:#D92638;color:#fff;font-size:13px;font-weight:700;text-decoration:none;margin-top:4px;}
  </style></head><body>
    <div id="snxSocialFb" class="fb">
      <span class="fb-tag">Sponsored</span>
      <div class="fb-title">${fallbackTitle}</div>
      <div class="fb-sub">${fallbackSub}</div>
      <a class="fb-btn" href="${ADSTERRA_CONFIG.HIGH_CPM_SMARTLINK_URL}" target="_blank" rel="noopener noreferrer">${fallbackCta} →</a>
    </div>
    <script data-cfasync="false" src="${ADSTERRA_CONFIG.SOCIAL_BAR_SCRIPT_URL}" onerror="document.getElementById('snxSocialFb').style.display='flex';try{parent.dispatchEvent(new Event('snx-ad-script-blocked'));}catch(e){}"></script>
    <script>
      setTimeout(function(){
        var hasAd = false;
        var children = document.body.children;
        for (var i = 0; i < children.length; i++) {
          var el = children[i];
          var tag = el.tagName.toLowerCase();
          if (tag === 'script' || tag === 'style' || el.id === 'snxSocialFb') continue;
          if ((el.offsetHeight || 0) > 12 || (el.innerHTML && el.innerHTML.trim() !== '')) {
            hasAd = true;
            break;
          }
        }
        if (!hasAd) {
          var fb = document.getElementById('snxSocialFb');
          if (fb) fb.style.display = 'flex';
        }
      }, 3500);
    </script>
  </body></html>`;

  return (
    <div
      className="snx-partner-slot"
      style={{ margin: '6px 0', padding: '6px', minHeight: 210 }}
      aria-label="Social banner sponsor"
    >
      <div className="snx-partner-frame" style={{ width: '100%', minHeight: 204 }}>
        <iframe
          key={slotKey}
          title={`snx-social-${slotKey}`}
          srcDoc={srcDoc}
          style={{ width: '100%', height: 220, border: 'none', background: 'transparent' }}
          scrolling="auto"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </div>
  );
};

/**
 * App-wide popup modal hosting the live Social Banner script
 * (replaces the old banner/native popup stack).
 */
export const InterstitialAdModal: React.FC = () => {
  const { showInterstitialAd, dismissInterstitialAd, streamAdsAllowed, settings } = useApp();
  const [countdown, setCountdown] = useState(3);
  const lang = settings.appLanguage;

  useEffect(() => {
    if (!showInterstitialAd || !streamAdsAllowed) return;
    setCountdown(3);
    const id = window.setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [showInterstitialAd, streamAdsAllowed]);

  if (!ADSTERRA_CONFIG.ADS_ENABLED || !streamAdsAllowed || !showInterstitialAd) return null;

  return (
    <div
      className="modal-backdrop snx-interstitial-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Social banner"
    >
      <div className="modal-sheet snx-interstitial-sheet">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span className="badge badge-gold">
            {tr(lang, 'SOCIAL BANNER', 'SOCIAL BANNER')}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            disabled={countdown > 0}
            onClick={dismissInterstitialAd}
            aria-label="Close social banner"
          >
            <X size={15} />
            {countdown > 0
              ? tr(lang, `Wait ${countdown}s`, `Ruko ${countdown}s`)
              : tr(lang, 'Close Ad', 'Band Karo')}
          </button>
        </div>

        <AdSocialBarSlot slotKey="interstitial-social" />
      </div>
    </div>
  );
};

/**
 * 8-second + 10-minute Streaming Ad-Break modal — removed while Share stream ad-free reward is active.
 */
export const StreamingAdBreakModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onGoShare: () => void;
}> = ({ open, onClose, onGoShare }) => {
  const { settings } = useApp();
  const lang = settings.appLanguage;

  if (!ADSTERRA_CONFIG.ADS_ENABLED || !open) return null;

  return (
    <div className="modal-backdrop snx-top-modal" role="dialog" aria-modal="true" aria-label="Stream break">
      <div className="modal-sheet" style={{ maxWidth: 520, padding: 24, borderRadius: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span className="badge badge-gold">{tr(lang, 'Stream Ad Break', 'Stream Ad Break')}</span>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close break"
          >
            <X size={18} />
          </button>
        </div>

        <h2 className="panel-title" style={{ fontSize: '1.3rem', marginBottom: 6 }}>
          {tr(lang, 'Remove Stream Ads!', 'Stream Ads Band Karo!')}
        </h2>
        <p className="panel-sub">
          {tr(
            lang,
            'Share 1× for 30 min break, 3× for 2 hours, or 5× for 12 hours Stream Ad-Free (removes ONLY video player stream ads).',
            '1 share = 30 min, 3 share = 2 ghante, ya 5 share = 12 ghante SIRF stream ke ads band!'
          )}
        </p>

        <AdBannerSlot slotKey="stream-break" placement="stream" />
        <AdSmartlinkCard slotKey="stream-break-smart" placement="stream" compact />

        <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-crimson" style={{ flex: 1 }} onClick={onGoShare}>
            <Share2 size={17} />
            {tr(lang, 'Open Share Hub', 'Share Karke Free Karo')}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            {tr(lang, 'Continue Watching', 'Dekhte Raho')}
          </button>
        </div>
      </div>
    </div>
  );
};
