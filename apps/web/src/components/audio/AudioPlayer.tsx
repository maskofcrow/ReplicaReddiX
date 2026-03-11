'use client';

import { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import { Play, Pause } from 'lucide-react';

interface AudioPlayerProps {
  src: string;
  duration?: number;
}

export function AudioPlayer({ src, duration }: AudioPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: '#a855f7',
      progressColor: '#7c3aed',
      height: 48,
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      url: src,
    });

    ws.on('ready', () => setReady(true));
    ws.on('timeupdate', (t) => setCurrentTime(Math.floor(t)));
    ws.on('play', () => setPlaying(true));
    ws.on('pause', () => setPlaying(false));
    ws.on('finish', () => setPlaying(false));

    wsRef.current = ws;
    return () => ws.destroy();
  }, [src]);

  const toggle = () => wsRef.current?.playPause();

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
      <button
        onClick={toggle}
        disabled={!ready}
        className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center disabled:opacity-40 hover:bg-primary/90 transition-colors"
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>

      <div className="flex-1" ref={containerRef} />

      <span className="text-xs text-muted-foreground tabular-nums">
        {ready ? fmt(currentTime) : duration ? fmt(duration) : '--:--'}
      </span>
    </div>
  );
}
