'use client';

import { useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import {
  ArrowLeft, Users, FileText, Mic, Calendar, BadgeCheck,
  UserPlus, UserMinus, Heart, MessageCircle, Repeat2, Eye, Mail, X,
} from 'lucide-react';
import Link from 'next/link';
import { usersApi, postsApi, likesApi, messagesApi } from '../../lib/api/endpoints';
import { useAuthStore } from '../../store/slices/auth.store';
import { cn } from '../../lib/utils/cn';
import type { Post, User } from '../../types';
import { DMPopup } from '../../components/dm/DMPopup';

type Tab = 'posts' | 'activity' | 'likes';

export default function ProfilePage() {
  const params = useParams<{ username: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const username = decodeURIComponent(params.username ?? '').replace(/^@/, '');
  const activeTab = (searchParams.get('tab') as Tab) ?? 'posts';

  const { user: currentUser, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [followModal, setFollowModal] = useState<'followers' | 'following' | null>(null);
  const [dmTarget, setDmTarget] = useState<User | null>(null);

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile', username],
    queryFn: () => usersApi.getProfile(username),
    enabled: !!username,
    retry: 1,
  });

  const { data: followStatus } = useQuery({
    queryKey: ['follow-status', username],
    queryFn: () => usersApi.followStatus(username),
    enabled: isAuthenticated && !!profile && profile.id !== currentUser?.id,
    staleTime: 30_000,
  });

  const { data: posts, isLoading: postsLoading } = useQuery({
    queryKey: ['user-posts', profile?.id],
    queryFn: () => postsApi.getByUser(profile!.id, { limit: 50 }),
    enabled: !!profile?.id && activeTab === 'posts',
  });

  const { data: reposts } = useQuery({
    queryKey: ['user-reposts', profile?.id],
    queryFn: () => postsApi.getRepostsByUser(profile!.id, { limit: 50 }),
    enabled: !!profile?.id && activeTab === 'activity',
  });

  const { data: replies } = useQuery({
    queryKey: ['user-replies', profile?.id],
    queryFn: () => postsApi.getRepliesByUser(profile!.id, { limit: 50 }),
    enabled: !!profile?.id && activeTab === 'activity',
  });

  const { data: liked, isLoading: likedLoading } = useQuery({
    queryKey: ['user-liked', profile?.id],
    queryFn: () => postsApi.getLikedByUser(profile!.id, { limit: 50 }),
    enabled: !!profile?.id && activeTab === 'likes',
  });

  const followMutation = useMutation({
    mutationFn: () =>
      followStatus?.isFollowing ? usersApi.unfollow(profile!.id) : usersApi.follow(profile!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-status', username] });
      queryClient.invalidateQueries({ queryKey: ['profile', username] });
    },
  });

  const dmMutation = useMutation({
    mutationFn: () => messagesApi.getOrCreate(profile!.id),
    onSuccess: (conv) => router.push(`/messages/${conv.id}`),
  });

  const setTab = (tab: Tab) => {
    const url = tab === 'posts' ? `/${username}` : `/${username}?tab=${tab}`;
    router.push(url);
  };

  if (profileLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4 animate-pulse">
        <div className="h-32 bg-muted rounded-xl" />
        <div className="h-4 bg-muted rounded w-1/3" />
        <div className="h-4 bg-muted rounded w-1/2" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center text-muted-foreground">
        <p>Kullanıcı bulunamadı.</p>
        <p className="text-xs mt-1 opacity-60">@{username}</p>
        <Link href="/feed" className="text-primary hover:underline text-sm mt-2 inline-block">← Feed'e dön</Link>
      </div>
    );
  }

  const isOwnProfile = currentUser?.id === profile.id;

  // Merge reposts + replies sorted by date for activity tab
  const activityItems: Array<{ type: 'repost'; post: Post } | { type: 'reply'; comment: any }> = [
    ...(reposts ?? []).map((p) => ({ type: 'repost' as const, post: p })),
    ...(replies ?? []).map((c) => ({ type: 'reply' as const, comment: c })),
  ].sort((a, b) => {
    const dateA = a.type === 'repost' ? a.post.createdAt : a.comment.createdAt;
    const dateB = b.type === 'repost' ? b.post.createdAt : b.comment.createdAt;
    return new Date(dateB).getTime() - new Date(dateA).getTime();
  });

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'posts', label: 'Postlar', count: posts?.length },
    { id: 'activity', label: 'Yanıtlar & Repaylaşımlar', count: activityItems.length || undefined },
    { id: 'likes', label: 'Beğeniler', count: liked?.length },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <Link
        href="/feed"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Feed
      </Link>

      {/* Profile card */}
      <div className="rounded-xl border bg-card p-5 mb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-2xl font-bold shrink-0 text-primary">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatarUrl} alt={profile.username} className="w-full h-full rounded-full object-cover" />
            ) : (
              profile.username[0].toUpperCase()
            )}
          </div>

          {isAuthenticated && !isOwnProfile && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => dmMutation.mutate()}
                disabled={dmMutation.isPending}
                className="p-2 rounded-full border hover:bg-muted transition-colors text-muted-foreground"
                title="Mesaj gönder"
              >
                <Mail className="w-4 h-4" />
              </button>
              <button
                onClick={() => followMutation.mutate()}
                disabled={followMutation.isPending}
                className={cn(
                  'flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-colors',
                  followStatus?.isFollowing
                    ? 'border border-border text-foreground hover:border-red-400 hover:text-red-500'
                    : 'bg-foreground text-background hover:opacity-90',
                )}
              >
                {followStatus?.isFollowing ? (
                  <><UserMinus className="w-4 h-4" /> Takibi Bırak</>
                ) : (
                  <><UserPlus className="w-4 h-4" /> Takip Et</>
                )}
              </button>
            </div>
          )}
          {isOwnProfile && (
            <Link
              href="/settings/profile"
              className="px-4 py-2 rounded-full border text-sm font-semibold hover:bg-muted transition-colors"
            >
              Profili Düzenle
            </Link>
          )}
        </div>

        <div className="mt-3">
          <div className="flex items-center gap-1.5">
            <h1 className="text-xl font-bold">@{profile.username}</h1>
            {profile.isVerified && <BadgeCheck className="w-5 h-5 text-primary" />}
          </div>
          {profile.bio && (
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{profile.bio}</p>
          )}
        </div>

        <div className="flex items-center gap-5 mt-4 pt-4 border-t text-sm">
          <button onClick={() => setTab('posts')} className="hover:underline">
            <span className="font-bold">{posts?.length ?? profile.postsCount ?? 0}</span>
            <span className="text-muted-foreground ml-1 flex items-center gap-0.5 inline-flex">
              <FileText className="w-3.5 h-3.5" /> Post
            </span>
          </button>
          <button onClick={() => setFollowModal('followers')} className="hover:underline">
            <span className="font-bold">{profile.followersCount}</span>
            <span className="text-muted-foreground ml-1">Takipçi</span>
          </button>
          <button onClick={() => setFollowModal('following')} className="hover:underline">
            <span className="font-bold">{profile.followingCount}</span>
            <span className="text-muted-foreground ml-1">Takip</span>
          </button>
          <span className="ml-auto text-xs text-muted-foreground flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDistanceToNow(new Date(profile.createdAt), { addSuffix: true })} katıldı
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border rounded-xl overflow-hidden">
        <div className="flex border-b">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTab(tab.id)}
              className={cn(
                'flex-1 py-3 text-sm font-medium transition-colors relative',
                activeTab === tab.id
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/30',
              )}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className="ml-1.5 text-xs text-muted-foreground">({tab.count})</span>
              )}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-10 bg-primary rounded-t-full" />
              )}
            </button>
          ))}
        </div>

        {/* POSTS tab */}
        {activeTab === 'posts' && (
          <TabContent loading={postsLoading} empty={!posts?.length} emptyLabel="Henüz post yok.">
            {posts?.map((post) => <ProfilePostItem key={post.id} post={post} />)}
          </TabContent>
        )}

        {/* ACTIVITY tab: reposts + replies */}
        {activeTab === 'activity' && (
          <TabContent
            loading={!reposts && !replies}
            empty={activityItems.length === 0}
            emptyLabel="Henüz yanıt veya repaylaşım yok."
          >
            {activityItems.map((item, i) =>
              item.type === 'repost' ? (
                <RepostItem key={`r-${item.post.id}`} post={item.post} />
              ) : (
                <ReplyItem key={`c-${item.comment.id}-${i}`} comment={item.comment} />
              ),
            )}
          </TabContent>
        )}

        {/* LIKES tab */}
        {activeTab === 'likes' && (
          <TabContent loading={likedLoading} empty={!liked?.length} emptyLabel="Henüz beğenilen post yok.">
            {liked?.map((post) => <ProfilePostItem key={post.id} post={post} />)}
          </TabContent>
        )}
      </div>

      {/* Followers / Following modal */}
      {followModal && (
        <FollowListModal
          username={username}
          type={followModal}
          onClose={() => setFollowModal(null)}
          onDm={(u) => { setFollowModal(null); setDmTarget(u); }}
        />
      )}

      {/* DM popup from profile */}
      {dmTarget && <DMPopup recipient={dmTarget} onClose={() => setDmTarget(null)} />}
    </div>
  );
}

