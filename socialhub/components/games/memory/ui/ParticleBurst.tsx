/**
 * ParticleBurst.tsx — Confetti particle effect for win celebrations.
 *
 * Spawns themed particles that fly outward from center with physics:
 * initial velocity, gravity, rotation, and fade. Uses Reanimated shared
 * values for performant UI-thread animations.
 */

import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  Easing,
} from 'react-native-reanimated';

interface Particle {
  id: number;
  emoji: string;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  rotation: number;
  delay: number;
}

interface ParticleBurstProps {
  /** Trigger a new burst (change this value to fire) */
  trigger: number;
  count?: number;
  emojis?: string[];
  /** Screen dimensions for centering */
  width: number;
  height: number;
}

const DEFAULT_EMOJIS = ['🎉', '⭐', '✨', '🎊', '🌟', '💫', '🏆', '🪙'];

function generateParticles(
  count: number,
  emojis: string[],
  width: number,
  height: number
): Particle[] {
  const cx = width / 2;
  const cy = height / 2;
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const speed = 80 + Math.random() * 120;
    return {
      id: i,
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
      startX: cx + (Math.random() - 0.5) * 40,
      startY: cy + (Math.random() - 0.5) * 40,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed - 50, // initial upward bias
      rotation: (Math.random() - 0.5) * 720,
      delay: Math.random() * 200,
    };
  });
}

function ParticleItem({
  particle,
  trigger,
}: {
  particle: Particle;
  trigger: number;
}) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const rot = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (trigger === 0) return;

    // Reset
    x.value = 0;
    y.value = 0;
    rot.value = 0;
    opacity.value = 0;

    // Animate
    opacity.value = withDelay(
      particle.delay,
      withSequence(
        withTiming(1, { duration: 100 }),
        withTiming(1, { duration: 600 }),
        withTiming(0, { duration: 400, easing: Easing.in(Easing.ease) })
      )
    );
    x.value = withDelay(
      particle.delay,
      withTiming(particle.dx, { duration: 1000, easing: Easing.out(Easing.cubic) })
    );
    y.value = withDelay(
      particle.delay,
      withTiming(particle.dy + 200, { duration: 1000, easing: Easing.in(Easing.quad) })
    );
    rot.value = withDelay(
      particle.delay,
      withTiming(particle.rotation, { duration: 1000 })
    );
  }, [trigger]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${rot.value}deg` },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.particle,
        { left: particle.startX, top: particle.startY },
        style,
      ]}
    >
      <Animated.Text style={styles.emoji}>{particle.emoji}</Animated.Text>
    </Animated.View>
  );
}

export default function ParticleBurst({
  trigger,
  count = 24,
  emojis = DEFAULT_EMOJIS,
  width,
  height,
}: ParticleBurstProps) {
  const particles = React.useMemo(
    () => generateParticles(count, emojis, width, height),
    [trigger, count, width, height]
  );

  if (trigger === 0) return null;

  return (
    <View style={[styles.container, { width, height }]} pointerEvents="none">
      {particles.map((p) => (
        <ParticleItem key={`${trigger}-${p.id}`} particle={p} trigger={trigger} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 100,
  },
  particle: {
    position: 'absolute',
  },
  emoji: {
    fontSize: 20,
  },
});
