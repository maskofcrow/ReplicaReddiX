'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { Bell, Heart, MessageCircle, UserPlus, Repeat2, AtSign, Lock } from 'lucide-react';
import Link from 'next/link';
import { notificationsApi } from '../../lib/api/endpoints';
import { useAuthStore } from '../../store/slices/auth.store';
import { cn } from '../../lib/utils/cn';

const typeConfig = {
  like: { icon: Heart, color: 'text-red-500', label: 'postunu beğendi' },
  comment: { icon: MessageCircle, color: 'text-blue-500', label: 'yorum yaptı' },
  follow: { icon: UserPlus, color: 'text-green-500', label: 'seni takip etmeye başladı' },
  mention: { icon: AtSign, color: 'text-purple-500', label: 'senden bahsetti' },
  new_post_in_topic: { icon: Bell, color: 'text-primary', label: 'takip ettiğin konuda yeni post' },
  repost: { icon: Repeat2, color: 'text-green-500', label: 'postunu repaylaştı' },
};

export default function NotificationsPage() {
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list({ limit: 50 }),
    enabled: isAuthenticated,
    refetchInterval: 15_000,
  });

  const markSeenMutation = useMutation({
    mutationFn: () => notificationsApi.markSeen(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center text-muted-foreground">
        <Lock className="w-8 h-8 mx-auto mb-3 opacity-30" />
        <p className="font-medium">Bildirimleri görmek için giriş yap</p>
      </div>
    );
  }

  const unread = notifications?.filter((n) => !n.seen).length ?? 0;

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Bell className="w-5 h-5" />
          Bildirimler
          {unread > 0 && (
            <span className="ml-1 px-2 py-0.5 bg-primary text-white rounded-full text-xs font-bold">
              {unread}
            </span>
          )}
        </h1>
        {unread > 0 && (
          <button
            onClick={() => markSeenMutation.mutate()}
            className="text-sm text-primary hover:underline"
          >
            Tümünü okundu işaretle
          </button>
        )}
      </div>

      <div className="rounded-xl border overflow-hidden">
        {isLoading && (
          <div className="divide-y">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4 flex gap-3 animate-pulse">
                <div className="w-9 h-9 rounded-full bg-muted shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && (!notifications || notifications.length === 0) && (
          <div className="p-12 text-center text-muted-foreground">
            <Bell className="w-7 h-7 mx-auto mb-2 opacity-25" />
            <p className="text-sm">Henüz bildirim yok.</p>
          </div>
        )}

        {notifications && notifications.length > 0 && (
          <div className="divide-y">
            {notifications.map((notif) => {
              const cfg = typeConfig[notif.type] ?? typeConfig.like;
              const Icon = cfg.icon;
              const entityLink =
                notif.entityType === 'post' && notif.entityId
                  ? `/post/${notif.entityId}`
                  : notif.type === 'follow' && notif.actor?.username
                  ? `/${notif.actor.username}`
                  : null;

              return (
                <div
                  key={notif.id}
                  className={cn(
                    'flex items-start gap-3 px-4 py-3.5 transition-colors',
                    !notif.seen ? 'bg-primary/5' : 'hover:bg-muted/30',
                  )}
                >
                  <div className={cn('mt-0.5 shrink-0 p-1.5 rounded-full bg-muted', cfg.color)}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">
                      {notif.actor && (
                        <Link
                          href={`/${notif.actor.username}`}
                          className="font-semibold hover:underline"
                        >
                          @{notif.actor.username}
                        </Link>
                      )}{' '}
                      <span className="text-muted-foreground">{cfg.label}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  {entityLink && (
                    <Link
                      href={entityLink}
                      className="text-xs text-primary hover:underline shrink-0 mt-1"
                    >
                      Görüntüle →
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
