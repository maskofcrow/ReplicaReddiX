'use client';

import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/slices/auth.store';
import type { Notification } from '../types';

export function useNotifications() {
  const socketRef = useRef<Socket | null>(null);
  const { accessToken, isAuthenticated } = useAuthStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unseenCount, setUnseenCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;

    const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:3001';
    const socket = io(`${WS_URL}/notifications`, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('notification', (notif: Notification) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnseenCount((n) => n + 1);
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated, accessToken]);

  const markSeen = () => {
    socketRef.current?.emit('mark_seen');
    setUnseenCount(0);
  };

  return { notifications, unseenCount, markSeen };
}
