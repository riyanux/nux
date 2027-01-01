import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, ShieldAlert } from 'lucide-react';
import { ADSTERRA_CONFIG } from '../config/apiConfig';
import { useApp } from '../context/AppContext';
import { tr } from '../utils/i18n';

const CHECK_INTERVAL_MS = 60_000;
const INITIAL_DELAY_MS = 2_200;

async function isSameOriginReachable(): Promise<boolean> {
  if (!navigator.onLine) return false;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4_000);
    const res = await fetch(`/favicon.png?snx_ping=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal
    });
    window.clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

function checkCosmeticBait(): boolean {
  if (typeof document === 'undefined' || !document.body) return false;
  const bait = document.createElement('div');
  bait.className = 'adsbox ad-banner pub_300x250 pub_728x90 text-ad textAd ad-unit';
  bait.setAttribute('aria-hidden', 'true');
  bait.innerHTML = '&nbsp;';
  bait.style.cssText =
    'position:absolute;left:-9999px;top:-9999px;width:10px;height:10px;pointer-events:none;opacity:0.01;';
  document.body.appendChild(bait);

  const computed = window.getComputedStyle(bait);
  const hidden =
    computed.display === 'none' ||
    computed.visibility === 'hidden' ||
    bait.offsetHeight === 0 ||
    bait.clientHeight === 0;

  bait.remove();
  return hidden;
}

async function probeAdNetworkUrl(url: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5_000);
    await fetch(`${url}${url.includes('?') ? '&' : '?'}snx_chk=${Date.now()}`, {
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-store',
      signal: controller.signal
    });
    window.clearTimeout(timer);
    return true;
  } catch (err) {
    // Ignore timeout aborts so slow mobile connections don't cause false positives
    if (err instanceof DOMException && err.name === 'AbortError') {
      return true;
    }
    return false;
  }
}

export const AntiAdBlockGuard: React.FC = () => {
  const { settings } = useApp();
  const lang = settings.appLanguage;
  const [blocked, setBlocked] = useState(false);
  const [checking, setChecking] = useState(false);
  const [detectedReason, setDetectedReason] = useState<'extension' | 'dns' | ''>('');

  const runDetection = useCallback(async () => {
    if (!ADSTERRA_CONFIG.ADS_ENABLED) {
      setBlocked(false);
      return;
    }

    setChecking(true);
    try {
      // 1) Cosmetic filter check (uBlock, AdBlock Plus, Brave cosmetic rules)
      if (checkCosmeticBait()) {
        setDetectedReason('extension');
        setBlocked(true);
        return;
      }

      // 2) Confirm user actually has internet before blaming an ad blocker
      const online = await isSameOriginReachable();
      if (!online) {
        setBlocked(false);
        return;
      }

      // 3) Network-level probe against the real ad scripts (catches Brave Shields, DNS filters, extensions)
      const [popOk, bannerOk, nativeOk] = await Promise.all([
        probeAdNetworkUrl(ADSTERRA_CONFIG.POPUNDER_SCRIPT_URL),
        probeAdNetworkUrl(ADSTERRA_CONFIG.BANNER_SCRIPT_URL),
        probeAdNetworkUrl(ADSTERRA_CONFIG.NATIVE_BANNER_SCRIPT_URL)
      ]);

      if (!popOk || !bannerOk || !nativeOk) {
        setDetectedReason('dns');
        setBlocked(true);
        return;
      }

      setDetectedReason('');
      setBlocked(false);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!ADSTERRA_CONFIG.ADS_ENABLED) return;

    const initialTimer = window.setTimeout(() => {
      void runDetection();
    }, INITIAL_DELAY_MS);

    const interval = window.setInterval(() => {
      void runDetection();
    }, CHECK_INTERVAL_MS);

    const handleScriptError = () => {
      void runDetection();
    };

    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        void runDetection();
      }
    };

    window.addEventListener('snx-ad-script-blocked', handleScriptError);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      window.removeEventListener('snx-ad-script-blocked', handleScriptError);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [runDetection]);

  useEffect(() => {
    if (!blocked) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [blocked]);

  if (!ADSTERRA_CONFIG.ADS_ENABLED || !blocked) return null;

  return (
    <div
      className="snx-guard-backdrop"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="snx-guard-title"
    >
      <div className="snx-guard-card">
        <div className="snx-guard-icon">
          <ShieldAlert size={30} />
        </div>

        <span className="badge badge-hindi" style={{ marginBottom: 10 }}>
          {detectedReason === 'dns'
            ? tr(lang, 'Ad / DNS Blocker Detected', 'Ad / DNS Blocker Chalu Hai')
            : tr(lang, 'Ad Blocker Detected', 'Ad Blocker Chalu Hai')}
        </span>

        <h2 id="snx-guard-title" className="panel-title" style={{ justifyContent: 'center', fontSize: '1.45rem', marginBottom: 8 }}>
          {tr(lang, 'Please Disable Ad Blocker', 'Kripya Ad Blocker Band Karo')}
        </h2>

        <p className="panel-sub" style={{ marginBottom: 16 }}>
          {tr(
            lang,
            'Ads keep StreamNux 100% free with HD servers and fast updates. Please turn off your ad blocker, Brave Shields, or Private DNS ad filter to continue watching.',
            'Ads ki wajah se StreamNux bilkul free hai. Aage dekhne ke liye apna Ad Blocker, Brave Shields ya Private DNS (AdGuard/NextDNS) band karke Verify dabao.'
          )}
        </p>

        <div className="snx-guard-steps">
          <div style={{ fontWeight: 800, fontSize: '0.82rem', marginBottom: 6, color: 'var(--text)' }}>
            {tr(lang, 'How to turn it off:', 'Kaise band karein:')}
          </div>
          <ul>
            <li>
              {tr(
                lang,
                'Brave Browser: Tap the Lion icon → turn OFF Shields',
                'Brave Browser: Upar Lion icon dabao → Shields OFF karo'
              )}
            </li>
            <li>
              {tr(
                lang,
                'Chrome / Edge: Pause uBlock Origin or AdBlock for this site',
                'Chrome / Edge: uBlock Origin ya AdBlock ko is site pe pause karo'
              )}
            </li>
            <li>
              {tr(
                lang,
                'Phone DNS: Settings → Private DNS → set to Off or Automatic',
                'Phone DNS: Settings → Private DNS → Off ya Automatic pe rakho'
              )}
            </li>
          </ul>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
          <button
            type="button"
            className="btn btn-crimson"
            disabled={checking}
            onClick={() => void runDetection()}
          >
            <RefreshCw size={17} style={checking ? { animation: 'snx-spin 0.9s linear infinite' } : undefined} />
            {checking
              ? tr(lang, 'Checking...', 'Check ho raha hai...')
              : tr(lang, 'I Turned It Off — Verify', 'Band Kar Diya — Verify Karo')}
          </button>

          <a
            href={ADSTERRA_CONFIG.HIGH_CPM_SMARTLINK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            <ExternalLink size={16} />
            {tr(lang, 'Visit Sponsor Link', 'Sponsor Link Kholo')}
          </a>
        </div>
      </div>
    </div>
  );
};
