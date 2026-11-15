/**
 * ComboIndicator.tsx — Arcade Style Hype Combo Banner.
 *
 * Inspired by top match & puzzle games (Candy Crush, Royal Match, Marvel Snap):
 * - Hype praise tiers: NICE! (2x), GREAT! (3x), SUPER! (4x), MEGA! (5x), ULTRA! (6x), LEGENDARY! (7x+)
 * - Expanding shockwave pulse ring on every match
 * - 3D metallic gradient pill with glowing dropshadow
 * - Starburst particle trail
 * - Combo streak decay meter
 * - Non-blocking pointerEvents="none"
 */

import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

interface ComboIndicatorProps {
  combo: number;
  accent: string;
}

interface TierInfo {
  title: string;
  gradient: [string, string, string];
  glowColor: string;
  borderColor: string;
  textColor: string;
}

function getTierInfo(combo: number): TierInfo {
  if (combo >= 7) {
    return {
      title: 'LEGENDARY!',
      gradient: ['#F59E0B', '#EF4444', '#7C3AED'],
      glowColor: '#F59E0B',
      borderColor: '#FDE047',
      textColor: '#FFFBEB',
    };
  }
  if (combo === 6) {
    return {
      title: 'ULTRA!',
      gradient: ['#EC4899', '#A855F7', '#6366F1'],
      glowColor: '#EC4899',
      borderColor: '#F472B6',
      textColor: '#FDF2F8',
    };
  }
  if (combo === 5) {
    return {
      title: 'MEGA!',
      gradient: ['#F97316', '#EA580C', '#DC2626'],
      glowColor: '#F97316',
      borderColor: '#FDBA74',
      textColor: '#FFF7ED',
    };
  }
  if (combo === 4) {
    return {
      title: 'SUPER!',
      gradient: ['#EAB308', '#CA8A04', '#A16207'],
      glowColor: '#EAB308',
      borderColor: '#FEF08A',
      textColor: '#FEFCE8',
    };
  }
  if (combo === 3) {
    return {
      title: 'GREAT!',
      gradient: ['#06B6D4', '#0284C7', '#0369A1'],
      glowColor: '#06B6D4',
      borderColor: '#67E8F9',
      textColor: '#ECFEFF',
    };
  }
  // combo === 2
  return {
    title: 'NICE!',
    gradient: ['#10B981', '#059669', '#047857'],
    glowColor: '#10B981',
    borderColor: '#6EE7B7',
    textColor: '#ECFDF5',
  };
}

// Particle spark shooting out
function StarSpark({ index, trigger }: { index: number; trigger: number }) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0);

  const angle = (Math.PI * 2 * index) / 6;
  const dist = 55 + Math.random() * 35;
  const tx = Math.cos(angle) * dist;
  const ty = Math.sin(angle) * dist - 15;

  useEffect(() => {
    if (trigger === 0) return;
    x.value = 0;
    y.value = 0;
    opacity.value = 1;
    scale.value = 1.2;

    x.value = withTiming(tx, { duration: 550, easing: Easing.out(Easing.quad) });
    y.value = withTiming(ty, { duration: 550, easing: Easing.out(Easing.quad) });
    scale.value = withTiming(0, { duration: 550 });
    opacity.value = withTiming(0, { duration: 550 });
  }, [trigger]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
    opacity: opacity.value,
  }));

  if (trigger === 0) return null;

  return (
    <Animated.Text style={[styles.starSpark, style]}>
      {['⭐', '✨', '⚡', '💥', '🌟', '💫'][index % 6]}
    </Animated.Text>
  );
}

