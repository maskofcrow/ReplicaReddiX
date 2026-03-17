'use client';

import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useInfiniteQuery } from '@tanstack/react-query';
import { topicsApi, feedApi } from '../../../lib/api/endpoints';
import { PostCard } from '../../../components/post/PostCard';
import { SocialPulse } from '../../../components/topic/SocialPulse';
import { CreatePostButton } from '../../../components/post/CreatePostButton';
import { Users, FileText, ArrowLeft, Check, Plus } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';

const PAGE_SIZE = 20;

export default function TopicPage() {
  const { slug } = useParams<{ slug: string }>();
  const queryClient = useQueryClient();
  const [following, setFollowing] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const { data: topic, isLoading: topicLoading } = useQuery({
    queryKey: ['topic', slug],
    queryFn: () => topicsApi.getBySlug(slug),
    enabled: !!slug,
  });

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: postsLoading,
  } = useInfiniteQuery({
    queryKey: ['feed', 'topic', slug],
    queryFn: ({ pageParam = 0 }) =>
      feedApi.byTopic(slug, { limit: PAGE_SIZE, offset: pageParam as number }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === PAGE_SIZE ? allPages.flat().length : undefined,
    enabled: !!slug,
  });

  const followMutation = useMutation({
    mutationFn: () => topicsApi.follow(topic!.id),
    onSuccess: () => {
      setFollowing(true);
      queryClient.invalidateQueries({ queryKey: ['topic', slug] });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: () => topicsApi.unfollow(topic!.id),
    onSuccess: () => {
      setFollowing(false);
      queryClient.invalidateQueries({ queryKey: ['topic', slug] });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
    },
  });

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

  if (topicLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 animate-pulse space-y-4">
        <div className="h-6 bg-muted rounded w-1/3" />
        <div className="h-4 bg-muted rounded w-2/3" />
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-muted-foreground">
        <p>Topic not found.</p>
        <Link href="/topics" className="text-primary hover:underline text-sm mt-2 inline-block">← Back to topics</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <Link href="/topics" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
        <ArrowLeft className="w-3.5 h-3.5" /> All topics
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">
        {/* Main column */}
        <main>
          {/* Topic header */}
          <div className="rounded-xl border bg-card p-5 mb-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold mb-1">{topic.name}</h1>
                {topic.description && (
                  <p className="text-sm text-muted-foreground">{topic.description}</p>
                )}
              </div>
              <button
                onClick={() => following ? unfollowMutation.mutate() : followMutation.mutate()}
                disabled={followMutation.isPending || unfollowMutation.isPending}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${
                  following
                    ? 'bg-muted text-muted-foreground hover:bg-red-50 hover:text-red-600'
                    : 'bg-primary text-white hover:bg-primary/90'
                }`}
              >
                {following ? <><Check className="w-3.5 h-3.5" />Following</> : <><Plus className="w-3.5 h-3.5" />Follow</>}
              </button>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground mt-3 pt-3 border-t">
              <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{topic.followersCount} followers</span>
              <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" />{topic.postsCount} posts</span>
            </div>
          </div>

          {/* Post creation */}
          <div className="mb-4">
            <CreatePostButton defaultTopicId={topic.id} defaultTopicName={topic.name} />
          </div>

          {/* Posts */}
          {postsLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-xl border p-4 animate-pulse space-y-2">
                  <div className="h-3 bg-muted rounded w-1/4" />
                  <div className="h-3 bg-muted rounded w-full" />
                  <div className="h-3 bg-muted rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-sm">No posts in this topic yet. Be the first!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => <PostCard key={post.id} post={post} />)}
              <div ref={sentinelRef} className="h-4" />
              {isFetchingNextPage && (
                <p className="text-muted-foreground text-sm text-center py-2">Loading more...</p>
              )}
            </div>
          )}
        </main>

        {/* Sidebar */}
        <aside className="hidden lg:flex flex-col gap-4">
          <SocialPulse topicName={topic.name} topicId={topic.id} subreddit={topic.subreddit} />
        </aside>
      </div>
    </div>
  );
}
