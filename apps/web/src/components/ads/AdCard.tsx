'use client';

import { useEffect } from 'react';
import { ExternalLink } from 'lucide-react';
import { adsApi, type AdData } from '../../lib/api/endpoints';

interface AdCardProps {
  ad: AdData;
}

export function AdCard({ ad }: AdCardProps) {
  // Track impression when card mounts
  useEffect(() => {
    adsApi.impression(ad.id).catch(() => {});
  }, [ad.id]);

  const handleClick = async () => {
    try {
      const { targetUrl } = await adsApi.click(ad.id);
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } catch {
      window.open(ad.targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      {/* Sponsored label */}
      <div className="flex items-center justify-between px-4 pt-3 pb-1">
        <span className="text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-widest">
          Sponsorlu
        </span>
        <span className="text-[10px] text-muted-foreground/50">{ad.advertiser}</span>
      </div>

      {/* Image */}
      {ad.imageUrl && (
        <div className="mx-4 mb-3 rounded-lg overflow-hidden">
          <img
            src={ad.imageUrl}
            alt={ad.title}
            className="w-full h-40 object-cover"
          />
        </div>
      )}

      <div className="px-4 pb-4">
        <h3 className="font-semibold text-sm mb-1 leading-snug">{ad.title}</h3>
        {ad.body && (
          <p className="text-xs text-muted-foreground leading-relaxed mb-3 line-clamp-2">
            {ad.body}
          </p>
        )}
        <button
          onClick={handleClick}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity"
        >
          {ad.callToAction}
          <ExternalLink className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