export default function ComboIndicator({ combo, accent }: ComboIndicatorProps) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.2);
  const translateY = useSharedValue(0);
  const shockwaveScale = useSharedValue(0.4);
  const shockwaveOpacity = useSharedValue(0);
  const meterWidth = useSharedValue(1);

  const [trigger, setTrigger] = React.useState(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tier = getTierInfo(combo);

  useEffect(() => {
    if (combo >= 2) {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      cancelAnimation(opacity);
      cancelAnimation(scale);
      cancelAnimation(translateY);
      cancelAnimation(shockwaveScale);
      cancelAnimation(shockwaveOpacity);
      cancelAnimation(meterWidth);

      // Flash & spring punch
      opacity.value = 1;
      translateY.value = 0;
      scale.value = withSequence(
        withSpring(1.35, { damping: 5, stiffness: 450 }),
        withSpring(1.0, { damping: 9, stiffness: 300 })
      );

      // Expanding Shockwave ring
      shockwaveScale.value = 0.4;
      shockwaveOpacity.value = 1;
      shockwaveScale.value = withTiming(2.4, { duration: 500, easing: Easing.out(Easing.quad) });
      shockwaveOpacity.value = withTiming(0, { duration: 500 });

      // Streak timer depletion bar (2.5s)
      meterWidth.value = 1;
      meterWidth.value = withTiming(0, { duration: 2500, easing: Easing.linear });

      // Starburst sparks
      setTrigger(Date.now());

      // Float up and disappear after 1.8s
      timeoutRef.current = setTimeout(() => {
        translateY.value = withTiming(-30, { duration: 350 });
        opacity.value = withTiming(0, { duration: 350 });
      }, 1500);

      return () => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
      };
    } else {
      opacity.value = withTiming(0, { duration: 200 });
    }
  }, [combo]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  const shockwaveStyle = useAnimatedStyle(() => ({
    opacity: shockwaveOpacity.value,
    transform: [{ scale: shockwaveScale.value }],
  }));

  const meterStyle = useAnimatedStyle(() => ({
    width: `${meterWidth.value * 100}%` as `${number}%`,
  }));

  if (combo < 2) return null;

  return (
    <View style={styles.anchor} pointerEvents="none">
      {/* Shockwave expanding ring */}
      <Animated.View
        style={[
          styles.shockwaveRing,
          { borderColor: tier.glowColor },
          shockwaveStyle,
        ]}
      />

      {/* Sparks flying out */}
      <View style={styles.sparksOrigin}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <StarSpark key={i} index={i} trigger={trigger} />
        ))}
      </View>

      {/* Main Arcade Floating Banner */}
      <Animated.View style={[styles.bannerContainer, badgeStyle]}>
        <View
          style={[
            styles.bannerPlate,
            {
              borderColor: tier.borderColor,
              shadowColor: tier.glowColor,
            },
          ]}
        >
          <LinearGradient
            colors={tier.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.bannerGradient}
          >
            {/* Specular gloss top highlight */}
            <View style={styles.glossHighlight} />

            <View style={styles.textRow}>
              {/* Hype Title (e.g. MEGA! or LEGENDARY!) */}
              <Text style={[styles.hypeTitle, { color: tier.textColor }]}>
                {tier.title}
              </Text>

              {/* Multiplier Number */}
              <View style={styles.numberBadge}>
                <Text style={styles.multiplierText}>{combo}×</Text>
              </View>
            </View>

            {/* Sub-label COMBO */}
            <Text style={styles.subText}>COMBO STREAK</Text>

            {/* Streak Decay Meter */}
            <View style={styles.meterTrack}>
              <Animated.View style={[styles.meterFill, meterStyle]} />
            </View>
          </LinearGradient>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    top: '28%',
    alignSelf: 'center',
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shockwaveRing: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 3,
  },
  sparksOrigin: {
    position: 'absolute',
    width: 0,
    height: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starSpark: {
    position: 'absolute',
    fontSize: 16,
  },
  bannerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerPlate: {
    borderRadius: 22,
    borderWidth: 2.5,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.9,
    shadowRadius: 18,
    elevation: 16,
    overflow: 'hidden',
    transform: [{ rotate: '-3deg' }],
  },
  bannerGradient: {
    paddingHorizontal: 22,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 170,
  },
  glossHighlight: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  textRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hypeTitle: {
    fontSize: 22,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 1.5,
    textShadowColor: 'rgba(0, 0, 0, 0.65)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  numberBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  multiplierText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    fontStyle: 'italic',
  },
  subText: {
    fontSize: 9,
    fontWeight: '900',
    color: 'rgba(255, 255, 255, 0.85)',
    letterSpacing: 2,
    marginTop: 2,
    marginBottom: 4,
  },
  meterTrack: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
});
