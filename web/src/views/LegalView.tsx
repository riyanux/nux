import React from 'react';
import {
  Cookie,
  Download,
  ExternalLink,
  FileText,
  Film,
  HeartHandshake,
  HelpCircle,
  Info,
  Lock,
  Play,
  Share2,
  Shield,
  ShieldAlert,
  Sparkles,
  Tv
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LegalSectionId } from '../types/media';
import { AdBannerSlot, AdHighCpmSlot } from '../components/AdSlots';
import { tr } from '../utils/i18n';

const TABS: Array<{ id: LegalSectionId; en: string; hi: string; icon: React.ReactNode }> = [
  { id: 'how_it_works', en: 'How It Works', hi: 'App Kaise Kaam Karta Hai', icon: <HelpCircle size={15} /> },
  { id: 'about', en: 'About & Charity', hi: 'About & 40% Daan', icon: <Info size={15} /> },
  { id: 'tmdb', en: 'About TMDB', hi: 'TMDB Ke Baare Mein', icon: <Film size={15} /> },
  { id: 'privacy', en: 'Privacy Policy', hi: 'Zero Data Privacy', icon: <Shield size={15} /> },
  { id: 'dmca', en: 'DMCA / Copyright', hi: 'DMCA / Copyright', icon: <ShieldAlert size={15} /> },
  { id: 'disclaimer', en: 'Disclaimer', hi: 'Disclaimer', icon: <Info size={15} /> },
  { id: 'terms', en: 'Terms of Service', hi: 'Terms & Rules', icon: <FileText size={15} /> },
  { id: 'cookies', en: 'Cookie Policy', hi: 'Cookie Policy', icon: <Cookie size={15} /> }
];

