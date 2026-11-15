/**
 * PowerUpBar.tsx — AAA Casual Game Booster Tray.
 *
 * Replaces flat OS emojis with stylized 3D jewel orb boosters featuring
 * vector icons (@expo/vector-icons), glassy specular highlights, metallic glow
 * borders, remaining-use badges, and spring tactile feedback.
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

export type PowerUpType = 'freeze' | 'bomb' | 'reveal' | 'reshuffle';

export interface ActivePowerUp {
  type: PowerUpType;
  usesLeft: number;
}

interface PowerUpBarProps {
  powerUps: ActivePowerUp[];
  onUse: (type: PowerUpType) => void;
  disabled: boolean;
  accentColor: string;
}

interface BoosterConfig {
  label: string;
  gradient: [string, string, string];
  glowColor: string;
  borderColor: string;
  badgeBg: string;
  renderIcon: (color: string) => React.ReactNode;
}

const BOOSTER_CONFIGS: Record<PowerUpType, BoosterConfig> = {
  freeze: {
    label: 'FREEZE',
    gradient: ['#38BDF8', '#0284C7', '#082F49'],
    glowColor: '#38BDF8',
    borderColor: '#7DD3FC',
    badgeBg: '#0284C7',
    renderIcon: (color) => (
      <Ionicons name="snow" size={24} color={color} />
    ),
  },
  bomb: {
    label: 'BOMB',
    gradient: ['#FB923C', '#EA580C', '#431407'],
    glowColor: '#F97316',
    borderColor: '#FDBA74',
    badgeBg: '#EA580C',
    renderIcon: (color) => (
      <MaterialCommunityIcons name="bomb" size={26} color={color} />
    ),
  },
  reveal: {
    label: 'REVEAL',
    gradient: ['#C084FC', '#9333EA', '#2E1065'],
    glowColor: '#A855F7',
    borderColor: '#E9D5FF',
    badgeBg: '#9333EA',
    renderIcon: (color) => (
      <Ionicons name="eye" size={24} color={color} />
    ),
  },
  reshuffle: {
    label: 'SHUFFLE',
    gradient: ['#34D399', '#059669', '#022C22'],
    glowColor: '#10B981',
    borderColor: '#A7F3D0',
    badgeBg: '#059669',
    renderIcon: (color) => (
      <Ionicons name="shuffle" size={24} color={color} />
    ),
  },
};

function BoosterOrb({
  powerUp,
  onUse,
  disabled,
}: {
  powerUp: ActivePowerUp;
  onUse: (type: PowerUpType) => void;
  disabled: boolean;
}) {
  const config = BOOSTER_CONFIGS[powerUp.type];
  const scale = useSharedValue(1);
  const isDisabled = disabled || powerUp.usesLeft <= 0;

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = useCallback(() => {
    if (isDisabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    // Punchy 3D squash & spring bounce
    scale.value = withSequence(
      withTiming(0.82, { duration: 70 }),
      withSpring(1, { damping: 9, stiffness: 350 })
    );

    onUse(powerUp.type);
  }, [isDisabled, onUse, powerUp.type, scale]);

  return (
    <Animated.View style={[styles.orbItemWrap, animStyle]}>
      <TouchableOpacity
        onPress={handlePress}
        disabled={isDisabled}
        activeOpacity={0.88}
        style={styles.touchable}
      >
        {/* Outer 3D Glow Orb */}
        <View
          style={[
            styles.outerRing,
            {
              borderColor: config.borderColor,
              shadowColor: config.glowColor,
              opacity: isDisabled ? 0.35 : 1,
            },
          ]}
        >
          <LinearGradient
            colors={config.gradient}
            start={{ x: 0.1, y: 0.1 }}
            end={{ x: 0.9, y: 0.9 }}
            style={styles.orbGradient}
          >
            {/* 3D Glass Specular Highlight arc */}
            <View style={styles.specularHighlight} />

            {/* Central Crisp Vector Icon */}
            <View style={styles.iconContainer}>
              {config.renderIcon('#FFFFFF')}
            </View>

            {/* Uses Left Badge */}
            <View style={[styles.countBadge, { backgroundColor: config.badgeBg }]}>
              <Text style={styles.countText}>{powerUp.usesLeft}</Text>
            </View>
          </LinearGradient>
        </View>

        {/* Micro Skill Label */}
        <Text
          style={[
            styles.boosterLabel,
            { color: isDisabled ? '#64748B' : '#E2E8F0' },
          ]}
        >
          {config.label}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function PowerUpBar({
  powerUps,
  onUse,
  disabled,
}: PowerUpBarProps) {
  const visible = powerUps.filter((p) => p.usesLeft > 0);

  if (visible.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {visible.map((pu) => (
          <BoosterOrb
            key={pu.type}
            powerUp={pu}
            onUse={onUse}
            disabled={disabled}
          />
        ))}
      </View>
    </View>
  );
}

const ORB_SIZE = 52;

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  orbItemWrap: {
    alignItems: 'center',
  },
  touchable: {
    alignItems: 'center',
  },
  outerRing: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
    borderWidth: 2,
    padding: 2,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.65,
    shadowRadius: 8,
    elevation: 8,
    backgroundColor: '#0F172A',
  },
  orbGradient: {
    flex: 1,
    borderRadius: (ORB_SIZE - 4) / 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  specularHighlight: {
    position: 'absolute',
    top: 2,
    left: 7,
    right: 7,
    height: 14,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  countBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    zIndex: 5,
  },
  countText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  boosterLabel: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
    marginTop: 4,
    textTransform: 'uppercase',
  },
});
