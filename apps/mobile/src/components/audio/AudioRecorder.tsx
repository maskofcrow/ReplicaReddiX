import React, { useState, useRef, useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Audio } from 'expo-av';

interface AudioRecorderProps {
  onRecorded: (uri: string, durationSecs: number) => void;
  onClear: () => void;
  hasRecording: boolean;
}

export function AudioRecorder({ onRecorded, onClear, hasRecording }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      soundRef.current?.unloadAsync();
    };
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        setError('Mikrofon izni reddedildi');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );

      recordingRef.current = recording;
      durationRef.current = 0;
      setIsRecording(true);
      setDuration(0);

      timerRef.current = setInterval(() => {
        durationRef.current += 1;
        setDuration((d) => d + 1);
      }, 1000);
    } catch {
      setError('Kayıt başlatılamadı');
    }
  }, []);

  const stopRecording = useCallback(async () => {
    if (!recordingRef.current) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      setIsRecording(false);

      if (uri) {
        setPreviewUri(uri);
        onRecorded(uri, durationRef.current);
      }

      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    } catch {
      setError('Kayıt durdurulamadı');
    }
  }, [onRecorded]);

  const handleClear = useCallback(() => {
    soundRef.current?.unloadAsync();
    soundRef.current = null;
    setPreviewUri(null);
    setDuration(0);
    setIsPlaying(false);
    durationRef.current = 0;
    onClear();
  }, [onClear]);

  const togglePreview = useCallback(async () => {
    if (!previewUri) return;
    if (!soundRef.current) {
      const { sound } = await Audio.Sound.createAsync(
        { uri: previewUri },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded && status.didJustFinish) setIsPlaying(false);
        },
      );
      soundRef.current = sound;
      setIsPlaying(true);
    } else if (isPlaying) {
      await soundRef.current.pauseAsync();
      setIsPlaying(false);
    } else {
      await soundRef.current.playAsync();
      setIsPlaying(true);
    }
  }, [previewUri, isPlaying]);

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <View style={styles.container}>
      {error && <Text style={styles.error}>{error}</Text>}

      {!hasRecording ? (
        <View style={styles.row}>
          {!isRecording ? (
            <TouchableOpacity style={styles.recordBtn} onPress={startRecording}>
              <Text style={styles.recordBtnText}>🎙 Kayıt Başlat</Text>
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity style={[styles.recordBtn, styles.stopBtn]} onPress={stopRecording}>
                <Text style={styles.recordBtnText}>⏹ Durdur</Text>
              </TouchableOpacity>
              <Text style={styles.timer}>{fmt(duration)}</Text>
              <View style={styles.waveform}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <View key={i} style={[styles.bar, { height: 4 + (i % 3) * 6 }]} />
                ))}
              </View>
            </>
          )}
        </View>
      ) : (
        <View style={styles.row}>
          <TouchableOpacity style={styles.playBtn} onPress={togglePreview}>
            <Text style={styles.playBtnText}>{isPlaying ? '⏸' : '▶'}</Text>
          </TouchableOpacity>
          <View style={styles.info}>
            <Text style={styles.infoTitle}>Kayıt hazır</Text>
            <Text style={styles.infoSub}>{fmt(duration)}</Text>
          </View>
          <TouchableOpacity onPress={handleClear}>
            <Text style={styles.clearBtn}>🗑</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recordBtn: {
    backgroundColor: '#ef4444',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  stopBtn: { backgroundColor: '#dc2626' },
  recordBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  timer: { fontSize: 14, fontFamily: 'monospace', color: '#ef4444' },
  waveform: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  bar: { width: 3, backgroundColor: '#fca5a5', borderRadius: 2 },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnText: { fontSize: 14 },
  info: { flex: 1 },
  infoTitle: { fontSize: 13, fontWeight: '600' },
  infoSub: { fontSize: 11, color: '#6b7280' },
  clearBtn: { fontSize: 18 },
  error: { color: '#ef4444', fontSize: 12, marginBottom: 8 },
});
