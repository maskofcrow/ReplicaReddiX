'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Send } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { io, Socket } from 'socket.io-client';
import { messagesApi } from '../../../lib/api/endpoints';
import { useAuthStore } from '../../../store/slices/auth.store';
import type { Message, Conversation } from '../../../types';
import { cn } from '../../../lib/utils/cn';

export default function ChatPage() {
  const params = useParams<{ conversationId: string }>();
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [content, setContent] = useState('');
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const conversationId = params.conversationId;

  const { data: conversation } = useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: () =>
      messagesApi.listConversations().then((list) =>
        list.find((c) => c.id === conversationId),
      ),
    enabled: isAuthenticated,
  });

  const { data: messages, isLoading } = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => messagesApi.getMessages(conversationId),
    enabled: isAuthenticated && !!conversationId,
    refetchInterval: 5_000,
  });

  // Merge server messages + local optimistic messages
  const allMessages = mergeMessages(messages ?? [], localMessages);

  // Scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [allMessages.length]);

  // WebSocket connection
  useEffect(() => {
    if (!isAuthenticated) return;
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const socket = io('http://localhost:3001/messages', {
      auth: { token },
      transports: ['websocket'],
    });
    socketRef.current = socket;

    socket.on('new_message', (msg: Message) => {
      if (msg.conversationId === conversationId) {
        setLocalMessages((prev) => [...prev, msg]);
        queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
      }
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    });

    socket.on('message_sent', (msg: Message) => {
      queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
    });

    return () => { socket.disconnect(); };
  }, [isAuthenticated, conversationId]);

  // Mark seen
  useEffect(() => {
    if (conversationId && isAuthenticated) {
      messagesApi.markSeen(conversationId).catch(() => {});
    }
  }, [conversationId, isAuthenticated, allMessages.length]);

  const sendMutation = useMutation({
    mutationFn: (text: string) => messagesApi.send(conversationId, text),
    onMutate: (text) => {
      // Optimistic local message
      const optimistic: Message = {
        id: `opt-${Date.now()}`,
        conversationId,
        senderId: user!.id,
        content: text,
        sender: user as any,
        createdAt: new Date().toISOString(),
      };
      setLocalMessages((prev) => [...prev, optimistic]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setLocalMessages([]);
    },
    onError: () => {
      setLocalMessages((prev) => prev.filter((m) => !m.id.startsWith('opt-')));
    },
  });

  const handleSend = () => {
    const text = content.trim();
    if (!text) return;
    setContent('');
    sendMutation.mutate(text);

    // Also emit via WebSocket for real-time delivery to recipient
    socketRef.current?.emit('send_message', { conversationId, content: text });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center text-muted-foreground">
        Giriş yapman gerekiyor.
      </div>
    );
  }

  const other = conversation
    ? conversation.participant1Id === user?.id
      ? conversation.participant2
      : conversation.participant1
    : null;

  return (
    <div className="max-w-xl mx-auto flex flex-col h-[calc(100vh-64px)]">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-card sticky top-0 z-10">
        <Link href="/messages" className="p-1.5 rounded-full hover:bg-muted transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        {other && (
          <>
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold">
              {other.username?.[0]?.toUpperCase()}
            </div>
            <Link href={`/${other.username}`} className="font-semibold text-sm hover:underline">
              @{other.username}
            </Link>
          </>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {isLoading && (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : ''}`}>
                <div className="h-8 bg-muted rounded-2xl w-48" />
              </div>
            ))}
          </div>
        )}

        {allMessages.map((msg) => {
          const isMine = msg.senderId === user?.id;
          return (
            <div key={msg.id} className={cn('flex', isMine ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[75%] rounded-2xl px-3.5 py-2 text-sm',
                  isMine
                    ? 'bg-primary text-primary-foreground rounded-br-sm'
                    : 'bg-muted rounded-bl-sm',
                  msg.id.startsWith('opt-') && 'opacity-60',
                )}
              >
                <p className="whitespace-pre-line">{msg.content}</p>
                <p className={cn('text-[10px] mt-0.5', isMine ? 'text-primary-foreground/60 text-right' : 'text-muted-foreground')}>
                  {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                </p>
              </div>
            </div>
          );
        })}

        {allMessages.length === 0 && !isLoading && (
          <div className="text-center text-muted-foreground text-sm py-12">
            Henüz mesaj yok. Merhaba de!
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t px-4 py-3 bg-card flex items-end gap-2">
        <textarea
          ref={inputRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Mesaj yaz..."
          rows={1}
          className="flex-1 resize-none bg-muted rounded-2xl px-4 py-2.5 text-sm outline-none focus:ring-2 ring-primary/30 max-h-32 overflow-y-auto"
          style={{ minHeight: '42px' }}
        />
        <button
          onClick={handleSend}
          disabled={!content.trim() || sendMutation.isPending}
          className="p-2.5 rounded-full bg-primary text-primary-foreground disabled:opacity-40 hover:opacity-90 transition-opacity shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function mergeMessages(server: Message[], local: Message[]): Message[] {
  const ids = new Set(server.map((m) => m.id));
  const uniqueLocal = local.filter((m) => !ids.has(m.id));
  return [...server, ...uniqueLocal].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}
