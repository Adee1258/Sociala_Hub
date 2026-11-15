/**
 * LevelNode.tsx — High-fidelity level node on the serpentine map.
 *
 * Renders node state: current pulsing ring, locked, boss crown,
 * star rating (1-3), and tap animations.
 */

import React, { useEffect } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { getZoneInfoForLevel } from '../LevelGenerator';

interface LevelNodeProps {
  level: number;
  unlocked: boolean;
  isCurrent: boolean;
  stars: 0 | 1 | 2 | 3;
  onPress: (level: number) => void;
  /** Horizontal offset for serpentine layout (0 = left, 1 = right) */
  sideOffset: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function LevelNode({
  level,
  unlocked,
  isCurrent,
  stars,
  onPress,
  sideOffset,
}: LevelNodeProps) {
  const zoneInfo = getZoneInfoForLevel(level);
  const isBoss = level % 10 === 0;

  // Pulsing ring for current level
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.7);

  useEffect(() => {
    if (isCurrent) {
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.28, { duration: 750 }),
          withTiming(1, { duration: 750 })
        ),
        -1,
        false
      );
      ringOpacity.value = withRepeat(
        withSequence(
          withTiming(0.1, { duration: 750 }),
          withTiming(0.7, { duration: 750 })
        ),
        -1,
        false
      );
    }
  }, [isCurrent]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));

  const handlePress = () => {
    if (!unlocked) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress(level);
  };

  const accent = zoneInfo.accentColor;
  // Dynamic offset: oscillate nicely between left & right
  const offsetX = (sideOffset - 0.5) * 110;

  return (
    <View style={[styles.wrapper, { transform: [{ translateX: offsetX }] }]}>
      {/* Pulsing glow ring for current level */}
      {isCurrent && (
        <Animated.View
          style={[
            styles.pulseRing,
            { borderColor: accent, shadowColor: accent },
            ringStyle,
          ]}
        />
      )}

      {/* Play Now banner above current node */}
      {isCurrent && (
        <View style={[styles.playNowTag, { backgroundColor: accent }]}>
          <Text style={styles.playNowText}>PLAY</Text>
        </View>
      )}

      <AnimatedPressable
        onPress={handlePress}
        style={[
          styles.node,
          {
            backgroundColor: unlocked ? zoneInfo.bgGradient[0] : '#1E293B',
            borderColor: isCurrent ? accent : unlocked ? accent + '77' : 'rgba(255,255,255,0.1)',
            borderWidth: isBoss ? 3 : 2,
            shadowColor: unlocked ? accent : '#000',
          },
          isBoss && styles.bossNode,
          !unlocked && styles.lockedNode,
        ]}
      >
        {/* Boss crown */}
        {isBoss && unlocked && (
          <Text style={styles.bossCrown}>👑</Text>
        )}

        {/* Lock icon or Level number */}
        {!unlocked ? (
          <Text style={styles.lockIcon}>🔒</Text>
        ) : (
          <>
            <Text style={[styles.levelNum, { color: isCurrent ? '#FFF' : '#E2E8F0' }]}>
              {level}
            </Text>
            {isBoss && <Text style={styles.bossLabel}>BOSS</Text>}
          </>
        )}

        {/* Star Rating */}
        {unlocked && (
          <View style={styles.starsRow}>
            {[1, 2, 3].map((s) => (
              <Text
                key={s}
                style={[
                  styles.star,
                  { color: s <= stars ? '#FDE047' : 'rgba(255,255,255,0.2)' },
                ]}
              >
                ★
              </Text>
            ))}
          </View>
        )}
      </AnimatedPressable>
    </View>
  );
}

const NODE_SIZE = 62;

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    marginVertical: 12,
  },
  pulseRing: {
    position: 'absolute',
    width: NODE_SIZE + 20,
    height: NODE_SIZE + 20,
    borderRadius: (NODE_SIZE + 20) / 2,
    borderWidth: 2.5,
    top: -10,
    left: -10,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  playNowTag: {
    position: 'absolute',
    top: -16,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    zIndex: 10,
  },
  playNowText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  node: {
    width: NODE_SIZE,
    height: NODE_SIZE,
    borderRadius: NODE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  bossNode: {
    width: NODE_SIZE + 10,
    height: NODE_SIZE + 10,
    borderRadius: (NODE_SIZE + 10) / 2,
    borderColor: '#F59E0B',
  },
  lockedNode: {
    opacity: 0.45,
  },
  bossCrown: {
    position: 'absolute',
    top: -12,
    fontSize: 16,
  },
  lockIcon: {
    fontSize: 18,
    opacity: 0.6,
  },
  levelNum: {
    fontSize: 19,
    fontWeight: '900',
  },
  bossLabel: {
    fontSize: 7,
    fontWeight: '900',
    color: '#FBBF24',
    letterSpacing: 0.5,
  },
  starsRow: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: -6,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 4,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  star: {
    fontSize: 10,
    marginHorizontal: 0.5,
  },
});
