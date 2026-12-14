/**
 * FlipCard.tsx — Enhanced 3D flip card with collision pop, break/dissolve effect,
 * mismatch shake, and empty-slot persistence (cards do not shift/move!).
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  withDelay,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import type { CardData } from '../types';

interface FlipCardProps {
  card: CardData;
  size: number;
  cardBack: string;
  cardBackPattern: string;
  accent: string;
  onPress: (id: number) => void;
  disabled: boolean;
  index: number;
  /** Briefly flash this card (hint system) */
  hintFlash: boolean;
}

// Mini break particle that flies out when card dissolves
function BreakParticle({
  active,
  index,
  size,
}: {
  active: boolean;
  index: number;
  size: number;
}) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0);

  const angle = (Math.PI * 2 * index) / 4;
  const dist = size * 0.45;
  const tx = Math.cos(angle) * dist;
  const ty = Math.sin(angle) * dist;

  useEffect(() => {
    if (active) {
      x.value = 0;
      y.value = 0;
      opacity.value = 1;
      scale.value = 1;

      x.value = withTiming(tx, { duration: 400, easing: Easing.out(Easing.quad) });
      y.value = withTiming(ty, { duration: 400, easing: Easing.out(Easing.quad) });
      scale.value = withTiming(0, { duration: 400 });
      opacity.value = withTiming(0, { duration: 400 });
    }
  }, [active]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
    opacity: opacity.value,
  }));

  if (!active) return null;

  return (
    <Animated.Text style={[styles.breakParticle, style]}>
      {['✨', '💥', '⭐', '💫'][index % 4]}
    </Animated.Text>
  );
}

