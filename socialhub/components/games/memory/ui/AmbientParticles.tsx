/**
 * AmbientParticles.tsx — Slow-floating background particles for atmosphere.
 *
 * Renders themed floating emojis (stars in space, bubbles in ocean, etc.)
 * that drift upward gently. Uses Reanimated for UI-thread performance.
 * Particle count is capped for performance.
 */

import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import type { CardTheme } from '../types';

interface AmbientParticlesProps {
  theme: CardTheme;
  count?: number;
}

const THEME_EMOJIS: Record<CardTheme, string[]> = {
  space: ['⭐', '✨', '🌟', '💫'],
  ocean: ['🫧', '💧', '🐚', '🐠'],
  forest: ['🍃', '🍂', '🦋', '🌿'],
  desert: ['🏜️', '☀️', '🦂', '🌵'],
  cyberpunk: ['⚡', '💡', '🔋', '✨'],
  mystic: ['✨', '🔮', '⭐', '💫'],
  ai_generated: ['✨', '⭐', '💫', '🌟'],
};

interface Particle {
  id: number;
  emoji: string;
  x: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
}

function generateParticles(
  theme: CardTheme,
  count: number
): Particle[] {
  const emojis = THEME_EMOJIS[theme] ?? THEME_EMOJIS.ai_generated;
  const width = 300; // approximate container width
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    emoji: emojis[Math.floor(Math.random() * emojis.length)],
    x: Math.random() * width,
    size: 8 + Math.random() * 14,
    duration: 8000 + Math.random() * 6000,
    delay: Math.random() * 4000,
    drift: (Math.random() - 0.5) * 40,
  }));
}

function FloatingParticle({ particle }: { particle: Particle }) {
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withRepeat(
      withSequence(
        withTiming(-300, { duration: particle.duration, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 0 })
      ),
      -1,
      false
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: particle.delay }),
        withTiming(0.4, { duration: 1000 }),
        withTiming(0.4, { duration: particle.duration - 3000 }),
        withTiming(0, { duration: 2000 })
      ),
      -1,
      false
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: particle.drift * Math.sin(translateY.value * 0.01) },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[styles.particle, { left: particle.x }, style]}>
      <Animated.Text style={{ fontSize: particle.size }}>{particle.emoji}</Animated.Text>
    </Animated.View>
  );
}

export default function AmbientParticles({ theme, count = 12 }: AmbientParticlesProps) {
  const particles = useMemo(() => generateParticles(theme, count), [theme, count]);

  return (
    <View style={styles.container} pointerEvents="none">
      {particles.map((p) => (
        <FloatingParticle key={p.id} particle={p} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    zIndex: 0,
  },
  particle: {
    position: 'absolute',
    bottom: -30,
  },
});
