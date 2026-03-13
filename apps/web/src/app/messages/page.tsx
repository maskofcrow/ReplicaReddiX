'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { MessageSquare, Lock } from 'lucide-react';
import { messagesApi } from '../../lib/api/endpoints';
import { useAuthStore } from '../../store/slices/auth.store';
import type { Conversation } from '../../types';

export default function MessagesPage() {
  const { isAuthenticated, user } = useAuthStore();

  const { data: conversations, isLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => messagesApi.listConversations(),
    enabled: isAuthenticated,
    refetchInterval: 10_000,
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center text-muted-foreground">
        <Lock className="w-8 h-8 mx-auto mb-3 opacity-30" />
        <p className="font-medium">Mesajlarını görmek için giriş yap</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-5 flex items-center gap-2">
        <MessageSquare className="w-5 h-5" />
        Mesajlar
      </h1>

      <div className="rounded-xl border overflow-hidden">
        {isLoading && (
          <div className="divide-y">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 flex gap-3 animate-pulse">
                <div className="w-10 h-10 rounded-full bg-muted shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 bg-muted rounded w-1/4" />
                  <div className="h-3 bg-muted rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && (!conversations || conversations.length === 0) && (
          <div className="p-12 text-center text-muted-foreground">
            <MessageSquare className="w-7 h-7 mx-auto mb-2 opacity-25" />
            <p className="text-sm">Henüz mesajın yok.</p>
            <p className="text-xs mt-1">Profil sayfalarından DM gönderebilirsin.</p>
          </div>
        )}

        {conversations && conversations.length > 0 && (
          <div className="divide-y">
            {conversations.map((conv) => (
              <ConversationRow key={conv.id} conv={conv} myId={user!.id} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ConversationRow({ conv, myId }: { conv: Conversation; myId: string }) {
  const other = conv.participant1Id === myId ? conv.participant2 : conv.participant1;

  return (
    <Link
      href={`/messages/${conv.id}`}
      className="flex items-center gap-3 px-4 py-3.5 hover:bg-muted/40 transition-colors"
    >
      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold shrink-0">
        {other?.username?.[0]?.toUpperCase() ?? '?'}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-sm">@{other?.username}</span>
          {conv.lastMessageAt && (
            <span className="text-xs text-muted-foreground shrink-0">
              {formatDistanceToNow(new Date(conv.lastMessageAt), { addSuffix: true })}
            </span>
          )}
        </div>
        {conv.lastMessage && (
          <p className="text-sm text-muted-foreground truncate mt-0.5">{conv.lastMessage}</p>
        )}
      </div>
    </Link>
  );
}