function FlipCard({
  card,
  size,
  cardBack,
  cardBackPattern,
  accent,
  onPress,
  disabled,
  index,
  hintFlash,
}: FlipCardProps) {
  const rot = useSharedValue(card.isMatched ? 180 : 0);
  const matchScale = useSharedValue(1);
  const matchOpacity = useSharedValue(1);
  const breakRotate = useSharedValue(0);
  const enterScale = useSharedValue(card.isMatched ? 1 : 0);
  const shakeX = useSharedValue(0);
  const hintOpacity = useSharedValue(0);
  const [particlesActive, setParticlesActive] = React.useState(false);

  const prevFlippedRef = useRef(card.isFlipped);
  const prevMatchedRef = useRef(card.isMatched);

  // Entrance animation for unmatched cards only
  useEffect(() => {
    if (!card.isMatched) {
      enterScale.value = withDelay(Math.min(index * 20, 350), withSpring(1, { damping: 14 }));
    }
    // already-matched cards start at enterScale 1 (set in initial value above)
  }, []);

  // 3D Flip & Match/Break Transition
  useEffect(() => {
    rot.value = withTiming(card.isFlipped || card.isMatched ? 180 : 0, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
    });

    // Detect new match: Pop → settle with green glow (card stays visible)
    if (card.isMatched && !prevMatchedRef.current) {
      // 1. Pop forward then settle back to normal size
      matchScale.value = withSequence(
        withSpring(1.18, { damping: 5, stiffness: 400 }),
        withSpring(1.0, { damping: 10, stiffness: 180 })
      );

      // Playful collision tilt then straighten
      breakRotate.value = withSequence(
        withTiming((index % 2 === 0 ? 1 : -1) * 10, { duration: 100 }),
        withTiming(0, { duration: 150 })
      );

      // Stay fully visible — no fade out
      matchOpacity.value = 1;

      // Trigger burst particles as celebration
      setTimeout(() => {
        setParticlesActive(true);
      }, 180);
    }

    // Detect mismatch: shake horizontally
    if (prevFlippedRef.current && !card.isFlipped && !card.isMatched) {
      shakeX.value = withSequence(
        withTiming(-5, { duration: 40 }),
        withTiming(5, { duration: 40 }),
        withTiming(-4, { duration: 40 }),
        withTiming(4, { duration: 40 }),
        withTiming(0, { duration: 40 })
      );
    }

    prevFlippedRef.current = card.isFlipped;
    prevMatchedRef.current = card.isMatched;
  }, [card.isFlipped, card.isMatched]);

  // Hint flash
  useEffect(() => {
    if (hintFlash) {
      hintOpacity.value = withSequence(
        withTiming(1, { duration: 120 }),
        withTiming(1, { duration: 1100 }),
        withTiming(0, { duration: 250 })
      );
    }
  }, [hintFlash]);

  const cardContainerStyle = useAnimatedStyle(() => ({
    opacity: matchOpacity.value,
    transform: [{ scale: matchScale.value }],
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 600 },
      { rotateY: `${interpolate(rot.value, [0, 180], [0, 180])}deg` },
      { translateX: shakeX.value },
    ],
    opacity: interpolate(rot.value, [0, 88], [1, 0]),
    backfaceVisibility: 'hidden' as const,
  }));

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 600 },
      { rotateY: `${interpolate(rot.value, [0, 180], [180, 360])}deg` },
      { rotateZ: `${breakRotate.value}deg` },
      { translateX: shakeX.value },
    ],
    opacity: interpolate(rot.value, [92, 180], [0, 1]),
    backfaceVisibility: 'hidden' as const,
  }));

  const wrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: enterScale.value }],
  }));

  const hintStyle = useAnimatedStyle(() => ({
    opacity: hintOpacity.value,
  }));

  const R = Math.max(8, size * 0.18);
  const FS = size * 0.44;

  return (
    <View style={[styles.slotContainer, { width: size, height: size }]}>
      {/* Empty slot — preserves grid space when card is not yet matched */}
      <View
        style={[
          styles.emptySlot,
          {
            width: size,
            height: size,
            borderRadius: R,
            borderColor: 'transparent',
          },
        ]}
      />

      {/* Break collision particles */}
      {particlesActive && (
        <View style={styles.particlesContainer} pointerEvents="none">
          {[0, 1, 2, 3].map((i) => (
            <BreakParticle key={i} index={i} active={particlesActive} size={size} />
          ))}
        </View>
      )}

      {/* Interactive Card */}
      <Animated.View
        pointerEvents={card.isMatched ? 'none' : 'auto'}
        style={[{ width: size, height: size }, cardContainerStyle]}
      >
        <Pressable
          onPress={() => onPress(card.id)}
          disabled={disabled || card.isFlipped || card.isMatched}
          style={{ width: size, height: size }}
        >
          <Animated.View style={[{ width: size, height: size }, wrapStyle]}>
            {/* Back face (face-down) */}
            <Animated.View
              style={[
                styles.face,
                {
                  width: size,
                  height: size,
                  borderRadius: R,
                  backgroundColor: cardBack,
                  borderColor: 'rgba(255,255,255,0.22)',
                },
                backStyle,
              ]}
            >
              <View style={styles.patternContainer}>
                <Text style={styles.patternEmoji}>{cardBackPattern}</Text>
              </View>

              {card.dimmed && !card.isFlipped && !card.isMatched && (
                <View style={styles.fogOverlay} />
              )}
            </Animated.View>

            {/* Front face (face-up with symbol) */}
            <Animated.View
              style={[
                styles.face,
                {
                  width: size,
                  height: size,
                  borderRadius: R,
                  backgroundColor: card.isMatched ? '#064E3B' : '#1E293B',
                  borderColor: card.isMatched ? '#34D399' : accent + '66',
                  borderWidth: card.isMatched ? 2 : 1,
                  shadowColor: card.isMatched ? '#34D399' : 'transparent',
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: card.isMatched ? 0.7 : 0,
                  shadowRadius: card.isMatched ? 8 : 0,
                },
                frontStyle,
              ]}
            >
              <Text style={{ fontSize: FS }}>{card.symbol}</Text>

              {/* Trap indicator */}
              {card.isTrap && !card.isMatched && (
                <View style={styles.trapBadge}>
                  <Text style={styles.trapIcon}>⚠️</Text>
                </View>
              )}
            </Animated.View>

            {/* Hint flash overlay */}
            <Animated.View
              style={[
                styles.hintGlow,
                { width: size, height: size, borderRadius: R, borderColor: '#FDE047' },
                hintStyle,
              ]}
            />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

export default React.memo(FlipCard);

const styles = StyleSheet.create({
  slotContainer: {
    margin: 3,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySlot: {
    position: 'absolute',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  particlesContainer: {
    position: 'absolute',
    width: 0,
    height: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  breakParticle: {
    position: 'absolute',
    fontSize: 14,
  },
  face: {
    position: 'absolute',
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  patternContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: '100%',
  },
  patternEmoji: {
    fontSize: 20,
    opacity: 0.35,
  },
  fogOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 8,
  },
  trapBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(239,68,68,0.3)',
    borderRadius: 8,
    paddingHorizontal: 3,
    paddingVertical: 1,
  },
  trapIcon: {
    fontSize: 8,
  },
  hintGlow: {
    position: 'absolute',
    borderWidth: 3,
    backgroundColor: 'rgba(253,224,71,0.2)',
    zIndex: 10,
  },
});
