'use client';

import { useCallback, useRef } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useHomeFeed, useTrendingFeed } from '../../hooks/use-feed';
import { PostCard } from '../post/PostCard';
import { CreatePostButton } from '../post/CreatePostButton';
import { AdSenseUnit } from '../ads/AdSenseUnit';
import { useAuthStore } from '../../store/slices/auth.store';

const AD_EVERY = 8; // show an ad every N posts

export function HomeFeed() {
  const { user } = useAuthStore();
  const isPremium = (user as any)?.isPremium ?? false;
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError } = useHomeFeed();
  const observerRef = useRef<IntersectionObserver | null>(null);

  const sentinelRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (isFetchingNextPage) return;
      if (observerRef.current) observerRef.current.disconnect();
      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasNextPage) fetchNextPage();
      });
      if (node) observerRef.current.observe(node);
    },
    [isFetchingNextPage, hasNextPage, fetchNextPage],
  );

  const posts = data?.pages.flat() ?? [];


  return (
    <div className="flex flex-col gap-4">
      <CreatePostButton />

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map((i) => (
            <div key={i} className="rounded-xl border p-4 animate-pulse h-28 bg-muted/40" />
          ))}
        </div>
      ) : isError ? (
        <ErrorFeed />
      ) : posts.length === 0 ? (
        <EmptyFeed />
      ) : (
        posts.map((post, i) => (
          <>
            <PostCard key={post.id} post={post} />
            {!isPremium && (i + 1) % AD_EVERY === 0 && (
              <AdSenseUnit
                key={`adsense-${i}`}
                slot={process.env.NEXT_PUBLIC_ADSENSE_FEED_SLOT ?? ''}
                format="auto"
                className="rounded-xl overflow-hidden border"
              />
            )}
          </>
        ))
      )}

      <div ref={sentinelRef} className="h-4" />
      {isFetchingNextPage && (
        <p className="text-muted-foreground text-sm text-center py-2">Yükleniyor...</p>
      )}
    </div>
  );
}

function EmptyFeed() {
  const { data } = useTrendingFeed();
  const trending = data?.pages.flat() ?? [];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
        <p className="text-base font-medium mb-1">Feed'in boş</p>
        <p className="text-sm mb-4">Konu veya kullanıcı takip ederek içerik gör.</p>
        <Link
          href="/topics"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          Konuları Keşfet
        </Link>
      </div>

      {trending.length > 0 && (
        <>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1">
            Trend Postlar
          </p>
          {trending.map((post) => <PostCard key={post.id} post={post} />)}
        </>
      )}
    </div>
  );
}

function ErrorFeed() {
  return (
    <div className="rounded-xl border bg-destructive/5 border-destructive/20 p-6 text-center">
      <p className="text-sm font-medium text-destructive">Feed yüklenemedi.</p>
      <p className="text-xs text-muted-foreground mt-1">API sunucusunun çalıştığını kontrol et.</p>
    </div>
  );
}
