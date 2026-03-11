'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { MessageSquarePlus, ExternalLink, Loader2 } from 'lucide-react';
import { apiClient } from '../../lib/api/client';
import { topicsApi, postsApi } from '../../lib/api/endpoints';
import { useAuthStore } from '../../store/slices/auth.store';
import { Post, PostType } from '../../types';
import { CreatePostModal } from '../post/CreatePostModal';

interface RedditPost {
  id: string;
  title: string;
  url: string;
  subreddit: string;
  author: string;
  score: number;
  numComments: number;
  selftext: string;
  createdAt: string;
  redditUrl: string;
}

interface ModalState {
  redditPost: RedditPost;
  prefillTitle: string;
  prefillContent: string;
  topicId?: string;
  topicName?: string;
}

interface Props {
  topicName: string;
  topicId?: string;
}

export function SocialPulse({ topicName, topicId }: Props) {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [modalState, setModalState] = useState<ModalState | null>(null);

  // topicId prop verilmemişse topicName'e göre çözümle
  const { data: resolvedTopics } = useQuery({
    queryKey: ['topics', 'search', topicName],
    queryFn: () => topicsApi.list({ search: topicName, limit: 1 }),
    enabled: !!topicName && !topicId,
    staleTime: 60_000,
  });
  const effectiveTopicId = topicId ?? resolvedTopics?.[0]?.id;
  const effectiveTopicName = resolvedTopics?.[0]?.name ?? topicName;

  const { data: posts, isLoading } = useQuery({
    queryKey: ['reddit', topicName],
    queryFn: () =>
      apiClient
        .get<RedditPost[]>('/v1/social/reddit/search', {
          params: { q: topicName, limit: 8 },
        })
        .then((r) => r.data),
    staleTime: 600_000,
    enabled: !!topicName,
  });

  const buildContent = (rp: RedditPost) => {
    const attribution = `\n\n🔗 Reddit kaynak: ${rp.redditUrl}\nOrijinal yazar: u/${rp.author} (${rp.subreddit})`;
    return (rp.selftext ? rp.selftext.slice(0, 800) : '') + attribution;
  };

  const handleDiscuss = async (redditPost: RedditPost) => {
    if (!isAuthenticated) return;
    setLoadingId(redditPost.id);

    try {
      // effectiveTopicId henüz resolve olmamış olabilir → direkt sorgula
      let resolvedTopicId = effectiveTopicId;
      if (!resolvedTopicId) {
        const found = await topicsApi.list({ search: topicName, limit: 1 });
        resolvedTopicId = found?.[0]?.id;
      }

      // Hala topic yok → otomatik oluştur
      if (!resolvedTopicId) {
        const created = await topicsApi.create({ name: topicName });
        resolvedTopicId = created.id;
      }

      let post: Post;
      try {
        post = await postsApi.getByRedditPostId(redditPost.id);
      } catch {
        post = await postsApi.create({
          topicId: resolvedTopicId,
          title: redditPost.title,
          content: buildContent(redditPost),
          type: PostType.TEXT,
          redditPostId: redditPost.id,
        });
      }
      router.push(`/post/${post.id}`);
    } finally {
      setLoadingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <RedditIcon />
          <h3 className="font-semibold text-sm">Reddit is saying...</h3>
        </div>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-10 bg-muted rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!posts?.length) return null;

  return (
    <>
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <RedditIcon />
          <h3 className="font-semibold text-sm">Reddit is saying...</h3>
          <span className="text-xs text-muted-foreground ml-auto">"{effectiveTopicName}"</span>
        </div>

        <ul className="space-y-3">
          {posts.map((post) => {
            const isLoadingThis = loadingId === post.id;
            return (
              <li key={post.id} className="group">
                <a href={post.redditUrl} target="_blank" rel="noopener noreferrer" className="block">
                  <p className="text-sm font-medium leading-snug group-hover:text-primary transition-colors line-clamp-2">
                    {post.title}
                  </p>
                </a>

                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground flex-wrap">
                  <span className="text-orange-500 font-medium">{post.subreddit}</span>
                  <span>↑ {post.score.toLocaleString()}</span>
                  <span>💬 {post.numComments}</span>
                  <span>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>

                  <span className="flex items-center gap-1 ml-auto">
                    <a
                      href={post.redditUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 rounded hover:bg-muted transition-colors"
                      title="Reddit'te aç"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    {isAuthenticated && (
                      <button
                        onClick={() => handleDiscuss(post)}
                        disabled={isLoadingThis}
                        className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors text-xs font-medium disabled:opacity-60"
                        title="Bu konuyu Podcas'ta tartış"
                      >
                        {isLoadingThis
                          ? <Loader2 className="w-3 h-3 animate-spin" />
                          : <MessageSquarePlus className="w-3 h-3" />
                        }
                        {isLoadingThis ? 'Açılıyor...' : 'Tartış'}
                      </button>
                    )}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>

        <p className="text-xs text-muted-foreground mt-3 pt-3 border-t">
          Powered by Reddit public API
        </p>
      </div>

      {/* Fallback modal: topic DB'de yoksa kullanıcı seçer */}
      {modalState && (
        <CreatePostModal
          open={true}
          onClose={() => setModalState(null)}
          defaultTopicId={modalState.topicId}
          defaultTopicName={modalState.topicName}
          prefillTitle={modalState.prefillTitle}
          prefillContent={modalState.prefillContent}
        />
      )}
    </>
  );
}

function RedditIcon() {
  return (
    <svg className="w-4 h-4 text-orange-500" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
  );
}
