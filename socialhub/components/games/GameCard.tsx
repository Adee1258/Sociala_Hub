import React, { useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Animated } from 'react-native';
import { useAppTheme } from '@/context/ThemeContext';

interface GameCardProps {
  icon: string;
  iconBg: string;
  title: string;
  description: string;
  maxReward: string;
  onPress: () => void;
  accentColor?: string;
}

export default function GameCard({
  icon,
  iconBg,
  title,
  description,
  maxReward,
  onPress,
  accentColor = '#7C3AED',
}: GameCardProps) {
  const { colors, isDark } = useAppTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const handleIn = () =>
    Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
  const handleOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 6 }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: isDark ? accentColor + '33' : colors.border,
          },
        ]}
        onPress={onPress}
        onPressIn={handleIn}
        onPressOut={handleOut}
        activeOpacity={1}
      >
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: isDark ? iconBg : accentColor + '15',
              borderColor: accentColor + '44',
            },
          ]}
        >
          <Text style={styles.icon}>{icon}</Text>
        </View>

        <View style={styles.info}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.desc, { color: colors.textMuted }]}>{description}</Text>
          <View style={styles.rewardRow}>
            <Text style={[styles.reward, { color: accentColor }]}>🪙 Up to +{maxReward} Coins</Text>
          </View>
        </View>

        <View style={[styles.playBtn, { backgroundColor: accentColor }]}>
          <Text style={styles.playBtnText}>▶</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1.5,
    marginBottom: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1.5,
  },
  icon: { fontSize: 28 },
  info: { flex: 1, marginRight: 10 },
  title: { fontSize: 16, fontWeight: '800', marginBottom: 2 },
  desc: { fontSize: 12, fontWeight: '500', marginBottom: 5 },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  reward: { fontSize: 11, fontWeight: '800' },
  playBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  playBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', marginLeft: 2 },
});
