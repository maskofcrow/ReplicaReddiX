'use client';

import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { Heart, MessageCircle, Mic, Repeat2, Eye } from 'lucide-react';
import type { Post } from '../../types';
import { AudioPlayer } from '../audio/AudioPlayer';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { likesApi, postsApi } from '../../lib/api/endpoints';
import { useAuthStore } from '../../store/slices/auth.store';
import { cn } from '../../lib/utils/cn';

interface PostCardProps {
  post: Post;
}

export function PostCard({ post }: PostCardProps) {
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: likeStatus } = useQuery({
    queryKey: ['like-status', post.id],
    queryFn: () => likesApi.status(post.id),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  const { data: repostStatus } = useQuery({
    queryKey: ['repost-status', post.id],
    queryFn: () => postsApi.repostStatus(post.id),
    enabled: isAuthenticated && !post.repostOfId,
    staleTime: 30_000,
  });

  const likeMutation = useMutation({
    mutationFn: () => likeStatus?.liked ? likesApi.unlike(post.id) : likesApi.like(post.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['like-status', post.id] });
    },
  });

  const repostMutation = useMutation({
    mutationFn: () => repostStatus?.reposted ? postsApi.undoRepost(post.id) : postsApi.repost(post.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['repost-status', post.id] });
    },
  });

  // If this is a repost, show original content
  const displayPost = post.repostOf ?? post;

  return (
    <article className="rounded-xl border bg-card hover:shadow-sm transition-shadow overflow-hidden">
      {/* Repost banner */}
      {post.repostOfId && post.user && (
        <div className="flex items-center gap-1.5 px-4 pt-3 pb-0 text-xs text-muted-foreground">
          <Repeat2 className="w-3.5 h-3.5" />
          <Link href={`/${post.user.username}`} className="hover:underline font-medium">
            @{post.user.username}
          </Link>
          <span>repost etti</span>
        </div>
      )}

      <div className="p-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <Link href={`/${displayPost.user?.username}`}>
            <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold">
              {displayPost.user?.username?.[0]?.toUpperCase() ?? '?'}
            </div>
          </Link>
          <div className="flex-1 min-w-0">
            <Link
              href={`/${displayPost.user?.username}`}
              className="font-semibold text-sm hover:underline"
            >
              @{displayPost.user?.username}
            </Link>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Link href={`/topics/${displayPost.topic?.slug}`} className="hover:underline">
                {displayPost.topic?.name}
              </Link>
              <span>·</span>
              <span>{formatDistanceToNow(new Date(displayPost.createdAt), { addSuffix: true })}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {displayPost.redditPostId && (
              <span className="flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-orange-500/10 text-orange-500">
                <RedditMiniIcon />
                Reddit'ten
              </span>
            )}
            {displayPost.audioUrl && <Mic className="w-4 h-4 text-primary" />}
          </div>
        </div>

        {/* Content */}
        {displayPost.title && <h3 className="font-semibold mb-1">{displayPost.title}</h3>}
        {displayPost.content && (
          <p className="text-sm text-foreground/80 leading-relaxed mb-3 whitespace-pre-line line-clamp-4">
            {displayPost.content}
          </p>
        )}

        {/* Audio */}
        {displayPost.audioUrl && (
          <div className="mb-3">
            <AudioPlayer src={displayPost.audioUrl} duration={displayPost.audioDuration} />
          </div>
        )}

        {/* Hashtags */}
        {displayPost.hashtags && displayPost.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {displayPost.hashtags.map((tag) => (
              <Link
                key={tag.id}
                href={`/hashtag/${tag.name}`}
                className="text-xs text-primary hover:underline"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-4 pt-2 border-t">
          {/* Like */}
          <button
            onClick={() => isAuthenticated && likeMutation.mutate()}
            className={cn(
              'flex items-center gap-1.5 text-sm transition-colors',
              likeStatus?.liked ? 'text-red-500' : 'text-muted-foreground hover:text-red-500',
              !isAuthenticated && 'cursor-default',
            )}
          >
            <Heart className={cn('w-4 h-4', likeStatus?.liked && 'fill-current')} />
            <span>{displayPost.likesCount}</span>
          </button>

          {/* Comment */}
          <Link
            href={`/post/${displayPost.id}`}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{displayPost.commentsCount}</span>
          </Link>

          {/* Repost */}
          {!post.repostOfId && (
            <button
              onClick={() => isAuthenticated && repostMutation.mutate()}
              className={cn(
                'flex items-center gap-1.5 text-sm transition-colors',
                repostStatus?.reposted ? 'text-green-500' : 'text-muted-foreground hover:text-green-500',
                !isAuthenticated && 'cursor-default',
              )}
            >
              <Repeat2 className="w-4 h-4" />
              <span>{displayPost.repostsCount ?? 0}</span>
            </button>
          )}

          {/* Views */}
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground ml-auto">
            <Eye className="w-3.5 h-3.5" />
            {displayPost.viewsCount ?? 0}
          </span>
        </div>
      </div>
    </article>
  );
}

function RedditMiniIcon() {
  return (
    <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
  );
}
