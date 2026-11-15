/**
 * AchievementToast.tsx — Slide-in toast for achievement unlocks.
 *
 * Slides down from the top of the screen when `visible` becomes true,
 * auto-dismisses after 3 seconds, and slides back up on dismiss.
 */

import React, { useEffect } from 'react';
import { StyleSheet, View, Text, Pressable, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

// ── Types ───────────────────────────────────────────────────────────────────────

interface AchievementToastProps {
  visible: boolean;
  achievement: {
    id: string;
    name: string;
    description: string;
    icon: string;   // emoji
    reward: string; // e.g. "50 coins"
  } | null;
  onDismiss: () => void;
}

// ── Constants ───────────────────────────────────────────────────────────────────

const { width: SW } = Dimensions.get('window');
const TOAST_HEIGHT = 100;
const HIDDEN_Y = -(TOAST_HEIGHT + 60); // fully above screen
const VISIBLE_Y = 0;
const AUTO_DISMISS_MS = 3000;

// ── Component ───────────────────────────────────────────────────────────────────

export default function AchievementToast({
  visible,
  achievement,
  onDismiss,
}: AchievementToastProps) {
  const translateY = useSharedValue(HIDDEN_Y);

  // Show / hide based on `visible`
  useEffect(() => {
    if (visible && achievement) {
      // Slide down with spring overshoot
      translateY.value = withSpring(VISIBLE_Y, {
        damping: 14,
        stiffness: 180,
        mass: 0.8,
      });

      // Auto-dismiss after delay
      const timer = setTimeout(() => {
        dismiss();
      }, AUTO_DISMISS_MS);

      return () => clearTimeout(timer);
    } else {
      // Slide back up
      translateY.value = withTiming(HIDDEN_Y, {
        duration: 320,
        easing: Easing.in(Easing.cubic),
      });
    }
  }, [visible, achievement]);

  const dismiss = () => {
    translateY.value = withTiming(
      HIDDEN_Y,
      { duration: 320, easing: Easing.in(Easing.cubic) },
      (finished) => {
        if (finished) runOnJS(onDismiss)();
      }
    );
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!achievement) return null;

  return (
    <Animated.View style={[styles.container, animatedStyle]} pointerEvents="box-none">
      <Pressable onPress={dismiss} style={styles.pressable}>
        <LinearGradient
          colors={['#78350F', '#92400E']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {/* Top accent line */}
          <View style={styles.accentLine} />

          {/* Content row */}
          <View style={styles.row}>
            {/* Icon */}
            <View style={styles.iconWrapper}>
              <Text style={styles.icon}>{achievement.icon}</Text>
            </View>

            {/* Text block */}
            <View style={styles.textBlock}>
              <Text style={styles.header}>🏆 Achievement Unlocked!</Text>
              <Text style={styles.name}>{achievement.name}</Text>
              <Text style={styles.description} numberOfLines={1}>
                {achievement.description}
              </Text>
            </View>

            {/* Reward pill */}
            <View style={styles.rewardPill}>
              <Text style={styles.rewardText}>{achievement.reward}</Text>
            </View>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    paddingHorizontal: 12,
    paddingTop: 44, // safe area top offset
  },
  pressable: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 12,
  },
  gradient: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  accentLine: {
    height: 3,
    backgroundColor: '#FCD34D',
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  iconWrapper: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FCD34D',
  },
  icon: {
    fontSize: 28,
  },
  textBlock: {
    flex: 1,
  },
  header: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FCD34D',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  description: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  rewardPill: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#FCD34D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FCD34D',
  },
});
