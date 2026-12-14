import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator, Animated } from 'react-native';
import { useAppTheme } from '@/context/ThemeContext';

interface DailyRewardProps {
  claimed: boolean;
  claiming: boolean;
  onClaim: () => void;
}

export default function DailyReward({ claimed, claiming, onClaim }: DailyRewardProps) {
  const { colors, isDark } = useAppTheme();
  const bounce = useRef(new Animated.Value(1)).current;
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!claimed) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(bounce, { toValue: 1.06, duration: 700, useNativeDriver: true }),
          Animated.timing(bounce, { toValue: 1, duration: 700, useNativeDriver: true }),
        ])
      ).start();
      Animated.loop(
        Animated.timing(shimmer, { toValue: 1, duration: 2000, useNativeDriver: false })
      ).start();
    }
  }, [claimed]);

  const glowOpacity = shimmer.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.85, 1, 0.85] });

  const bannerBg = claimed
    ? colors.card
    : isDark
      ? '#071A10'
      : '#ECFDF5';
  const bannerBorder = claimed
    ? colors.border
    : isDark
      ? 'rgba(16,185,129,0.35)'
      : '#A7F3D0';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={claimed || claiming}
      onPress={onClaim}
      style={styles.wrap}
    >
      <Animated.View
        style={[
          styles.banner,
          { backgroundColor: bannerBg, borderColor: bannerBorder },
          !claimed && { opacity: glowOpacity },
        ]}
      >
        <View
          style={[
            styles.iconBox,
            claimed
              ? { backgroundColor: colors.cardMuted, borderWidth: 1, borderColor: colors.border }
              : {
                  backgroundColor: isDark ? 'rgba(16,185,129,0.2)' : '#D1FAE5',
                  borderWidth: 1.5,
                  borderColor: 'rgba(16,185,129,0.4)',
                },
          ]}
        >
          <Text style={styles.iconEmoji}>{claimed ? '✅' : '🎁'}</Text>
        </View>

        <View style={styles.textCol}>
          <Text style={[styles.title, { color: colors.text }]}>
            {claimed ? 'Daily Reward Claimed!' : "Claim Today's Bonus"}
          </Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            {claimed ? 'Come back tomorrow for more coins' : '+150 Coins  ·  +500 XP'}
          </Text>
        </View>

        {claiming ? (
          <ActivityIndicator color="#10B981" />
        ) : (
          <Animated.View
            style={[
              styles.btn,
              claimed && { backgroundColor: isDark ? '#1E293B' : '#E2E8F0', elevation: 0 },
              { transform: [{ scale: claimed ? 1 : bounce }] },
            ]}
          >
            <Text style={[styles.btnText, claimed && { color: colors.textSecondary }]}>
              {claimed ? '✓ Done' : 'Claim'}
            </Text>
          </Animated.View>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 20 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  iconEmoji: { fontSize: 24 },
  textCol: { flex: 1, marginRight: 10 },
  title: { fontSize: 15, fontWeight: '800', marginBottom: 2 },
  sub: { fontSize: 12, fontWeight: '500' },
  btn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: '#10B981',
    elevation: 2,
  },
  btnText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
});