export const LegalView: React.FC = () => {
  const { legalSection, setLegalSection, settings } = useApp();
  const lang = settings.appLanguage;

  return (
    <div style={{ maxWidth: 880, margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 14px', fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
        {tr(lang, 'How It Works, Policies & Legal', 'App Guide, Privacy & Policy')}
      </h1>

      <AdBannerSlot slotKey="legal-top" />

      {/* Prominent Zero-Data & 40% Charity Pledge Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: 12,
          marginBottom: 16
        }}
      >
        <div
          className="panel"
          style={{
            margin: 0,
            padding: 16,
            borderColor: 'var(--success)',
            background: 'var(--surface)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>
            <Lock size={18} color="var(--success)" />
            {tr(lang, 'Zero Personal Data Collected', 'Hum Kisi Ka Data Nahi Lete')}
          </div>
          <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
            {tr(
              lang,
              'We do not want, collect, store, or sell your personal data. No sign-up, no phone number, no email, no tracking database — your Watchlist, History & Settings stay only on your device.',
              'Hume kisi ka personal data nahi chahiye — na login, na phone number, na email, na tracking server. Aapki Watchlist, History aur Settings sirf aapke device mein hi safe rehte hain.'
            )}
          </p>
        </div>

        <div
          className="panel"
          style={{
            margin: 0,
            padding: 16,
            borderColor: 'var(--gold)',
            background: 'var(--surface)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>
            <HeartHandshake size={18} color="var(--gold)" />
            {tr(lang, '40% Charity Pledge (Daan)', '40% Kamai Daan (Charity)')}
          </div>
          <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
            {tr(
              lang,
              '40% of StreamNux’s net ad earnings are pledged to charity and helping people in need (Daan). Remaining funds keep the platform fast and free.',
              'StreamNux se hone wali net kamai ka 40% hissa zarooratmand logon ki madad aur daan (charity) mein diya jayega. Baaki hissa platform ko free aur chalta rakhne mein lagta hai.'
            )}
          </p>
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 16 }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`chip ${legalSection === t.id ? 'active' : ''}`}
            onClick={() => setLegalSection(t.id)}
          >
            {t.icon}
            {tr(lang, t.en, t.hi)}
          </button>
        ))}
      </div>

      <article className="panel" style={{ lineHeight: 1.68, fontSize: '0.94rem', color: 'var(--text-secondary)' }}>
        {legalSection === 'how_it_works' && (
          <>
            <h2 className="panel-title" style={{ color: 'var(--text)', fontSize: '1.3rem' }}>
              <HelpCircle size={19} color="var(--primary)" />
              {tr(lang, 'How StreamNux Works & What It Does', 'StreamNux Kya Karta Hai & Kaise Kaam Karta Hai')}
            </h2>
            <p>
              {tr(
                lang,
                'StreamNux is a fast, free entertainment discovery platform that helps you find, watch, and save Bollywood hits, Hollywood blockbusters, TV series, and Anime — with zero sign-in or subscription.',
                'StreamNux ek fast aur free entertainment app/web hai jahan bina login ya subscription ke Bollywood, Hollywood, TV Series aur Anime dekh sakte ho.'
              )}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12, marginTop: 14 }}>
              <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-variant)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>
                  <Play size={16} color="var(--primary)" />
                  {tr(lang, '1. Multi-Audio Streaming', '1. Hindi & Multi-Audio Play')}
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem' }}>
                  {tr(
                    lang,
                    'Open any movie, series, or anime to stream across live backup servers. Hindi Dubbed servers rank first, with instant Next Server switching.',
                    'Kisi bhi movie, TV show ya anime ko open karke Hindi, Multi-Audio ya English server pe dekho. Ek server slow ho to Next Server dabao.'
                  )}
                </p>
              </div>

              <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-variant)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>
                  <Sparkles size={16} color="var(--live-cyan)" />
                  {tr(lang, '2. Dedicated Anime Hub', '2. Anime Hub (Sub & Dub)')}
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem' }}>
                  {tr(
                    lang,
                    'Powered by AniList! Browse Trending, Airing This Season, and Top Anime with Japanese Sub, English Dub, and Hindi-bridged mirrors.',
                    'AniList se powered Anime Hub mein Trending, Airing aur Top Anime episodes Sub, Dub aur Hindi servers pe dekho.'
                  )}
                </p>
              </div>

              <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-variant)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>
                  <Tv size={16} color="var(--gold)" />
                  {tr(lang, '3. Quick TV Surfing', '3. Quick TV Channel Surfing')}
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem' }}>
                  {tr(
                    lang,
                    'Channel-style fast browsing! Switch between TV shows, Anime, Bollywood, and Hollywood with Next/Prev channel controls and shuffle.',
                    'TV channel ki tarah Next/Prev aur Shuffle se TV Shows, Anime aur Movies fatafat badal kar dekho.'
                  )}
                </p>
              </div>

              <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-variant)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>
                  <Download size={16} color="var(--primary)" />
                  {tr(lang, '4. Language Downloads', '4. Apni Bhasha Mein Download')}
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem' }}>
                  {tr(
                    lang,
                    'Choose Episode (for TV/Anime), Language, and Quality (1080p/720p/480p) to save a launcher file to your Downloads folder and access mirrors in Library → Downloads.',
                    'TV/Anime ke liye Episode, Language (Hindi/Sub/Dub/Multi) aur Quality choose karke download karo — sab Library → Downloads mein save rehta hai.'
                  )}
                </p>
              </div>

              <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-variant)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>
                  <Share2 size={16} color="var(--share-crimson)" />
                  {tr(lang, '5. Share Rewards', '5. Share Karke Stream Ad-Free')}
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem' }}>
                  {tr(
                    lang,
                    'Share 1× = 30 min, 3× = 2 hours, or 5× = 12 hours Stream Ad-Free (removes ONLY video player stream ads; website banners keep the service free).',
                    '1 share = 30 min, 3 share = 2 ghante, 5 share = 12 ghante SIRF stream ke ads band. Baaki website ads service ko free rakhte hain.'
                  )}
                </p>
              </div>

              <div style={{ padding: 14, borderRadius: 16, background: 'var(--surface-variant)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>
                  <Shield size={16} color="var(--success)" />
                  {tr(lang, '6. Coming Soon Auto-Unlock', '6. Release Date Auto-Unlock')}
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem' }}>
                  {tr(
                    lang,
                    'Unreleased movies show their exact release date and countdown. Once the release date arrives, Watch & Download unlock automatically.',
                    'Jo movie abhi nahi aayi uski release date aur countdown dikhega — date aate hi Play aur Download khud unlock ho jayenge.'
                  )}
                </p>
              </div>
            </div>

            <h3 style={{ color: 'var(--text)', fontSize: '1rem', marginTop: 18 }}>
              {tr(lang, 'Why Are There Ads?', 'Ads Kyun Dikhte Hain?')}
            </h3>
            <p>
              {tr(
                lang,
                'StreamNux is 100% free with no monthly fees. Banners, partner offers, and occasional breaks support server discovery and platform hosting. Your Watchlist, History, and Downloads stay private in your own browser storage.',
                'StreamNux bilkul free hai aur koi subscription nahi leta. Ads se servers aur hosting chalti hai. Aapka data (Watchlist, History, Downloads) sirf aapke device browser mein safe rehta hai.'
              )}
            </p>
          </>
        )}

        {legalSection === 'about' && (
          <>
            <h2 className="panel-title" style={{ color: 'var(--text)', fontSize: '1.3rem' }}>
              <Info size={19} color="var(--primary)" />
              About StreamNux &amp; Our 40% Charity Pledge
            </h2>
            <p>
              StreamNux is a modern, free entertainment discovery platform built for finding Bollywood hits, Hollywood blockbusters, trending TV series, Quick TV channels, and Anime with multi-audio language support (Hindi Dubbed, Dual Audio, Multi-Audio, Original, and Japanese Sub/Dub).
            </p>
            <div
              style={{
                padding: 14,
                borderRadius: 16,
                background: 'var(--gold-container)',
                border: '1px solid var(--gold)',
                margin: '12px 0'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>
                <HeartHandshake size={18} color="var(--gold)" />
                {tr(lang, '40% Net Earnings Pledged to Charity (Daan)', 'Net Kamai Ka 40% Daan (Charity)')}
              </div>
              <p style={{ margin: 0, fontSize: '0.88rem' }}>
                {tr(
                  lang,
                  'This platform is built with a social purpose: 40% of net revenue earned from advertising will be donated to charity (food, education, and helping those in need). You can use StreamNux without paying any subscription or sharing any personal data.',
                  'Ye platform ek nek maqsad se banaya gaya hai — ads se hone wali net kamai ka 40% hissa daan (charity — bhojan, shiksha aur zarooratmand logon ki madad) mein diya jayega. Na koi fees, na koi personal data.'
                )}
              </p>
            </div>
            <p>
              All movie/TV metadata (posters, cast, trailers, release dates) is powered by TMDB and Anime data is powered by AniList. No login, phone number, or email address is collected anywhere inside StreamNux.
            </p>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              style={{ marginTop: 6 }}
              onClick={() => setLegalSection('tmdb')}
            >
              <Film size={15} />
              {tr(lang, 'Read Dedicated TMDB Info Page', 'Alag TMDB Page Padhein')}
            </button>
          </>
        )}

        {legalSection === 'tmdb' && (
          <>
            <h2 className="panel-title" style={{ color: 'var(--text)', fontSize: '1.3rem' }}>
              <Film size={19} color="var(--live-cyan)" />
              {tr(lang, 'About TMDB (The Movie Database)', 'TMDB Ke Baare Mein (Alag Page)')}
            </h2>

            <div
              style={{
                padding: 16,
                borderRadius: 16,
                background: 'var(--surface-variant)',
                border: '1px solid var(--outline-soft)',
                marginBottom: 14,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 900,
                    fontSize: '1.4rem',
                    letterSpacing: '0.06em',
                    color: '#01B4E4'
                  }}
                >
                  TMDB
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  The Movie Database • Official Metadata Partner Notice
                </div>
              </div>
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-secondary"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={14} />
                Visit themoviedb.org
              </a>
            </div>

            <p
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'var(--primary-container)',
                color: 'var(--text)',
                fontWeight: 700,
                fontSize: '0.9rem'
              }}
            >
              This product uses the TMDB API but is not endorsed, certified, or otherwise approved by TMDB.
            </p>

            <h3 style={{ color: 'var(--text)', fontSize: '1rem', marginTop: 14 }}>
              {tr(lang, 'What is TMDB?', 'TMDB Kya Hai?')}
            </h3>
            <p>
              {tr(
                lang,
                'TMDB (The Movie Database) is a community-built movie and TV database established in 2008. It provides structured, up-to-date film and television information used by apps and websites worldwide.',
                'TMDB (The Movie Database) duniya bhar ki ek trusted movie aur TV show database website hai jo community ke zariye chalayi jaati hai.'
              )}
            </p>

            <h3 style={{ color: 'var(--text)', fontSize: '1rem', marginTop: 14 }}>
              {tr(lang, 'What StreamNux Uses from TMDB', 'StreamNux TMDB Se Kya Leta Hai?')}
            </h3>
            <ul style={{ paddingLeft: 20 }}>
              <li>Movie &amp; TV show titles, summaries (overviews), release dates, and runtime.</li>
              <li>Posters, backdrop artwork, genres, ratings, and cast/crew profiles.</li>
              <li>Upcoming &quot;Coming Soon&quot; release schedules and official trailer links (YouTube).</li>
              <li>Adult-filter safety: <code>include_adult=false</code> is strictly enforced on all queries.</li>
            </ul>

            <h3 style={{ color: 'var(--text)', fontSize: '1rem', marginTop: 14 }}>
              {tr(lang, 'Important Clarification: TMDB Does NOT Host Videos', 'Zaroori Baat: TMDB Video Host Nahi Karta')}
            </h3>
            <p>
              {tr(
                lang,
                'TMDB only supplies catalog information and artwork — it does NOT store, upload, stream, or distribute full movies or TV episodes. All playable video mirrors inside StreamNux come from independent third-party embed services and are unrelated to TMDB.',
                'TMDB sirf movie/show ki jaankari, poster, cast aur release date deta hai. TMDB koi full movie ya video stream host nahi karta.'
              )}
            </p>

            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              {tr(
                lang,
                'Anime discovery sections are additionally powered by the public AniList GraphQL API (anilist.co).',
                'Anime section ke posters aur details public AniList API (anilist.co) se aate hain.'
              )}
            </p>
          </>
        )}

        {legalSection === 'privacy' && (
          <>
            <h2 className="panel-title" style={{ color: 'var(--text)', fontSize: '1.3rem' }}>
              <Shield size={19} color="var(--primary)" />
              Privacy Policy — Zero Personal Data
            </h2>
            <p>
              <strong>Effective Date:</strong> December 2026 — StreamNux is built with a strict <strong>Zero Personal Data</strong> policy.
            </p>
            <h3 style={{ color: 'var(--text)', fontSize: '1rem', marginTop: 14 }}>1. We Do NOT Want or Collect Your Personal Data</h3>
            <p>
              {tr(
                lang,
                'StreamNux does NOT ask for account registration, passwords, names, phone numbers, email addresses, contacts, location, or payment details. We operate no user-tracking database and never sell or share personal information.',
                'Hume kisi bhi user ka personal data nahi chahiye. StreamNux mein koi login, password, naam, phone number, email, contact ya payment info nahi li jaati, aur na hi hamare paas koi user-data server hai.'
              )}
            </p>
            <h3 style={{ color: 'var(--text)', fontSize: '1rem', marginTop: 14 }}>2. Everything Stays Locally on Your Device</h3>
            <p>
              Your Watchlist, Watch History, Downloads List, Language preference, Theme, Server selection, and Share Reward countdown timer are saved strictly inside your browser&apos;s local storage (<code>localStorage</code>) and can be cleared anytime.
            </p>
            <h3 style={{ color: 'var(--text)', fontSize: '1rem', marginTop: 14 }}>3. Third-Party Advertising &amp; External Services</h3>
            <p>
              To keep StreamNux 100% free (and support our 40% charity pledge), advertisements are served by third-party ad networks including Adsterra (banner, native banner, social bar, popunder, and partner offers). Catalog metadata is fetched from TMDB &amp; AniList, and streams open from independent third-party video embeds. Each external service processes standard network requests (such as IP address or cookies) under its own privacy policy.
            </p>
            <h3 style={{ color: 'var(--text)', fontSize: '1rem', marginTop: 14 }}>4. No Contact Emails Stored in App/Web</h3>
            <p>
              No personal developer email addresses or user email logs are collected, stored, or displayed anywhere inside StreamNux.
            </p>
          </>
        )}

        {legalSection === 'terms' && (
          <>
            <h2 className="panel-title" style={{ color: 'var(--text)', fontSize: '1.3rem' }}>
              <FileText size={19} color="var(--primary)" />
              Terms of Service
            </h2>
            <p>By accessing or using StreamNux, you agree to the following terms:</p>
            <ul style={{ paddingLeft: 20 }}>
              <li><strong>Personal Use Only:</strong> StreamNux is a catalog and media discovery portal provided solely for personal, non-commercial browsing.</li>
              <li><strong>No Data Required:</strong> You never need to share personal data, email, or phone numbers to browse or use core features.</li>
              <li><strong>Age Restriction (18+ R-Rated Section):</strong> Users accessing the optional 18+ R-Rated Mature Cinema filter confirm they are at least 18 years old or of legal age in their jurisdiction. Explicit pornographic content is not hosted or offered.</li>
              <li><strong>Ad-Supported Free Access:</strong> Advertising keeps the service free and funds our 40% net earnings charity pledge (Daan).</li>
              <li><strong>Third-Party Links:</strong> External embeds and sponsor links open third-party websites over which StreamNux has no operational control.</li>
              <li><strong>Local Law Compliance:</strong> Users are responsible for complying with copyright and streaming laws applicable in their country.</li>
            </ul>
          </>
        )}

        {legalSection === 'dmca' && (
          <>
            <h2 className="panel-title" style={{ color: 'var(--text)', fontSize: '1.3rem' }}>
              <ShieldAlert size={19} color="var(--error)" />
              DMCA &amp; Copyright Policy
            </h2>
            <p>
              <strong>No Video Files Hosted:</strong> StreamNux operates strictly as a lightweight index and discovery interface. <strong>StreamNux does NOT host, upload, store, transcode, or transmit any video or media files on its own servers.</strong>
            </p>
            <p>
              All posters, synopses, cast lists, and release dates come from public metadata APIs (TMDB &amp; AniList). Playable streams and mirrors are served directly from independent third-party embed providers chosen at runtime inside the player.
            </p>
            <h3 style={{ color: 'var(--text)', fontSize: '1rem', marginTop: 14 }}>How Copyright Holders Can Request Removal</h3>
            <ul style={{ paddingLeft: 20 }}>
              <li>Identify the specific third-party host domain shown in the player selector badge (e.g., the server name or &quot;Open Server&quot; link).</li>
              <li>Submit a formal DMCA takedown notice directly to that third-party video host, because only the hosting provider controls and stores the actual media file.</li>
              <li>Once removed at the source host, the stream automatically stops playing inside StreamNux with no stored copy left behind.</li>
            </ul>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Note: StreamNux does not store user accounts or personal email addresses. All trademarks, titles, and posters remain the exclusive property of their respective copyright owners.
            </p>
          </>
        )}

        {legalSection === 'disclaimer' && (
          <>
            <h2 className="panel-title" style={{ color: 'var(--text)', fontSize: '1.3rem' }}>
              <Info size={19} color="var(--gold)" />
              Disclaimer
            </h2>
            <ul style={{ paddingLeft: 20 }}>
              <li><strong>Third-Party Content Disclaimer:</strong> StreamNux does not create, upload, own, or verify the legality, accuracy, or uptime of video streams hosted by external third-party embed providers.</li>
              <li><strong>TMDB &amp; AniList Notice:</strong> This product uses the TMDB API and AniList API but is not endorsed or certified by TMDB or AniList. All movie posters, trailers, descriptions, and release dates belong to their respective copyright owners.</li>
              <li><strong>Zero Data Collection:</strong> We do not collect or store any personal user data. Everything saved (Watchlist, History, Settings) remains strictly in your device browser.</li>
              <li><strong>40% Charity Pledge:</strong> Net earnings pledged for charity (40%) are managed responsibly toward social welfare (Daan) after hosting and operational expenses.</li>
              <li><strong>External Downloads:</strong> Web browsers cannot rip video bytes from cross-origin third-party iframes; StreamNux never generates fake downloadable files.</li>
              <li><strong>No Warranty:</strong> StreamNux is provided &quot;as is&quot; without warranties of any kind regarding availability, stream speed, or third-party links.</li>
            </ul>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              style={{ marginTop: 8 }}
              onClick={() => setLegalSection('tmdb')}
            >
              <Film size={15} />
              {tr(lang, 'Open TMDB Info Page', 'TMDB Info Page Kholen')}
            </button>
          </>
        )}

        {legalSection === 'cookies' && (
          <>
            <h2 className="panel-title" style={{ color: 'var(--text)', fontSize: '1.3rem' }}>
              <Cookie size={19} color="var(--gold)" />
              Cookie &amp; Storage Policy
            </h2>
            <p>
              StreamNux uses browser <code>localStorage</code> to remember your Watchlist, Watch History, Downloads List, UI Theme (Light/Dark), Language (English/Hinglish), Popup Shield preference, and Share Reward unlock timers.
            </p>
            <p>
              Third-party advertising partners (Adsterra) and embedded video players may place cookies in your browser to deliver and cap advertisements. You can clear or manage cookies anytime through your browser settings.
            </p>
          </>
        )}
      </article>

      <AdHighCpmSlot slotKey={`legal-bottom-${legalSection}`} />
    </div>
  );
};
