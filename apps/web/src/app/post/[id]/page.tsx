'use client';

import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Heart, ArrowLeft, Send, Trash2, ExternalLink, Repeat2, Eye, Mic } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { postsApi, commentsApi, likesApi } from '../../../lib/api/endpoints';
import { apiClient } from '../../../lib/api/client';
import { AudioPlayer } from '../../../components/audio/AudioPlayer';
import { AudioRecorder } from '../../../components/audio/AudioRecorder';
import { useAudioUpload } from '../../../hooks/use-audio-upload';
import { useAuthStore } from '../../../store/slices/auth.store';
import { cn } from '../../../lib/utils/cn';

interface RedditComment {
  id: string;
  author: string;
  body: string;
  score: number;
  createdAt: string;
  permalink: string;
}

export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [comment, setComment] = useState('');
  const [commentMode, setCommentMode] = useState<'text' | 'audio'>('text');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);
  const { upload, uploading, reset: resetUpload } = useAudioUpload();
  const hasRecorded = !!audioFile;

  const { data: post, isLoading } = useQuery({
    queryKey: ['post', id],
    queryFn: () => postsApi.getById(id),
    enabled: !!id,
  });

  // Record view on mount
  useEffect(() => {
    if (id) postsApi.view(id).catch(() => {});
  }, [id]);

  const { data: comments } = useQuery({
    queryKey: ['comments', id],
    queryFn: () => commentsApi.list(id, { limit: 50 }),
    enabled: !!id,
  });

  const { data: likeStatus } = useQuery({
    queryKey: ['like-status', id],
    queryFn: () => likesApi.status(id),
    enabled: !!id && isAuthenticated,
  });

  const { data: repostStatus } = useQuery({
    queryKey: ['repost-status', id],
    queryFn: () => postsApi.repostStatus(id),
    enabled: !!id && isAuthenticated && !post?.repostOfId,
  });

  const likeMutation = useMutation({
    mutationFn: () => likeStatus?.liked ? likesApi.unlike(id) : likesApi.like(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      queryClient.invalidateQueries({ queryKey: ['like-status', id] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  const repostMutation = useMutation({
    mutationFn: () => repostStatus?.reposted ? postsApi.undoRepost(id) : postsApi.repost(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      queryClient.invalidateQueries({ queryKey: ['repost-status', id] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: async () => {
      if (commentMode === 'audio' && audioFile) {
        const audioUrl = await upload(audioFile);
        if (!audioUrl) throw new Error('Upload failed');
        return commentsApi.create(id, { audioUrl, audioDuration });
      }
      return commentsApi.create(id, { content: comment });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', id] });
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      setComment('');
      setAudioFile(null);
      setAudioDuration(0);
      resetUpload();
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => commentsApi.delete(id, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', id] });
      queryClient.invalidateQueries({ queryKey: ['post', id] });
    },
  });

  const redditUrlForQuery = post?.content?.match(/🔗 Reddit kaynak: (https?:\/\/[^\n]+)/)?.[1]?.trim();
  const redditPermalinkForQuery = redditUrlForQuery ? (() => { try { return new URL(redditUrlForQuery).pathname; } catch { return null; } })() : null;

  const { data: redditComments } = useQuery({
    queryKey: ['reddit-comments', post?.redditPostId],
    queryFn: () =>
      apiClient
        .get<RedditComment[]>('/v1/social/reddit/comments', {
          params: { permalink: redditPermalinkForQuery, limit: 10 },
        })
        .then((r) => r.data),
    enabled: !!post?.redditPostId && !!redditPermalinkForQuery,
    staleTime: 600_000,
  });

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4 animate-pulse">
        <div className="h-4 bg-muted rounded w-1/4" />
        <div className="h-6 bg-muted rounded w-3/4" />
        <div className="h-24 bg-muted rounded" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center text-muted-foreground">
        <p>Post bulunamadı.</p>
        <Link href="/feed" className="text-primary hover:underline text-sm mt-2 inline-block">← Feed'e dön</Link>
      </div>
    );
  }

  // Simple repost: show original; Quote repost: show the quote post itself + embedded original
  const isQuoteRepost = !!post.repostOfId && !!post.content;
  const isSimpleRepost = !!post.repostOfId && !post.content;
  const displayPost = isSimpleRepost ? (post.repostOf ?? post) : post;
  const embeddedOriginal = isQuoteRepost ? post.repostOf : null;
  const redditUrl = displayPost.content?.match(/🔗 Reddit kaynak: (https?:\/\/[^\n]+)/)?.[1]?.trim();

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <Link
        href={post.topic?.slug ? `/topics/${post.topic.slug}` : '/feed'}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {post.topic?.name ?? 'Feed'}
      </Link>

      {/* Post */}
      <article className="rounded-xl border bg-card p-5 mb-6">
        {/* Repost banner — only for simple reposts */}
        {isSimpleRepost && post.user && (
          <div className="flex items-center gap-1.5 mb-3 text-xs text-muted-foreground">
            <Repeat2 className="w-3.5 h-3.5" />
            <Link href={`/${post.user.username}`} className="hover:underline font-medium">
              @{post.user.username}
            </Link>
            <span>repost etti</span>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <Link href={`/${displayPost.user?.username}`}>
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold">
              {displayPost.user?.username?.[0]?.toUpperCase() ?? '?'}
            </div>
          </Link>
          <div className="flex-1">
            <Link href={`/${displayPost.user?.username}`} className="font-semibold text-sm hover:underline">
              @{displayPost.user?.username}
            </Link>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
              {displayPost.topic && (
                <><Link href={`/topics/${displayPost.topic.slug}`} className="hover:underline">{displayPost.topic.name}</Link><span>·</span></>
              )}
              <span>{formatDistanceToNow(new Date(displayPost.createdAt), { addSuffix: true })}</span>
              {displayPost.redditPostId && (
                <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-orange-500/10 text-orange-500 text-[10px] font-medium">
                  Reddit'ten
                </span>
              )}
            </div>
          </div>
          {redditUrl && (
            <a href={redditUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-orange-500 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reddit</span>
            </a>
          )}
        </div>

        {/* Content */}
        {displayPost.title && <h1 className="text-xl font-bold mb-3">{displayPost.title}</h1>}
        {displayPost.content && (
          <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-line mb-4">
            {displayPost.content.replace(/\n*🔗 Reddit kaynak:[\s\S]*$/, '').trim()}
          </p>
        )}

        {displayPost.audioUrl && (
          <div className="mb-4">
            <AudioPlayer src={displayPost.audioUrl} duration={displayPost.audioDuration} />
          </div>
        )}

        {displayPost.hashtags && displayPost.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-4">
            {displayPost.hashtags.map((tag) => (
              <Link key={tag.id} href={`/hashtag/${tag.name}`} className="text-xs text-primary hover:underline">
                #{tag.name}
              </Link>
            ))}
          </div>
        )}

        {/* Embedded original for quote reposts */}
        {embeddedOriginal && (
          <Link
            href={`/post/${embeddedOriginal.id}`}
            className={`block rounded-xl overflow-hidden border mb-4 hover:opacity-90 transition-opacity ${
              embeddedOriginal.redditPostId ? 'border-orange-500/30 bg-orange-500/5' : 'border-border bg-muted/20'
            }`}
          >
            <div className={`h-0.5 w-full ${embeddedOriginal.redditPostId ? 'bg-gradient-to-r from-orange-500 to-orange-400' : 'bg-gradient-to-r from-primary/50 to-primary/10'}`} />
            <div className="px-3 py-2.5 space-y-1">
              <div className="flex items-center gap-1.5">
                {embeddedOriginal.redditPostId && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-500/15 text-orange-500 uppercase tracking-wide">Reddit</span>
                )}
                {embeddedOriginal.user && (
                  <span className="text-xs font-semibold text-muted-foreground">@{embeddedOriginal.user.username}</span>
                )}
                {embeddedOriginal.topic && (
                  <span className="text-xs text-muted-foreground">· {embeddedOriginal.topic.name}</span>
                )}
              </div>
              {embeddedOriginal.title && <p className="font-semibold text-sm line-clamp-1">{embeddedOriginal.title}</p>}
              {embeddedOriginal.content && (
                <p className="text-sm text-foreground/70 line-clamp-3 whitespace-pre-line">{embeddedOriginal.content.replace(/\n*🔗 Reddit kaynak:[\s\S]*$/, '').trim()}</p>
              )}
              {embeddedOriginal.imageUrls && embeddedOriginal.imageUrls.length > 0 && (
                <div className={`grid gap-1 mt-1.5 rounded-lg overflow-hidden ${embeddedOriginal.imageUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                  {embeddedOriginal.imageUrls.slice(0, 4).map((url, i) => (
                    <img key={i} src={url} alt="" className="w-full h-24 object-cover" />
                  ))}
                </div>
              )}
              {/* Nested embed: if embeddedOriginal is itself a quote repost */}
              {embeddedOriginal.repostOf && (
                <div className={`mt-2 rounded-lg overflow-hidden border text-xs ${embeddedOriginal.repostOf.redditPostId ? 'border-orange-400/30 bg-orange-500/5' : 'border-border bg-muted/30'}`}>
                  <div className={`h-0.5 w-full ${embeddedOriginal.repostOf.redditPostId ? 'bg-gradient-to-r from-orange-500 to-orange-300' : 'bg-gradient-to-r from-primary/40 to-transparent'}`} />
                  <div className="px-2.5 py-2 space-y-0.5">
                    <div className="flex items-center gap-1">
                      {embeddedOriginal.repostOf.redditPostId && (
                        <span className="text-[9px] font-bold px-1 py-0.5 rounded-full bg-orange-500/15 text-orange-500 uppercase tracking-wide">Reddit</span>
                      )}
                      {embeddedOriginal.repostOf.user && (
                        <span className="font-semibold text-muted-foreground">@{embeddedOriginal.repostOf.user.username}</span>
                      )}
                    </div>
                    {embeddedOriginal.repostOf.title && <p className="font-semibold line-clamp-1">{embeddedOriginal.repostOf.title}</p>}
                    {embeddedOriginal.repostOf.content && (
                      <p className="text-foreground/60 line-clamp-2 whitespace-pre-line">{embeddedOriginal.repostOf.content.replace(/\n*🔗 Reddit kaynak:[\s\S]*$/, '').trim()}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Link>
        )}

        {/* Actions */}
        <div className="flex items-center gap-4 pt-3 border-t">
          <button
            onClick={() => isAuthenticated && likeMutation.mutate()}
            disabled={!isAuthenticated}
            className={cn(
              'flex items-center gap-1.5 text-sm transition-colors',
              likeStatus?.liked ? 'text-red-500' : 'text-muted-foreground hover:text-red-500',
              !isAuthenticated && 'cursor-default opacity-60',
            )}
          >
            <Heart className={cn('w-4 h-4', likeStatus?.liked && 'fill-current')} />
            <span>{displayPost.likesCount}</span>
          </button>
          <span className="text-sm text-muted-foreground">{displayPost.commentsCount} yorum</span>

          {!post.repostOfId && (
            <button
              onClick={() => isAuthenticated && repostMutation.mutate()}
              disabled={!isAuthenticated}
              className={cn(
                'flex items-center gap-1.5 text-sm transition-colors',
                repostStatus?.reposted ? 'text-green-500' : 'text-muted-foreground hover:text-green-500',
                !isAuthenticated && 'cursor-default opacity-60',
              )}
            >
              <Repeat2 className="w-4 h-4" />
              <span>{displayPost.repostsCount ?? 0}</span>
            </button>
          )}

          <span className="flex items-center gap-1 text-xs text-muted-foreground ml-auto">
            <Eye className="w-3.5 h-3.5" />
            {displayPost.viewsCount ?? 0}
          </span>
        </div>
      </article>

      {/* Add comment */}
      {isAuthenticated && (
        <div className="mb-6 rounded-xl border bg-card p-4 space-y-3">
          {/* Comment mode toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setCommentMode('text'); setAudioFile(null); resetUpload(); }}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                commentMode === 'text' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
              )}
            >
              <Send className="w-3 h-3" /> Metin
            </button>
            <button
              onClick={() => { setCommentMode('audio'); setComment(''); }}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                commentMode === 'audio' ? 'bg-red-500/10 text-red-500' : 'bg-muted text-muted-foreground',
              )}
            >
              <Mic className="w-3 h-3" /> Sesli Yorum
            </button>
          </div>

          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold shrink-0">
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1">
              {commentMode === 'text' ? (
                <div className="flex gap-2">
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && comment.trim()) {
                        e.preventDefault();
                        commentMutation.mutate();
                      }
                    }}
                    rows={2}
                    placeholder="Yorumunu yaz... (Enter ile gönder)"
                    className="flex-1 px-3 py-2 rounded-xl border bg-muted text-sm resize-none"
                  />
                  <button
                    onClick={() => comment.trim() && commentMutation.mutate()}
                    disabled={!comment.trim() || commentMutation.isPending}
                    className="self-end px-3 py-2 bg-primary text-white rounded-xl text-sm disabled:opacity-50 hover:bg-primary/90 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <AudioRecorder
                    onRecorded={(file, dur) => { setAudioFile(file); setAudioDuration(dur); }}
                    onClear={() => { setAudioFile(null); setAudioDuration(0); resetUpload(); }}
                    hasRecording={hasRecorded}
                  />
                  {hasRecorded && (
                    <button
                      onClick={() => commentMutation.mutate()}
                      disabled={commentMutation.isPending || uploading}
                      className="w-full py-2 bg-primary text-white rounded-xl text-sm disabled:opacity-50 hover:bg-primary/90 transition-colors"
                    >
                      {uploading ? 'Yükleniyor...' : 'Sesli Yorum Gönder'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Comments */}
      <div className="space-y-3">
        {comments?.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">
            İlk yorumu sen yap!
          </p>
        )}
        {comments?.map((c) => (
          <div key={c.id} className="flex gap-3">
            <Link href={`/${c.user?.username}`}>
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold shrink-0">
                {c.user?.username?.[0]?.toUpperCase() ?? '?'}
              </div>
            </Link>
            <div className="flex-1 bg-muted rounded-xl px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link href={`/${c.user?.username}`} className="text-xs font-semibold hover:underline">
                    @{c.user?.username}
                  </Link>
                  {c.audioUrl && <Mic className="w-3 h-3 text-primary" />}
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                  </span>
                </div>
                {c.userId === user?.id && (
                  <button
                    onClick={() => deleteCommentMutation.mutate(c.id)}
                    className="text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
              {c.content && (
                <p className="text-sm mt-1 leading-relaxed whitespace-pre-line">{c.content}</p>
              )}
              {c.audioUrl && (
                <div className="mt-2">
                  <AudioPlayer src={c.audioUrl} duration={c.audioDuration} />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Reddit Comments */}
      {redditComments && redditComments.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center gap-2 mb-3">
            <RedditIcon />
            <h2 className="text-sm font-semibold">Reddit'te ne dediler?</h2>
            <span className="text-xs text-muted-foreground ml-auto">
              {redditComments.length} yorum · salt okunur
            </span>
          </div>
          <div className="space-y-3">
            {redditComments.map((rc) => (
              <div key={rc.id} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center text-xs font-bold shrink-0 text-orange-600">
                  {rc.author[0]?.toUpperCase() ?? 'u'}
                </div>
                <div className="flex-1 bg-orange-500/5 border border-orange-500/10 rounded-xl px-3 py-2">
                  <div className="flex items-center gap-2 mb-1">
                    <a
                      href={`https://reddit.com/user/${rc.author}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-orange-600 hover:underline"
                    >
                      u/{rc.author}
                    </a>
                    <span className="text-xs text-muted-foreground">↑ {rc.score.toLocaleString()}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(rc.createdAt), { addSuffix: true })}
                    </span>
                    <a
                      href={rc.permalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto text-muted-foreground hover:text-orange-500 transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-line">{rc.body}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3 pt-3 border-t">
            Powered by Reddit public API
          </p>
        </div>
      )}
    </div>
  );
}

function RedditIcon() {
  return (
    <svg className="w-4 h-4 text-orange-500" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
  );
}
