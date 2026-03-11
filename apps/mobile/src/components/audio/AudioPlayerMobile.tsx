import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Audio } from 'expo-av';

interface Props {
  src: string;
  duration?: number;
}

export function AudioPlayerMobile({ src, duration }: Props) {
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);

  useEffect(() => {
    return () => {
      sound?.unloadAsync();
    };
  }, [sound]);

  const toggle = async () => {
    if (!sound) {
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: src },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded) {
            setPosition(Math.floor((status.positionMillis ?? 0) / 1000));
            if (status.didJustFinish) setPlaying(false);
          }
        },
      );
      setSound(newSound);
      setPlaying(true);
    } else if (playing) {
      await sound.pauseAsync();
      setPlaying(false);
    } else {
      await sound.playAsync();
      setPlaying(true);
    }
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.btn} onPress={toggle}>
        <Text style={styles.btnText}>{playing ? '⏸' : '▶'}</Text>
      </TouchableOpacity>
      <View style={styles.bar}>
        <View style={[styles.progress, { width: `${duration ? (position / duration) * 100 : 0}%` }]} />
      </View>
      <Text style={styles.time}>
        {fmt(position)} / {duration ? fmt(duration) : '--:--'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f5f3ff',
    borderRadius: 10,
    padding: 10,
  },
  btn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: '#fff', fontSize: 14 },
  bar: {
    flex: 1,
    height: 4,
    backgroundColor: '#ddd6fe',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progress: { height: '100%', backgroundColor: '#7c3aed' },
  time: { fontSize: 11, color: '#6b7280', minWidth: 70 },
});
