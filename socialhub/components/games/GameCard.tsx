import React, { useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Animated } from 'react-native';

interface GameCardProps {
  icon: string;
  iconBg: string;
  title: string;
  description: string;
  maxReward: string;
  onPress: () => void;
  accentColor?: string;
  playersOnline?: number;
}

export default function GameCard({
  icon, iconBg, title, description, maxReward, onPress,
  accentColor = '#7C3AED', playersOnline,
}: GameCardProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handleIn = () => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
  const handleOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 6 }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[styles.card, { borderColor: accentColor + '33' }]}
        onPress={onPress}
        onPressIn={handleIn}
        onPressOut={handleOut}
        activeOpacity={1}
      >
        {/* Icon */}
        <View style={[styles.iconBox, { backgroundColor: iconBg, borderColor: accentColor + '44', shadowColor: accentColor }]}>
          <Text style={styles.icon}>{icon}</Text>
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.desc}>{description}</Text>
          <View style={styles.rewardRow}>
            <Text style={[styles.reward, { color: accentColor }]}>🪙 Up to +{maxReward} Coins</Text>
            {playersOnline !== undefined && (
              <View style={[styles.liveTag, { backgroundColor: accentColor + '22', borderColor: accentColor + '44' }]}>
                <View style={[styles.liveDot, { backgroundColor: accentColor }]} />
                <Text style={[styles.liveText, { color: accentColor }]}>{playersOnline} playing</Text>
              </View>
            )}
          </View>
        </View>

        {/* Play button */}
        <View style={[styles.playBtn, { backgroundColor: accentColor, shadowColor: accentColor }]}>
          <Text style={styles.playBtnText}>▶</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#0D1120',
    borderRadius: 20, padding: 14,
    borderWidth: 1.5, marginBottom: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 6,
  },
  iconBox: {
    width: 56, height: 56, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 14, borderWidth: 1.5,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.7, shadowRadius: 10, elevation: 6,
  },
  icon: { fontSize: 28 },
  info: { flex: 1 },
  title: { fontSize: 16, fontWeight: '800', color: '#FFFFFF', marginBottom: 2 },
  desc: { fontSize: 12, color: '#475569', fontWeight: '500', marginBottom: 5 },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  reward: { fontSize: 11, fontWeight: '800' },
  liveTag: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 10, borderWidth: 1, paddingHorizontal: 7, paddingVertical: 2,
  },
  liveDot: { width: 5, height: 5, borderRadius: 3 },
  liveText: { fontSize: 10, fontWeight: '800' },
  playBtn: {
    width: 40, height: 40, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.7, shadowRadius: 8, elevation: 6,
  },
  playBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', marginLeft: 2 },
});
