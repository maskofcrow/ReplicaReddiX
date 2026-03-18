'use client';

import { Suspense } from 'react';
import { HomeFeed } from '../../components/feed/HomeFeed';
import { TrendingTopics } from '../../components/topic/TrendingTopics';
import { TrendingHashtags } from '../../components/feed/TrendingHashtags';
import { SocialPulse } from '../../components/topic/SocialPulse';
import { AdSenseUnit } from '../../components/ads/AdSenseUnit';
import { useAuthStore } from '../../store/slices/auth.store';

export default function FeedPage() {
  const { user } = useAuthStore();
  const isPremium = user?.isPremium ?? false;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 max-w-5xl mx-auto px-4 py-6">
      <main>
        <Suspense fallback={<FeedSkeleton />}>
          <HomeFeed />
        </Suspense>
      </main>

      <aside className="hidden lg:flex flex-col gap-6">
        <Suspense fallback={null}><TrendingTopics /></Suspense>
        <Suspense fallback={null}><TrendingHashtags /></Suspense>
        <Suspense fallback={null}><SocialPulse topicName="technology" /></Suspense>
        {!isPremium && (
          <AdSenseUnit
            slot={process.env.NEXT_PUBLIC_ADSENSE_SIDEBAR_SLOT ?? ''}
            format="rectangle"
            className="rounded-xl overflow-hidden"
          />
        )}
      </aside>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="rounded-xl border p-4 animate-pulse">
          <div className="flex gap-3">
            <div className="w-10 h-10 rounded-full bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-muted rounded w-1/4" />
              <div className="h-3 bg-muted rounded w-full" />
              <div className="h-3 bg-muted rounded w-3/4" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
