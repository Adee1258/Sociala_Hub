import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator, Animated } from 'react-native';

interface DailyRewardProps {
  claimed: boolean;
  claiming: boolean;
  onClaim: () => void;
}

export default function DailyReward({ claimed, claiming, onClaim }: DailyRewardProps) {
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

  const glowOpacity = shimmer.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.5, 1, 0.5] });

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={claimed || claiming}
      onPress={onClaim}
      style={styles.wrap}
    >
      <Animated.View style={[
        styles.banner,
        claimed ? styles.bannerClaimed : styles.bannerActive,
        !claimed && { opacity: glowOpacity },
      ]}>
        {/* Icon */}
        <View style={[styles.iconBox, claimed ? styles.iconBoxClaimed : styles.iconBoxActive]}>
          <Text style={styles.iconEmoji}>{claimed ? '✅' : '🎁'}</Text>
        </View>

        {/* Text */}
        <View style={styles.textCol}>
          <Text style={styles.title}>{claimed ? 'Daily Reward Claimed!' : "Claim Today's Bonus"}</Text>
          <Text style={styles.sub}>{claimed ? 'Come back tomorrow for more coins' : '+150 Coins  ·  +500 XP'}</Text>
        </View>

        {/* CTA */}
        {claiming ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Animated.View style={[styles.btn, { transform: [{ scale: claimed ? 1 : bounce }] }]}>
            <Text style={[styles.btnText, claimed && styles.btnTextClaimed]}>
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
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 20, padding: 16, borderWidth: 1.5,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 16, elevation: 8,
  },
  bannerActive: { backgroundColor: '#071A10', borderColor: '#10B98155', shadowColor: '#10B981' },
  bannerClaimed: { backgroundColor: '#0D1120', borderColor: 'rgba(255,255,255,0.08)', shadowColor: '#000' },

  iconBox: {
    width: 48, height: 48, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  iconBoxActive: { backgroundColor: 'rgba(16,185,129,0.2)', borderWidth: 1.5, borderColor: 'rgba(16,185,129,0.4)' },
  iconBoxClaimed: { backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  iconEmoji: { fontSize: 24 },

  textCol: { flex: 1 },
  title: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', marginBottom: 2 },
  sub: { fontSize: 12, color: '#475569', fontWeight: '500' },

  btn: {
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 14,
    backgroundColor: '#10B981',
    shadowColor: '#10B981', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.7, shadowRadius: 8, elevation: 6,
  },
  btnText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
  btnTextClaimed: { color: 'rgba(255,255,255,0.5)' },
});
