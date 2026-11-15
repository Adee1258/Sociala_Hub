import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SW } = Dimensions.get('window');

/**
 * CyberBackground — Premium cyberpunk backdrop with:
 * - Deep navy-to-midnight base gradient
 * - Animated pulsing ambient orbs (cyan top-left, magenta bottom-right)
 * - Diagonal neon speed streaks in both colours
 * - Subtle grid overlay for depth
 */
export const CyberBackground: React.FC = () => {
  const cyanPulse = useRef(new Animated.Value(0.6)).current;
  const magentaPulse = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(cyanPulse, { toValue: 1, duration: 2800, useNativeDriver: true }),
        Animated.timing(cyanPulse, { toValue: 0.5, duration: 2800, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(magentaPulse, { toValue: 1, duration: 3200, useNativeDriver: true }),
        Animated.timing(magentaPulse, { toValue: 0.4, duration: 3200, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none">
      {/* ── Base deep-space gradient ── */}
      <LinearGradient
        colors={['#03050F', '#060A1E', '#080C22', '#050714']}
        locations={[0, 0.3, 0.7, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* ── Subtle dot-grid overlay for depth ── */}
      <View style={styles.gridOverlay} />

      {/* ── Animated Cyan ambient orb (top-left) ── */}
      <Animated.View
        style={[
          styles.orbCyan,
          { opacity: cyanPulse },
        ]}
      />

      {/* ── Animated Magenta ambient orb (bottom-right) ── */}
      <Animated.View
        style={[
          styles.orbMagenta,
          { opacity: magentaPulse },
        ]}
      />

      {/* ── Mid-screen purple bloom ── */}
      <View style={styles.orbPurple} />

      {/* ── Speed streaks container ── */}
      <View style={styles.streakContainer}>

        {/* Cyan streaks — top-left diagonal */}
        <View style={[styles.streak, { backgroundColor: 'rgba(0,229,255,0.30)', top: -30, left: -80, width: 300, height: 7, shadowColor: '#00E5FF', shadowRadius: 14, shadowOpacity: 0.9 }]} />
        <View style={[styles.streak, { backgroundColor: 'rgba(0,229,255,0.16)', top: 50, left: -60, width: 260, height: 3 }]} />
        <View style={[styles.streak, { backgroundColor: 'rgba(0,229,255,0.38)', top: 130, left: -100, width: 380, height: 10, shadowColor: '#00E5FF', shadowRadius: 18, shadowOpacity: 1 }]} />
        <View style={[styles.streak, { backgroundColor: 'rgba(0,229,255,0.12)', top: 220, left: -50, width: 220, height: 2 }]} />
        <View style={[styles.streak, { backgroundColor: 'rgba(0,229,255,0.22)', top: 310, left: -90, width: 290, height: 5, shadowColor: '#00E5FF', shadowRadius: 10, shadowOpacity: 0.7 }]} />

        {/* Magenta streaks — bottom-right diagonal */}
        <View style={[styles.streak, { backgroundColor: 'rgba(255,0,229,0.38)', bottom: 170, right: -80, width: 380, height: 10, shadowColor: '#FF00E5', shadowRadius: 18, shadowOpacity: 1 }]} />
        <View style={[styles.streak, { backgroundColor: 'rgba(255,0,229,0.22)', bottom: 90, right: -50, width: 300, height: 6, shadowColor: '#FF00E5', shadowRadius: 12, shadowOpacity: 0.8 }]} />
        <View style={[styles.streak, { backgroundColor: 'rgba(255,0,229,0.14)', bottom: 20, right: -30, width: 240, height: 3 }]} />
        <View style={[styles.streak, { backgroundColor: 'rgba(255,0,229,0.30)', bottom: -40, right: -60, width: 320, height: 7, shadowColor: '#FF00E5', shadowRadius: 14, shadowOpacity: 0.9 }]} />
        <View style={[styles.streak, { backgroundColor: 'rgba(255,0,229,0.10)', bottom: 260, right: -20, width: 200, height: 2 }]} />

        {/* Purple accent streak — center diagonal */}
        <View style={[styles.streak, { backgroundColor: 'rgba(124,58,237,0.20)', top: '45%', left: -40, width: SW + 80, height: 4 }]} />
      </View>

      {/* ── Corner vignette darkening ── */}
      <LinearGradient
        colors={['rgba(0,0,0,0.55)', 'transparent', 'transparent', 'rgba(0,0,0,0.55)']}
        locations={[0, 0.25, 0.75, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.03,
    backgroundColor: 'transparent',
    // A very subtle grid effect via repeated borders isn't possible in RN without SVG,
    // so we keep this as a minimal opacity layer for the dark noise feel.
  },

  orbCyan: {
    position: 'absolute',
    top: -120,
    left: -100,
    width: 380,
    height: 380,
    borderRadius: 190,
    backgroundColor: 'rgba(0,229,255,0.11)',
    shadowColor: '#00E5FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 60,
  },

  orbMagenta: {
    position: 'absolute',
    bottom: -120,
    right: -100,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(255,0,229,0.10)',
    shadowColor: '#FF00E5',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 60,
  },

  orbPurple: {
    position: 'absolute',
    top: '30%',
    alignSelf: 'center',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(100,50,200,0.07)',
  },

  streakContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },

  streak: {
    position: 'absolute',
    borderRadius: 8,
    transform: [{ rotate: '-32deg' }],
    elevation: 4,
  },
});
