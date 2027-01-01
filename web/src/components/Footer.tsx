import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LegalSectionId } from '../types/media';
import { AdBannerSlot } from './AdSlots';
import { tr } from '../utils/i18n';

const FOOTER_LINKS: Array<{ id: LegalSectionId; en: string; hi: string }> = [
  { id: 'how_it_works', en: 'How It Works', hi: 'How It Works' },
  { id: 'about', en: 'About Us', hi: 'About Us' },
  { id: 'tmdb', en: 'About TMDB', hi: 'TMDB Info' },
  { id: 'privacy', en: 'Privacy Policy', hi: 'Privacy Policy' },
  { id: 'terms', en: 'Terms of Service', hi: 'Terms' },
  { id: 'dmca', en: 'DMCA', hi: 'DMCA' },
  { id: 'disclaimer', en: 'Disclaimer', hi: 'Disclaimer' },
  { id: 'cookies', en: 'Cookie Policy', hi: 'Cookies' }
];

export const Footer: React.FC = () => {
  const { openLegal, settings } = useApp();
  const lang = settings.appLanguage;

  return (
    <footer className="site-footer" aria-label="Site footer and legal links">
      <AdBannerSlot slotKey="footer-banner" />

      <div className="site-footer-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src="/logo.png"
            alt="StreamNux"
            style={{ width: 28, height: 28, borderRadius: 8, objectFit: 'cover', background: '#F8F4E8' }}
          />
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '0.95rem' }}>
              StreamNux
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {tr(lang, 'Free Entertainment Discovery • Powered by TMDB & AniList', 'Free Movies, TV & Anime Discovery')}
            </div>
          </div>
        </div>

        <nav className="site-footer-links" aria-label="Legal navigation">
          {FOOTER_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              className="link-btn"
              style={{ fontSize: '0.8rem' }}
              onClick={() => openLegal(link.id)}
            >
              {tr(lang, link.en, link.hi)}
            </button>
          ))}
        </nav>

        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <ShieldCheck size={14} color="var(--primary)" />
          © {new Date().getFullYear()} StreamNux • Zero Personal Data • 40% Net Earnings for Charity (Daan) • External embeds belong to third-party hosts.
        </div>
      </div>
    </footer>
  );
};
