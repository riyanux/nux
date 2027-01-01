import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const TrailerModal: React.FC = () => {
  const { trailerState, closeTrailer } = useApp();

  useEffect(() => {
    if (!trailerState) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTrailer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [trailerState, closeTrailer]);

  if (!trailerState) return null;

  return (
    <div
      className="modal-backdrop snx-top-modal"
      role="dialog"
      aria-modal="true"
      aria-label={`${trailerState.title} trailer`}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeTrailer();
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 880, background: '#0A1016', color: '#FFF' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>
            {trailerState.title} — Trailer
          </span>
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'rgba(255,255,255,0.1)', color: '#FFF', borderColor: 'transparent' }}
            onClick={closeTrailer}
            aria-label="Close trailer"
          >
            <X size={20} />
          </button>
        </div>
        <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', background: '#000' }}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${trailerState.youtubeKey}?autoplay=1&rel=0`}
            title={`${trailerState.title} trailer`}
            style={{ width: '100%', height: '100%', border: 'none' }}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
};
