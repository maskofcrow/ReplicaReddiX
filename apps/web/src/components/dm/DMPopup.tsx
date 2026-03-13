'use client';

import { useState, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X, Send, MessageSquare, Minus } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { io, Socket } from 'socket.io-client';
import { messagesApi } from '../../lib/api/endpoints';
import { useAuthStore } from '../../store/slices/auth.store';
import type { User, Message } from '../../types';
import { cn } from '../../lib/utils/cn';

interface DMPopupProps {
  recipient: User;
  onClose: () => void;
}

export function DMPopup({ recipient, onClose }: DMPopupProps) {
  const { user, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const [content, setContent] = useState('');
  const [minimized, setMinimized] = useState(false);
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Get or create conversation
  const { data: conversation } = useQuery({
    queryKey: ['dm-conversation', recipient.id],
    queryFn: () => messagesApi.getOrCreate(recipient.id),
    enabled: isAuthenticated,
  });

  const { data: messages } = useQuery({
    queryKey: ['dm-messages', conversation?.id],
    queryFn: () => messagesApi.getMessages(conversation!.id),
    enabled: !!conversation?.id,
    refetchInterval: 5_000,
  });

  const allMessages = mergeMessages(messages ?? [], localMessages);

  useEffect(() => {
    if (!minimized) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [allMessages.length, minimized]);

  // WebSocket
  useEffect(() => {
    if (!isAuthenticated || !conversation?.id) return;
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const socket = io('http://localhost:3001/messages', {
      auth: { token },
      transports: ['websocket'],
    });
    socketRef.current = socket;

    socket.on('new_message', (msg: Message) => {
      if (msg.conversationId === conversation.id) {
        setLocalMessages((prev) => [...prev, msg]);
        queryClient.invalidateQueries({ queryKey: ['dm-messages', conversation.id] });
      }
    });

    return () => { socket.disconnect(); };
  }, [isAuthenticated, conversation?.id]);

  // Mark seen on open
  useEffect(() => {
    if (conversation?.id && !minimized) {
      messagesApi.markSeen(conversation.id).catch(() => {});
    }
  }, [conversation?.id, minimized]);

  const sendMutation = useMutation({
    mutationFn: (text: string) => messagesApi.send(conversation!.id, text),
    onMutate: (text) => {
      const optimistic: Message = {
        id: `opt-${Date.now()}`,
        conversationId: conversation!.id,
        senderId: user!.id,
        content: text,
        sender: user as any,
        createdAt: new Date().toISOString(),
      };
      setLocalMessages((prev) => [...prev, optimistic]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dm-messages', conversation?.id] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setLocalMessages([]);
    },
    onError: () => {
      setLocalMessages((prev) => prev.filter((m) => !m.id.startsWith('opt-')));
    },
  });

  const handleSend = () => {
    const text = content.trim();
    if (!text || !conversation) return;
    setContent('');
    sendMutation.mutate(text);
    socketRef.current?.emit('send_message', { conversationId: conversation.id, content: text });
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 shadow-2xl rounded-2xl border bg-card flex flex-col overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center gap-2.5 px-4 py-3 bg-card border-b cursor-pointer select-none"
        onClick={() => setMinimized((v) => !v)}
      >
        <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold shrink-0">
          {recipient.username[0].toUpperCase()}
        </div>
        <span className="font-semibold text-sm flex-1">@{recipient.username}</span>
        <button
          onClick={(e) => { e.stopPropagation(); setMinimized((v) => !v); }}
          className="p-1 rounded-full hover:bg-muted transition-colors text-muted-foreground"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          className="p-1 rounded-full hover:bg-muted transition-colors text-muted-foreground"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages */}
      {!minimized && (
        <>
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 max-h-72 min-h-[180px]">
            {!conversation && (
              <div className="text-center text-xs text-muted-foreground py-4">Yükleniyor...</div>
            )}
            {conversation && allMessages.length === 0 && (
              <div className="text-center text-xs text-muted-foreground py-6">
                <MessageSquare className="w-5 h-5 mx-auto mb-1 opacity-30" />
                Merhaba de!
              </div>
            )}
            {allMessages.map((msg) => {
              const isMine = msg.senderId === user?.id;
              return (
                <div key={msg.id} className={cn('flex', isMine ? 'justify-end' : 'justify-start')}>
                  <div
                    className={cn(
                      'max-w-[80%] rounded-2xl px-3 py-1.5 text-sm',
                      isMine
                        ? 'bg-primary text-primary-foreground rounded-br-sm'
                        : 'bg-muted rounded-bl-sm',
                      msg.id.startsWith('opt-') && 'opacity-60',
                    )}
                  >
                    <p className="whitespace-pre-line">{msg.content}</p>
                    <p className={cn('text-[9px] mt-0.5', isMine ? 'text-primary-foreground/60 text-right' : 'text-muted-foreground')}>
                      {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="border-t px-3 py-2 flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
              }}
              placeholder="Mesaj yaz..."
              rows={1}
              className="flex-1 resize-none bg-muted rounded-xl px-3 py-1.5 text-sm outline-none focus:ring-2 ring-primary/30 max-h-20 overflow-y-auto"
              style={{ minHeight: '34px' }}
            />
            <button
              onClick={handleSend}
              disabled={!content.trim() || sendMutation.isPending || !conversation}
              className="p-2 rounded-full bg-primary text-primary-foreground disabled:opacity-40 hover:opacity-90 transition-opacity shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </>
      )}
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
