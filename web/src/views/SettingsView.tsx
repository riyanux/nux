import React, { useState } from 'react';
import {
  Globe,
  RefreshCw,
  Server,
  ShieldAlert,
  Sparkles,
  SunMoon
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AudioPriorityMode } from '../types/media';
import { AdBannerSlot, AdHighCpmSlot } from '../components/AdSlots';
import { formatLanguageShort, tr } from '../utils/i18n';

const Toggle: React.FC<{ on: boolean; onToggle: () => void; label: string }> = ({ on, onToggle, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    className={`switch ${on ? 'on' : ''}`}
    onClick={onToggle}
  >
    <span className="switch-thumb" />
  </button>
);

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    allServers,
    syncServers,
    syncingServers,
    openLegal,
    showToast
  } = useApp();

  const [registryInput, setRegistryInput] = useState(settings.remoteServersUrl);

  const lang = settings.appLanguage;

  const toggleServerEnabled = (serverId: string) => {
    const set = new Set(settings.disabledServerIds);
    if (set.has(serverId)) set.delete(serverId);
    else set.add(serverId);
    updateSettings({ disabledServerIds: Array.from(set) });
  };

  const audioOptions: Array<{ id: AudioPriorityMode; en: string; hi: string }> = [
    { id: 'hi_first', en: 'Hindi First', hi: 'Hindi Pehle' },
    { id: 'multi_en', en: 'Multi / English', hi: 'Multi / English' },
    { id: 'auto', en: 'Auto Match', hi: 'Auto Match' }
  ];

  return (
    <div>
      <h1 style={{ margin: '0 0 16px', fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
        {tr(lang, 'Settings', 'Settings')}
      </h1>

      <AdBannerSlot slotKey="settings-top" />

      <div className="settings-grid">
        {/* Appearance & Language */}
        <section className="panel">
          <h2 className="panel-title">
            <SunMoon size={18} color="var(--primary)" />
            {tr(lang, 'Appearance & Language', 'Theme & Bhasha')}
          </h2>

          <div className="setting-row">
            <div>
              <div style={{ fontWeight: 700 }}>{tr(lang, 'Dark Mode', 'Dark Mode')}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {settings.theme === 'light' ? 'Logo Cream Light' : 'Slate Night Dark'}
              </div>
            </div>
            <Toggle
              on={settings.theme === 'dark'}
              onToggle={() => updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' })}
              label="Toggle dark mode"
            />
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontWeight: 700 }}>{tr(lang, 'App UI Language', 'App Bhasha')}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                English / Hinglish
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`chip ${settings.appLanguage === 'en' ? 'active' : ''}`}
                style={{ minHeight: 36 }}
                onClick={() => updateSettings({ appLanguage: 'en' })}
              >
                EN
              </button>
              <button
                type="button"
                className={`chip ${settings.appLanguage === 'hi_latn' ? 'active' : ''}`}
                style={{ minHeight: 36 }}
                onClick={() => updateSettings({ appLanguage: 'hi_latn' })}
              >
                Hinglish
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontWeight: 700 }}>{tr(lang, 'Strict Popup Shield', 'Strict Popup Shield')}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {tr(lang, 'Sandbox player iframes against popups', 'Player popups block karein')}
              </div>
            </div>
            <Toggle
              on={settings.strictPopupShield}
              onToggle={() => updateSettings({ strictPopupShield: !settings.strictPopupShield })}
              label="Toggle strict popup shield"
            />
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldAlert size={15} color="var(--error)" />
                18+ R-Rated Cinema
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {tr(lang, 'Show US R-rated mature row on Home', 'Home par 18+ R-rated movies dikhao')}
              </div>
            </div>
            <Toggle
              on={settings.matureRatingEnabled}
              onToggle={() => updateSettings({ matureRatingEnabled: !settings.matureRatingEnabled })}
              label="Toggle 18+ R-rated cinema"
            />
          </div>
        </section>

        {/* Audio & Server Priority */}
        <section className="panel">
          <h2 className="panel-title">
            <Sparkles size={18} color="var(--server-accent)" />
            {tr(lang, 'Audio & Server Priority', 'Audio & Server Priority')}
          </h2>
          <p className="panel-sub">
            {tr(
              lang,
              'Hindi servers (VidZee Hindi, Widrift Hindi) are ranked first by default, followed by live-verified Multi-Audio servers (AutoEmbed, VidLink, VidFast, VidNest, VidRock, VidSrc).',
              'Hindi servers (VidZee Hindi, Widrift Hindi) default sabse upar rakhe gaye hain, Multi-Audio aur English turant fallback ke liye.'
            )}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {audioOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`chip ${settings.audioPriority === opt.id ? 'server-active' : ''}`}
                onClick={() => updateSettings({ audioPriority: opt.id })}
              >
                {tr(lang, opt.en, opt.hi)}
              </button>
            ))}
          </div>

          <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 6 }}>
            {tr(lang, 'Default Player Server', 'Default Player Server')}
          </div>
          <select
            className="form-select"
            value={settings.defaultServerId}
            onChange={(e) => updateSettings({ defaultServerId: e.target.value })}
            aria-label="Default server"
          >
            <option value="">{tr(lang, 'Auto (Use Audio Priority)', 'Auto (Priority ke hisaab se)')}</option>
            {allServers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.languageLabel})
              </option>
            ))}
          </select>
        </section>

        {/* Remote Servers JSON Sync */}
        <section className="panel">
          <h2 className="panel-title">
            <Globe size={18} color="var(--live-cyan)" />
            {tr(lang, 'Remote Server Sync', 'Remote Server Update')}
          </h2>
          <p className="panel-sub">
            {tr(
              lang,
              'Auto-syncs latest streaming mirrors from your remote servers.json registry.',
              'Remote servers.json se naye streaming servers auto sync hote hain.'
            )}
          </p>

          <input
            type="url"
            className="form-input"
            value={registryInput}
            onChange={(e) => setRegistryInput(e.target.value)}
            style={{ marginBottom: 10 }}
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={syncingServers}
            onClick={() => syncServers(registryInput, false)}
          >
            <RefreshCw size={15} />
            {syncingServers ? 'Syncing...' : tr(lang, 'Sync Servers Now', 'Abhi Sync Karo')}
          </button>
        </section>
      </div>

      {/* Server Registry List */}
      <section className="panel" style={{ marginTop: 18 }}>
        <h2 className="panel-title">
          <Server size={18} color="var(--server-accent)" />
          {tr(lang, `Streaming Servers (${allServers.length})`, `Streaming Servers (${allServers.length})`)}
        </h2>
        <p className="panel-sub">
          {tr(
            lang,
            'Toggle individual servers on/off. Hindi servers are highlighted in red.',
            'Kisi bhi server ko on/off kar sakte ho. Hindi servers red badge mein dikhte hain.'
          )}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
          {allServers.map((srv) => {
            const enabled = !settings.disabledServerIds.includes(srv.id);
            const isHi = (srv.languageCode || '').toLowerCase() === 'hi';
            return (
              <div
                key={srv.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 14,
                  border: '1px solid var(--outline-soft)',
                  background: 'var(--bg)'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {srv.name}
                    </span>
                    <span className={`badge ${isHi ? 'badge-hindi' : 'badge-server'}`} style={{ padding: '2px 6px', fontSize: '0.62rem' }}>
                      {formatLanguageShort(srv.languageCode)}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    {srv.badge} · {srv.qualityLabel}
                  </div>
                </div>
                <Toggle
                  on={enabled}
                  onToggle={() => toggleServerEnabled(srv.id)}
                  label={`Toggle ${srv.name}`}
                />
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel" style={{ marginTop: 18 }}>
        <h2 className="panel-title">
          {tr(lang, 'Legal, Privacy & Policies', 'Privacy, Policy & Legal Pages')}
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(
            [
              ['how_it_works', 'How It Works'],
              ['about', 'About Us'],
              ['tmdb', 'About TMDB'],
              ['privacy', 'Privacy Policy'],
              ['terms', 'Terms of Service'],
              ['dmca', 'DMCA'],
              ['disclaimer', 'Disclaimer'],
              ['cookies', 'Cookie Policy']
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" className="chip" onClick={() => openLegal(id)}>
              {label}
            </button>
          ))}
        </div>
      </section>

      <AdHighCpmSlot slotKey="settings-bottom" />
    </div>
  );
};
