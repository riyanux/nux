import React from 'react';
import { MediaSummary } from '../types/media';
import { PosterCard } from './PosterCard';
import { AdBannerSlot, AdHighCpmSlot } from './AdSlots';

interface PosterGridWithAdsProps<T extends MediaSummary> {
  items: T[];
  groupPrefix: string;
  onItemClick: (item: T) => void;
  subtitleGetter?: (item: T) => string | undefined;
}

/**
 * Renders posters in groups of 4:
 * - After every 4 posters -> Banner Ad (auto-refreshes every 2 minutes)
 * - After every 8 posters -> High-CPM Combo (Direct Smartlink directyp.org + Native Banner)
 */
export function PosterGridWithAds<T extends MediaSummary>({
  items,
  groupPrefix,
  onItemClick,
  subtitleGetter
}: PosterGridWithAdsProps<T>) {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += 4) {
    chunks.push(items.slice(i, i + 4));
  }

  return (
    <div>
      {chunks.map((chunk, chunkIdx) => {
        const postersSoFar = (chunkIdx + 1) * 4;
        const isEveryEight = postersSoFar % 8 === 0;
        const isLast = chunkIdx === chunks.length - 1;

        return (
          <React.Fragment key={`${groupPrefix}-chunk-${chunkIdx}`}>
            <div className="poster-grid" style={{ marginBottom: 14 }}>
              {chunk.map((item) => (
                <PosterCard
                  key={`${item.kind}:${item.id}`}
                  media={item}
                  subtitleOverride={subtitleGetter ? subtitleGetter(item) : undefined}
                  onClick={() => onItemClick(item)}
                />
              ))}
            </div>

            {(!isLast || chunk.length === 4) &&
              (isEveryEight ? (
                <AdHighCpmSlot slotKey={`${groupPrefix}-8-${chunkIdx}`} />
              ) : (
                <AdBannerSlot slotKey={`${groupPrefix}-4-${chunkIdx}`} />
              ))}
          </React.Fragment>
        );
      })}
    </div>
  );
}