function FollowListModal({
  username, type, onClose, onDm,
}: {
  username: string;
  type: 'followers' | 'following';
  onClose: () => void;
  onDm: (u: User) => void;
}) {
  const { isAuthenticated, user: currentUser } = useAuthStore();
  const { data, isLoading } = useQuery({
    queryKey: ['follow-list', username, type],
    queryFn: () => type === 'followers' ? usersApi.getFollowers(username) : usersApi.getFollowing(username),
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-card border rounded-2xl w-full max-w-sm mx-4 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="font-semibold">{type === 'followers' ? 'Takipçiler' : 'Takip Edilenler'}</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-muted transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto divide-y">
          {isLoading && (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 animate-pulse">
                  <div className="w-9 h-9 rounded-full bg-muted shrink-0" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3 bg-muted rounded w-1/3" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {!isLoading && (!data || data.length === 0) && (
            <div className="p-8 text-center text-muted-foreground text-sm">
              {type === 'followers' ? 'Henüz takipçi yok.' : 'Henüz kimseyi takip etmiyor.'}
            </div>
          )}
          {data?.map((u) => (
            <div key={u.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors">
              <Link href={`/${u.username}`} onClick={onClose}>
                <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold shrink-0">
                  {u.avatarUrl
                    ? <img src={u.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
                    : u.username[0].toUpperCase()}
                </div>
              </Link>
              <div className="flex-1 min-w-0">
                <Link href={`/${u.username}`} onClick={onClose} className="font-semibold text-sm hover:underline">
                  @{u.username}
                </Link>
                {u.bio && <p className="text-xs text-muted-foreground truncate">{u.bio}</p>}
              </div>
              {isAuthenticated && currentUser?.id !== u.id && (
                <button
                  onClick={() => onDm(u)}
                  className="p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground shrink-0"
                  title="DM gönder"
                >
                  <Mail className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TabContent({
  loading, empty, emptyLabel, children,
}: {
  loading: boolean; empty: boolean; emptyLabel: string; children: React.ReactNode;
}) {
  if (loading) {
    return (
      <div className="divide-y">
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-4 flex gap-3 animate-pulse">
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-muted rounded w-1/4" />
              <div className="h-3 bg-muted rounded w-full" />
              <div className="h-3 bg-muted rounded w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (empty) {
    return (
      <div className="p-12 text-center text-muted-foreground">
        <Mic className="w-7 h-7 mx-auto mb-2 opacity-25" />
        <p className="text-sm">{emptyLabel}</p>
      </div>
    );
  }
  return <div className="divide-y">{children}</div>;
}

function ProfilePostItem({ post }: { post: Post }) {
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: likeStatus } = useQuery({
    queryKey: ['like-status', post.id],
    queryFn: () => likesApi.status(post.id),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  const likeMutation = useMutation({
    mutationFn: () => likeStatus?.liked ? likesApi.unlike(post.id) : likesApi.like(post.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['like-status', post.id] });
    },
  });

  return (
    <div className="px-4 py-3 hover:bg-muted/30 transition-colors">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1.5">
        {post.topic && (
          <Link href={`/topics/${post.topic.slug}`} className="hover:underline font-medium text-primary/80">
            {post.topic.name}
          </Link>
        )}
        <span>·</span>
        <span>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>
        {post.redditPostId && (
          <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-full bg-orange-500/10 text-orange-500 font-medium">Reddit</span>
        )}
        {post.audioUrl && !post.redditPostId && <Mic className="w-3 h-3 text-primary ml-auto" />}
      </div>

      {post.title && (
        <Link href={`/post/${post.id}`} className="block font-semibold text-sm mb-1 hover:text-primary transition-colors">
          {post.title}
        </Link>
      )}
      {post.content && (
        <Link href={`/post/${post.id}`} className="block">
          <p className="text-sm text-foreground/80 leading-relaxed line-clamp-3 whitespace-pre-line">{post.content}</p>
        </Link>
      )}

      {post.hashtags && post.hashtags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1.5">
          {post.hashtags.map((tag) => (
            <Link key={tag.id} href={`/hashtag/${tag.name}`} className="text-xs text-primary hover:underline">#{tag.name}</Link>
          ))}
        </div>
      )}

      <div className="flex items-center gap-5 mt-2.5 text-muted-foreground">
        <button
          onClick={() => isAuthenticated && likeMutation.mutate()}
          className={cn('flex items-center gap-1 text-xs transition-colors hover:text-red-500', likeStatus?.liked && 'text-red-500')}
        >
          <Heart className={cn('w-3.5 h-3.5', likeStatus?.liked && 'fill-current')} />
          <span>{post.likesCount}</span>
        </button>
        <Link href={`/post/${post.id}`} className="flex items-center gap-1 text-xs hover:text-primary transition-colors">
          <MessageCircle className="w-3.5 h-3.5" />
          <span>{post.commentsCount}</span>
        </Link>
        <span className="flex items-center gap-1 text-xs">
          <Repeat2 className="w-3.5 h-3.5" />
          <span>{post.repostsCount ?? 0}</span>
        </span>
        <span className="flex items-center gap-1 text-xs ml-auto">
          <Eye className="w-3.5 h-3.5" />
          <span>{post.viewsCount ?? 0}</span>
        </span>
      </div>
    </div>
  );
}

function RepostItem({ post }: { post: Post }) {
  const original = post.repostOf ?? post;
  const isQuote = !!post.content;
  const isReddit = !!original.redditPostId;

  return (
    <Link href={`/post/${post.id}`} className="block px-4 py-3 hover:bg-muted/30 transition-colors">
      {/* Label row */}
      <div className="flex items-center gap-1.5 text-xs mb-2">
        <Repeat2 className="w-3 h-3 text-green-500" />
        <span className="text-green-600 font-medium">{isQuote ? 'Alıntı Repost' : 'Repaylaşıldı'}</span>
        <span className="text-muted-foreground">· {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</span>
      </div>

      {/* User's own quote text */}
      {isQuote && post.content && (
        <p className="text-sm text-foreground/90 leading-relaxed mb-2.5 whitespace-pre-line font-medium">{post.content}</p>
      )}

      {/* User's own images on the quote */}
      {isQuote && post.imageUrls && post.imageUrls.length > 0 && (
        <div className={cn('grid gap-1 mb-2.5 rounded-xl overflow-hidden', post.imageUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2')}>
          {post.imageUrls.map((url, i) => (
            <a key={i} href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
              <img src={url} alt="" className="w-full h-auto object-contain max-h-60 hover:opacity-90 transition-opacity" />
            </a>
          ))}
        </div>
      )}

      {/* Embedded original — unique card style */}
      <div className={cn(
        'rounded-xl overflow-hidden border',
        isReddit ? 'border-orange-400/40' : 'border-primary/20',
      )}>
        {/* Accent top bar */}
        <div className={cn(
          'h-1 w-full',
          isReddit
            ? 'bg-gradient-to-r from-orange-500 via-orange-400 to-red-400'
            : 'bg-gradient-to-r from-primary via-primary/70 to-transparent',
        )} />

        <div className={cn(
          'px-3 py-2.5',
          isReddit ? 'bg-orange-500/5' : 'bg-primary/5',
        )}>
          {/* Source + author */}
          <div className="flex items-center gap-1.5 mb-1">
            {isReddit ? (
              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-500 uppercase tracking-wide">
                <RedditMiniIcon /> Reddit
              </span>
            ) : null}
            {original.user && (
              <Link href={`/${original.user.username}`} className="text-xs font-semibold hover:underline text-muted-foreground">
                @{original.user.username}
              </Link>
            )}
            {original.topic && !isReddit && (
              <span className="text-[10px] text-muted-foreground/70">· {original.topic.name}</span>
            )}
          </div>

          {original.title && (
            <Link href={`/post/${original.id}`} className="block font-semibold text-sm hover:text-primary transition-colors line-clamp-2 mb-0.5">
              {original.title}
            </Link>
          )}
          {original.content && (
            <p className="text-sm text-foreground/70 line-clamp-3 whitespace-pre-line leading-snug">{original.content}</p>
          )}

          {/* Original images */}
          {original.imageUrls && original.imageUrls.length > 0 && (
            <div className={cn('grid gap-1 mt-2 rounded-lg overflow-hidden', original.imageUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2')}>
              {original.imageUrls.slice(0, 4).map((url, i) => (
                <a key={i} href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                  <img src={url} alt="" className="w-full h-28 object-cover hover:opacity-90 transition-opacity" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

function RedditMiniIcon() {
  return (
    <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
  );
}

function ReplyItem({ comment }: { comment: any }) {
  const post = comment.post;
  return (
    <div className="px-4 py-3 hover:bg-muted/30 transition-colors">
      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1.5">
        <MessageCircle className="w-3 h-3" />
        <span>
          {post ? (
            <><span>Yanıt: </span>
            <Link href={`/post/${post.id}`} className="hover:underline font-medium">
              {post.title ?? post.content?.slice(0, 40) ?? 'Posta git →'}
            </Link></>
          ) : 'Yanıt'}
        </span>
        <span>· {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}</span>
      </div>
      {comment.content && (
        <p className="text-sm text-foreground/80 leading-relaxed line-clamp-3">{comment.content}</p>
      )}
      {comment.audioUrl && (
        <div className="flex items-center gap-1 mt-1 text-xs text-primary">
          <Mic className="w-3 h-3" /> Sesli yanıt
        </div>
      )}
    </div>
  );
}
