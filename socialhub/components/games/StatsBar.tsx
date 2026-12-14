import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text, Animated } from 'react-native';
import { useAppTheme } from '@/context/ThemeContext';

interface StatsBarProps {
  coins: number;
  streakCount: number;
  level: number;
  xp: number;
}

export default function StatsBar({ coins, streakCount, level, xp }: StatsBarProps) {
  const { colors, isDark } = useAppTheme();
  const coinPulse = useRef(new Animated.Value(1)).current;
  const xpWidth = useRef(new Animated.Value(0)).current;
  const xpProgress = Math.min(xp / 10000, 1);

  useEffect(() => {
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
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: isDark ? 'rgba(124,58,237,0.35)' : colors.border,
        },
      ]}
    >
      <View style={styles.statBox}>
        <Animated.Text style={[styles.emoji, { transform: [{ scale: coinPulse }] }]}>🪙</Animated.Text>
        <Text style={[styles.val, { color: colors.text }]}>{coins.toLocaleString()}</Text>
        <Text style={[styles.label, { color: colors.textMuted }]}>Coins</Text>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.statBox}>
        <Text style={styles.emoji}>🔥</Text>
        <Text style={[styles.val, { color: colors.text }]}>{streakCount}d</Text>
        <Text style={[styles.label, { color: colors.textMuted }]}>Streak</Text>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.statBox}>
        <Text style={styles.emoji}>⚡</Text>
        <Text style={[styles.val, { color: colors.text }]}>Lvl {level}</Text>
        <View style={[styles.xpTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0' }]}>
          <Animated.View style={[styles.xpFill, { width: xpBarWidth }]} />
        </View>
        <Text style={[styles.label, { color: colors.textMuted }]}>{xp.toLocaleString()} XP</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  statBox: { flex: 1, alignItems: 'center' },
  emoji: { fontSize: 22 },
  val: { fontSize: 17, fontWeight: '900', marginTop: 2 },
  label: { fontSize: 10, marginTop: 1, fontWeight: '600' },
  divider: { width: 1, height: 44 },
  xpTrack: {
    width: 54,
    height: 4,
    borderRadius: 2,
    marginTop: 5,
    overflow: 'hidden',
  },
  xpFill: { height: '100%', backgroundColor: '#F59E0B', borderRadius: 2 },
});
