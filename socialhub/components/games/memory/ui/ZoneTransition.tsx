/**
 * ZoneTransition.tsx — Full-screen zone reveal animation.
 *
 * Shows when the player enters a new zone for the first time.
 * Displays the zone name, theme emoji, and a brief narrative.
 * Auto-dismisses after 3 seconds or on tap.
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  withSpring,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

const { width: SW, height: SH } = Dimensions.get('window');

interface ZoneTransitionProps {
  visible: boolean;
  zoneName: string;
  theme: string;
  bgGradient: [string, string];
  accentColor: string;
  emoji: string;
  narrative: string | null;
  onDismiss: () => void;
}

export default function ZoneTransition({
  visible,
  zoneName,
  bgGradient,
  accentColor,
  emoji,
  narrative,
  onDismiss,
}: ZoneTransitionProps) {
  const opacity = useSharedValue(0);
  const slideY = useSharedValue(SH);
  const scale = useSharedValue(0.8);

  useEffect(() => {
    if (visible) {
      // Enter animation
      opacity.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) });
      slideY.value = withSpring(0, { damping: 18, stiffness: 200 });
      scale.value = withSpring(1, { damping: 12 });

      // Auto-dismiss after 3s
      const timeout = setTimeout(() => {
        dismiss();
      }, 3000);
      return () => clearTimeout(timeout);
    }
  }, [visible]);

  const dismiss = () => {
    opacity.value = withTiming(0, { duration: 300 });
    slideY.value = withTiming(SH, { duration: 300, easing: Easing.in(Easing.cubic) });
    setTimeout(() => runOnJS(onDismiss)(), 300);
  };

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: slideY.value }],
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!visible) return null;

  return (
    <Animated.View style={[styles.overlay, containerStyle]}>
      <Pressable style={styles.pressable} onPress={dismiss}>
        <LinearGradient
          colors={bgGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          <Animated.View style={[styles.content, contentStyle]}>
            {/* Floating emoji */}
            <Text style={styles.bigEmoji}>{emoji}</Text>

            {/* Zone badge */}
            <View style={[styles.zoneBadge, { borderColor: accentColor }]}>
              <Text style={[styles.zoneLabel, { color: accentColor }]}>
                NEW ZONE
              </Text>
            </View>

            {/* Zone name */}
            <Text style={styles.zoneName}>{zoneName}</Text>

            {/* Narrative */}
            {narrative && (
              <Text style={styles.narrative}>{narrative}</Text>
            )}

            <Text style={styles.tapHint}>Tap to continue</Text>
          </Animated.View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 200,
  },
  pressable: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  content: {
    alignItems: 'center',
    gap: 16,
  },
  bigEmoji: {
    fontSize: 72,
  },
  zoneBadge: {
    borderWidth: 2,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  zoneLabel: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
  },
  zoneName: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  narrative: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    fontStyle: 'italic',
    maxWidth: 280,
    lineHeight: 20,
  },
  tapHint: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    marginTop: 16,
  },
});
