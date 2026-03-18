'use client';

import { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import { Play, Pause, SkipForward } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/slices/auth.store';
import { adsApi } from '../../lib/api/endpoints';

interface AudioPlayerProps {
  src: string;
  duration?: number;
}

const SKIP_AFTER = 5; // seconds before skip button appears

export function AudioPlayer({ src, duration }: AudioPlayerProps) {
  const { user } = useAuthStore();
  const isPremium = (user as any)?.isPremium ?? false;

  // Fetch a pre-roll ad (only for free users, only once per session per player)
  const { data: ad } = useQuery({
    queryKey: ['ad', 'preroll'],
    queryFn: () => adsApi.serve('feed'),
    staleTime: 10 * 60_000,
    enabled: !isPremium,
  });
  const prerollUrl = (!isPremium && ad?.audioUrl) ? ad.audioUrl : null;

  // Pre-roll state
  const [phase, setPhase] = useState<'idle' | 'preroll' | 'main'>('idle');
  const [prerollTime, setPrerollTime] = useState(0);
  const [prerollDuration, setPrerollDuration] = useState(0);
  const adAudioRef = useRef<HTMLAudioElement | null>(null);

  // Main player state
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

  const startMain = () => {
    setPhase('main');
    wsRef.current?.play();
  };

  const skipPreroll = () => {
    if (adAudioRef.current) {
      adAudioRef.current.pause();
      adAudioRef.current = null;
    }
    if (ad) adsApi.impression(ad.id).catch(() => {});
    startMain();
  };

  const handlePlay = () => {
    if (phase === 'main') {
      wsRef.current?.playPause();
      return;
    }
    if (prerollUrl && phase === 'idle') {
      // Play pre-roll first
      setPhase('preroll');
      setPrerollTime(0);
      const audio = new Audio(prerollUrl);
      adAudioRef.current = audio;
      if (ad) adsApi.impression(ad.id).catch(() => {});

      audio.addEventListener('loadedmetadata', () => setPrerollDuration(Math.floor(audio.duration)));
      audio.addEventListener('timeupdate', () => setPrerollTime(Math.floor(audio.currentTime)));
      audio.addEventListener('ended', startMain);
      audio.play().catch(startMain); // fallback if autoplay blocked
    } else {
      startMain();
    }
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const canSkip = prerollTime >= SKIP_AFTER;

  if (phase === 'preroll') {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
        <div className="w-9 h-9 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
          <Play className="w-4 h-4 text-amber-600 ml-0.5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-semibold text-amber-600 uppercase tracking-wide">Reklam</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {fmt(prerollTime)} / {prerollDuration ? fmt(prerollDuration) : '--:--'}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-amber-500/20 overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all"
              style={{ width: prerollDuration ? `${(prerollTime / prerollDuration) * 100}%` : '0%' }}
            />
          </div>
        </div>
        <button
          onClick={canSkip ? skipPreroll : undefined}
          disabled={!canSkip}
          className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed text-amber-600 hover:bg-amber-500/10"
          title={canSkip ? 'Reklamı geç' : `${SKIP_AFTER - prerollTime}s sonra geçilebilir`}
        >
          <SkipForward className="w-3.5 h-3.5" />
          {canSkip ? 'Geç' : `${SKIP_AFTER - prerollTime}s`}
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
      <button
        onClick={handlePlay}
        disabled={!ready}
        className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center disabled:opacity-40 hover:bg-primary/90 transition-colors shrink-0"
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
