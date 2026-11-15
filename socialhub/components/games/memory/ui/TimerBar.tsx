/**
 * TimerBar.tsx — MEGA upgrade: thick pill-shaped animated gradient timer bar
 * with glass-morphism background, pulsing urgency animation, glow effect,
 * blinking clock icon, and large centered timer number.
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

interface TimerBarProps {
  timeLeft: number;
  total: number;
  accent: string;
}

export default function TimerBar({ timeLeft, total, accent }: TimerBarProps) {
  const pct = total > 0 ? timeLeft / total : 0;
  const urgent = timeLeft <= 10;

  // Width animated value (0 → 1)
  const width = useSharedValue(1);
  // Container pulse scale for urgency
  const pulseScale = useSharedValue(1);
  // Flash alpha for red flash (0=accent end, 1=dark-red)
  const flashProgress = useSharedValue(0);
  // Clock icon opacity blink
  const clockOpacity = useSharedValue(1);

  useEffect(() => {
    width.value = withTiming(pct, { duration: 850, easing: Easing.linear });
  }, [pct]);

  useEffect(() => {
    if (urgent) {
      // Pulse the entire container
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.03, { duration: 300, easing: Easing.out(Easing.quad) }),
          withTiming(0.97, { duration: 300, easing: Easing.in(Easing.quad) })
        ),
        -1,
        true
      );
      // Flash the bar between red tones
      flashProgress.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 220 }),
          withTiming(0, { duration: 220 })
        ),
        -1,
        false
      );
      // Blink clock icon
      clockOpacity.value = withRepeat(
        withSequence(
          withTiming(0.2, { duration: 350 }),
          withTiming(1, { duration: 350 })
        ),
        -1,
        false
      );
    } else {
      pulseScale.value = withTiming(1, { duration: 300 });
      flashProgress.value = withTiming(0, { duration: 300 });
      clockOpacity.value = withTiming(1, { duration: 300 });
    }
  }, [urgent]);

  // Animated fill width
  const fillStyle = useAnimatedStyle(() => ({
    width: `${width.value * 100}%` as `${number}%`,
  }));

  // Container pulse
  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  // Flash bar color overlay
  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashProgress.value * 0.6,
  }));

  // Clock blink
  const clockStyle = useAnimatedStyle(() => ({
    opacity: clockOpacity.value,
  }));

  // Determine gradient colors based on percentage
  const gradientColors: [string, string, string] = pct > 0.5
    ? [accent, accent + 'CC', accent + '88']
    : pct > 0.25
    ? ['#F59E0B', '#EA580C', '#DC2626']
    : ['#EF4444', '#DC2626', '#991B1B'];

  // Glow color
  const glowColor = pct > 0.5 ? accent : pct > 0.25 ? '#F59E0B' : '#EF4444';

  return (
    <Animated.View style={[styles.container, containerStyle]}>
      {/* Glass-morphism dark background */}
      <View style={[styles.glassBg, { shadowColor: glowColor }]}>
        {/* Header row: clock + timer number */}
        <View style={styles.headerRow}>
          <Animated.Text style={[styles.clockIcon, clockStyle, urgent && styles.clockUrgent]}>
            {urgent ? '⚠️' : '⏱️'}
          </Animated.Text>
          <Text style={[styles.timerNumber, urgent && styles.timerNumberUrgent]}>
            {timeLeft}s
          </Text>
        </View>

        {/* Pill-shaped track */}
        <View style={styles.track}>
          {/* Animated fill with gradient */}
          <Animated.View style={[styles.fillWrapper, fillStyle]}>
            <LinearGradient
              colors={gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.fillGradient}
            />
            {/* Flash overlay when urgent */}
            {urgent && (
              <Animated.View style={[styles.flashOverlay, flashStyle]} />
            )}
          </Animated.View>

          {/* Shimmer line */}
          <View style={styles.shimmerLine} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  glassBg: {
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 6,
  },
  clockIcon: {
    fontSize: 16,
  },
  clockUrgent: {
    // color is handled by emoji; just marks the style
  },
  timerNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: '#F1F5F9',
    letterSpacing: 1,
  },
  timerNumberUrgent: {
    color: '#EF4444',
  },
  track: {
    height: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 999,
    overflow: 'hidden',
    position: 'relative',
  },
  fillWrapper: {
    height: '100%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  fillGradient: {
    flex: 1,
    borderRadius: 999,
  },
  flashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#7F1D1D',
  },
  shimmerLine: {
    position: 'absolute',
    top: 2,
    left: 8,
    right: 8,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 1,
  },
});
