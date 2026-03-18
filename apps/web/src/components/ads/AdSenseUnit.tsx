'use client';

import { useEffect, useRef } from 'react';

interface AdSenseUnitProps {
  slot: string;                          // data-ad-slot from AdSense dashboard
  format?: 'auto' | 'fluid' | 'rectangle' | 'vertical';
  className?: string;
}

declare global {
  interface Window { adsbygoogle: unknown[] }
}

export function AdSenseUnit({ slot, format = 'auto', className }: AdSenseUnitProps) {
  const adRef = useRef<HTMLModElement>(null);
  const publisherId = process.env.NEXT_PUBLIC_ADSENSE_ID;

  useEffect(() => {
    if (!publisherId || !adRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {}
  }, [publisherId]);

  if (!publisherId) return null;

  return (
    <div className={className}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={publisherId}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
}
