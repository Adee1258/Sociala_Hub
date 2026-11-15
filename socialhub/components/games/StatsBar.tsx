import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text, Animated } from 'react-native';

interface StatsBarProps {
  coins: number;
  streakCount: number;
  level: number;
  xp: number;
}

export default function StatsBar({ coins, streakCount, level, xp }: StatsBarProps) {
  const coinPulse = useRef(new Animated.Value(1)).current;
  const xpWidth = useRef(new Animated.Value(0)).current;
  const xpProgress = Math.min(xp / 10000, 1);

  useEffect(() => {
    // Coin pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(coinPulse, { toValue: 1.12, duration: 900, useNativeDriver: true }),
        Animated.timing(coinPulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    Animated.timing(xpWidth, {
      toValue: xpProgress,
      duration: 800,
      useNativeDriver: false,
    }).start();
  }, [xpProgress]);

  const xpBarWidth = xpWidth.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={styles.card}>
      {/* Coins */}
      <View style={styles.statBox}>
        <Animated.Text style={[styles.emoji, { transform: [{ scale: coinPulse }] }]}>🪙</Animated.Text>
        <Text style={styles.val}>{coins.toLocaleString()}</Text>
        <Text style={styles.label}>Coins</Text>
      </View>

      <View style={styles.divider} />

      {/* Streak */}
      <View style={styles.statBox}>
        <Text style={styles.emoji}>🔥</Text>
        <Text style={styles.val}>{streakCount}d</Text>
        <Text style={styles.label}>Streak</Text>
      </View>

      <View style={styles.divider} />

      {/* Level + XP bar */}
      <View style={styles.statBox}>
        <Text style={styles.emoji}>⚡</Text>
        <Text style={styles.val}>Lvl {level}</Text>
        <View style={styles.xpTrack}>
          <Animated.View style={[styles.xpFill, { width: xpBarWidth }]} />
        </View>
        <Text style={styles.label}>{xp.toLocaleString()} XP</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#0D1120',
    borderRadius: 20, padding: 18,
    alignItems: 'center', marginBottom: 16,
    borderWidth: 1.5, borderColor: 'rgba(124,58,237,0.35)',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 8,
  },
  statBox: { flex: 1, alignItems: 'center' },
  emoji: { fontSize: 22 },
  val: { fontSize: 17, fontWeight: '900', color: '#FFFFFF', marginTop: 2 },
  label: { fontSize: 10, color: '#475569', marginTop: 1, fontWeight: '600' },
  divider: { width: 1, height: 44, backgroundColor: 'rgba(255,255,255,0.08)' },
  xpTrack: {
    width: 54, height: 4, backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2, marginTop: 5, overflow: 'hidden',
  },
  xpFill: { height: '100%', backgroundColor: '#F59E0B', borderRadius: 2 },
});
