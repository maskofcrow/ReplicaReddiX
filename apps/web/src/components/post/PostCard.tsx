'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Heart, MessageCircle, Mic, Repeat2, Eye, MoreHorizontal, Trash2, Flag, Mail, Quote } from 'lucide-react';
import type { Post } from '../../types';
import { AudioPlayer } from '../audio/AudioPlayer';
import { DMPopup } from '../dm/DMPopup';
import { QuoteRepostModal } from './QuoteRepostModal';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { likesApi, postsApi, reportsApi } from '../../lib/api/endpoints';
import { useAuthStore } from '../../store/slices/auth.store';
import { cn } from '../../lib/utils/cn';

interface PostCardProps {
  post: Post;
}

export function PostCard({ post }: PostCardProps) {
  const router = useRouter();
  const { isAuthenticated, user: currentUser } = useAuthStore();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSent, setReportSent] = useState(false);
  const [dmOpen, setDmOpen] = useState(false);
  const [repostMenuOpen, setRepostMenuOpen] = useState(false);
  const [quoteRepostOpen, setQuoteRepostOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const repostMenuRef = useRef<HTMLDivElement>(null);

  // Close repost menu on outside click
  useEffect(() => {
    if (!repostMenuOpen) return;
    const handler = (e: MouseEvent) => {
      if (repostMenuRef.current && !repostMenuRef.current.contains(e.target as Node)) {
        setRepostMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [repostMenuOpen]);

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  const { data: likeStatus } = useQuery({
    queryKey: ['like-status', post.id],
    queryFn: () => likesApi.status(post.id),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  // Simple repost = repostOfId with no own content (just a pass-through)
  const isSimpleRepost = !!post.repostOfId && !post.content;

  const { data: repostStatus } = useQuery({
    queryKey: ['repost-status', post.id],
    queryFn: () => postsApi.repostStatus(post.id),
    enabled: isAuthenticated && !isSimpleRepost,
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

  const deleteMutation = useMutation({
    mutationFn: () => postsApi.delete(post.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['user-posts'] });
    },
  });

  const reportMutation = useMutation({
    mutationFn: () => reportsApi.report(post.id, reportReason || undefined),
    onSuccess: () => {
      setReportSent(true);
      setTimeout(() => {
        setReportDialogOpen(false);
        setReportSent(false);
        setReportReason('');
      }, 1500);
    },
  });

  // Quote repost = repostOfId + own content; simple repost = repostOfId, no content
  const isQuoteRepost = !!post.repostOfId && !!post.content;
  const displayPost = isSimpleRepost ? (post.repostOf ?? post) : post;
  const embeddedOriginal = isQuoteRepost ? post.repostOf : null;
  const isOwn = currentUser?.id === post.userId;

  const handleCardClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button, [role="button"]')) return;
    router.push(`/post/${displayPost.id}`);
  };

  return (
    <>
      <article
        className="rounded-xl border bg-card hover:shadow-sm transition-shadow overflow-hidden cursor-pointer"
        onClick={handleCardClick}
      >
        {/* Simple repost banner */}
        {isSimpleRepost && post.user && (
          <div className="flex items-center gap-1.5 px-4 pt-3 pb-0 text-xs text-muted-foreground">
            <Repeat2 className="w-3.5 h-3.5 text-green-500" />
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
                {displayPost.topic && (
                  <>
                    <Link href={`/topics/${displayPost.topic.slug}`} className="hover:underline">
                      {displayPost.topic.name}
                    </Link>
                    <span>·</span>
                  </>
                )}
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

              {/* Three-dot menu */}
              {isAuthenticated && (
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setMenuOpen((v) => !v)}
                    className="p-1 rounded-full hover:bg-muted transition-colors text-muted-foreground"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 top-7 z-50 w-40 rounded-xl border bg-card shadow-lg overflow-hidden text-sm">
                      {isOwn && (
                        <button
                          onClick={() => {
                            setMenuOpen(false);
                            if (confirm('Bu postu silmek istiyor musun?')) {
                              deleteMutation.mutate();
                            }
                          }}
                          className="flex items-center gap-2 w-full px-4 py-2.5 hover:bg-red-500/10 text-red-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                          Sil
                        </button>
                      )}
                      {!isOwn && displayPost.user && (
                        <button
                          onClick={() => {
                            setMenuOpen(false);
                            setDmOpen(true);
                          }}
                          className="flex items-center gap-2 w-full px-4 py-2.5 hover:bg-muted transition-colors text-foreground"
                        >
                          <Mail className="w-4 h-4" />
                          DM Gönder
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          setReportDialogOpen(true);
                        }}
                        className="flex items-center gap-2 w-full px-4 py-2.5 hover:bg-muted transition-colors text-foreground"
                      >
                        <Flag className="w-4 h-4" />
                        Raporla
                      </button>
                    </div>
                  )}
                </div>
              )}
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

          {/* Images */}
          {displayPost.imageUrls && displayPost.imageUrls.length > 0 && (
            <div className={`grid gap-1 mb-3 rounded-xl overflow-hidden ${
              displayPost.imageUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
            }`}>
              {displayPost.imageUrls.map((url, i) => (
                <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="block">
                  <img
                    src={url}
                    alt=""
                    className="w-full h-auto object-contain hover:opacity-95 transition-opacity rounded-xl"
                    style={{ maxHeight: '480px' }}
                  />
                </a>
              ))}
            </div>
          )}

          {/* Embedded original (quote repost) */}
          {embeddedOriginal && (
            <Link
              href={`/post/${embeddedOriginal.id}`}
              className={cn(
                'block rounded-xl overflow-hidden border mb-3 hover:opacity-90 transition-opacity',
                embeddedOriginal.redditPostId
                  ? 'border-orange-500/30 bg-orange-500/5'
                  : 'border-border bg-muted/20',
              )}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={cn('h-0.5 w-full', embeddedOriginal.redditPostId ? 'bg-gradient-to-r from-orange-500 to-orange-400' : 'bg-gradient-to-r from-primary/50 to-primary/10')} />
              <div className="px-3 py-2.5 space-y-1">
                <div className="flex items-center gap-1.5">
                  {embeddedOriginal.redditPostId && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-500/15 text-orange-500 uppercase tracking-wide">Reddit</span>
                  )}
                  {embeddedOriginal.user && (
                    <Link href={`/${embeddedOriginal.user.username}`} className="text-xs font-semibold hover:underline">
                      @{embeddedOriginal.user.username}
                    </Link>
                  )}
                  {embeddedOriginal.topic && (
                    <span className="text-xs text-muted-foreground">· {embeddedOriginal.topic.name}</span>
                  )}
                </div>
                {embeddedOriginal.title && (
                  <Link href={`/post/${embeddedOriginal.id}`} className="block font-semibold text-sm hover:text-primary transition-colors line-clamp-1">
                    {embeddedOriginal.title}
                  </Link>
                )}
                {embeddedOriginal.content && (
                  <p className="text-sm text-foreground/70 line-clamp-2 whitespace-pre-line">{embeddedOriginal.content}</p>
                )}
                {embeddedOriginal.imageUrls && embeddedOriginal.imageUrls.length > 0 && (
                  <div className={`grid gap-1 mt-1.5 rounded-lg overflow-hidden ${embeddedOriginal.imageUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    {embeddedOriginal.imageUrls.slice(0, 4).map((url, i) => (
                      <a key={i} href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                        <img src={url} alt="" className="w-full h-24 object-cover hover:opacity-90 transition-opacity" />
                      </a>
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

            {/* Repost — hide only for simple reposts (quote reposts are independent posts, can be reposted) */}
            {!isSimpleRepost && (
              <div className="relative" ref={repostMenuRef}>
                <button
                  onClick={() => isAuthenticated && setRepostMenuOpen((v) => !v)}
                  className={cn(
                    'flex items-center gap-1.5 text-sm transition-colors',
                    repostStatus?.reposted ? 'text-green-500' : 'text-muted-foreground hover:text-green-500',
                    !isAuthenticated && 'cursor-default',
                  )}
                >
                  <Repeat2 className="w-4 h-4" />
                  <span>{displayPost.repostsCount ?? 0}</span>
                </button>
                {repostMenuOpen && isAuthenticated && (
                  <div className="absolute bottom-8 left-0 z-50 w-44 rounded-xl border bg-card shadow-lg overflow-hidden text-sm">
                    <button
                      onClick={() => {
                        setRepostMenuOpen(false);
                        repostMutation.mutate();
                      }}
                      className="flex items-center gap-2 w-full px-4 py-2.5 hover:bg-muted transition-colors text-foreground"
                    >
                      <Repeat2 className="w-4 h-4 text-green-500" />
                      {repostStatus?.reposted ? 'Geri Al' : 'Yeniden Paylaş'}
                    </button>
                    <button
                      onClick={() => {
                        setRepostMenuOpen(false);
                        setQuoteRepostOpen(true);
                      }}
                      className="flex items-center gap-2 w-full px-4 py-2.5 hover:bg-muted transition-colors text-foreground"
                    >
                      <Quote className="w-4 h-4 text-primary" />
                      Alıntı Yap
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Views */}
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground ml-auto">
              <Eye className="w-3.5 h-3.5" />
              {displayPost.viewsCount ?? 0}
            </span>
          </div>
        </div>
      </article>

      {/* DM Popup */}
      {dmOpen && displayPost.user && (
        <DMPopup recipient={displayPost.user} onClose={() => setDmOpen(false)} />
      )}

      {/* Quote Repost Modal */}
      {quoteRepostOpen && (
        <QuoteRepostModal post={displayPost} onClose={() => setQuoteRepostOpen(false)} />
      )}

      {/* Report dialog */}
      {reportDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card border rounded-2xl p-5 w-full max-w-sm shadow-xl mx-4">
            {reportSent ? (
              <div className="text-center py-4">
                <div className="text-2xl mb-2">✓</div>
                <p className="font-semibold">Rapor gönderildi</p>
                <p className="text-sm text-muted-foreground mt-1">Teşekkürler, inceleyeceğiz.</p>
              </div>
            ) : (
              <>
                <h3 className="font-semibold mb-1">Postu Raporla</h3>
                <p className="text-sm text-muted-foreground mb-4">Neden rahatsız edici buluyorsun?</p>
                <div className="space-y-2 mb-4">
                  {['Spam', 'Taciz veya zorbalık', 'Yanlış bilgi', 'Uygunsuz içerik', 'Diğer'].map((r) => (
                    <button
                      key={r}
                      onClick={() => setReportReason(r)}
                      className={cn(
                        'w-full text-left px-3 py-2 rounded-lg border text-sm transition-colors',
                        reportReason === r ? 'border-primary bg-primary/10' : 'hover:bg-muted',
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setReportDialogOpen(false); setReportReason(''); }}
                    className="flex-1 py-2 rounded-lg border text-sm hover:bg-muted transition-colors"
                  >
                    İptal
                  </button>
                  <button
                    onClick={() => reportMutation.mutate()}
                    disabled={!reportReason || reportMutation.isPending}
                    className="flex-1 py-2 rounded-lg bg-red-500 text-white text-sm font-medium disabled:opacity-50 hover:bg-red-600 transition-colors"
                  >
                    Raporla
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function RedditMiniIcon() {
  return (
    <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
  );
}
