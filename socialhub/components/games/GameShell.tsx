/**
 * GameShell.tsx — Universal Game Wrapper
 *
 * Renders on top of every game:
 * ┌─────────────────────────────────────┐
 * │  ← Title          ⏸  ⚙️  ✕         │  ← Top Bar (always visible)
 * ├─────────────────────────────────────┤
 * │                                     │
 * │         GAME CONTENT                │
 * │                                     │
 * └─────────────────────────────────────┘
 *
 * Pause Overlay (shown when paused):
 * ┌─────────────────────────────────────┐
 * │            ⏸ PAUSED                 │
 * │        [▶  Resume  ]                │
 * │        [🔄 Restart ]                │
 * │        [🚪 Exit    ]                │
 * └─────────────────────────────────────┘
 *
 * Props passed DOWN to children via context:
 *   isPaused  — boolean, game should freeze when true
 *   onPause   — call to pause
 *   onResume  — call to resume
 */

import React, {
  createContext, useContext, useState, useCallback, useRef,
} from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Dimensions, Animated, StatusBar, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

const { width: SW, height: SH } = Dimensions.get('window');
const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? 28 : 44;

// ─────────────────────────────────────────────────────────────
// Game Context — lets any child game know if it's paused
// ─────────────────────────────────────────────────────────────
interface GameContextValue {
  isPaused: boolean;
  onPause: () => void;
  onResume: () => void;
}

const GameContext = createContext<GameContextValue>({
  isPaused: false,
  onPause: () => { },
  onResume: () => { },
});

export const useGameShell = () => useContext(GameContext);

// ─────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────
interface GameShellProps {
  title: string;
  accentColor?: string;
  onExit: () => void;
  onRestart: () => void;
  children: React.ReactNode;
}

// ─────────────────────────────────────────────────────────────
// GameShell Component
// ─────────────────────────────────────────────────────────────
export default function GameShell({
  title,
  accentColor = '#7C3AED',
  onExit,
  onRestart,
  children,
}: GameShellProps) {
  const [isPaused, setIsPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const settingsAnim = useRef(new Animated.Value(0)).current;

  const showOverlay = (val: boolean) => {
    Animated.timing(overlayAnim, {
      toValue: val ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  };

  const openSettings = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowSettings(true);
    Animated.spring(settingsAnim, {
      toValue: 1,
      friction: 8,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, []);

  const closeSettings = useCallback(() => {
    Animated.timing(settingsAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setShowSettings(false));
  }, []);

  const handleSettingsRestart = useCallback(() => {
    closeSettings();
    setTimeout(() => {
      setIsPaused(false);
      onRestart();
    }, 200);
  }, [onRestart, closeSettings]);

  const handleSettingsExit = useCallback(() => {
    closeSettings();
    setTimeout(() => {
      setIsPaused(false);
      onExit();
    }, 200);
  }, [onExit, closeSettings]);

  const handlePause = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsPaused(true);
    showOverlay(true);
  }, []);

  const handleResume = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    showOverlay(false);
    setTimeout(() => setIsPaused(false), 220);
  }, []);

  const handleRestart = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    showOverlay(false);
    setTimeout(() => {
      setIsPaused(false);
      onRestart();
    }, 220);
  }, [onRestart]);

  const handleExit = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    showOverlay(false);
    setTimeout(() => {
      setIsPaused(false);
      onExit();
    }, 220);
  }, [onExit]);

  const overlayOpacity = overlayAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const overlayScale = overlayAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
  });

  const effectivePaused = isPaused || showSettings;

  return (
    <GameContext.Provider value={{ isPaused: effectivePaused, onPause: handlePause, onResume: handleResume }}>
      <View style={styles.root}>

        {/* ── Top Bar ─────────────────────────────────────── */}
        <View style={[styles.topBar, { paddingTop: STATUS_BAR_HEIGHT }]}>
          {/* Game title */}
          <View style={styles.titleWrap}>
            <View style={[styles.accentDot, { backgroundColor: accentColor, shadowColor: accentColor }]} />
            <Text style={styles.titleText} numberOfLines={1}>{title}</Text>
          </View>

          {/* Controls */}
          <View style={styles.controls}>
            {/* Pause */}
            <TouchableOpacity
              onPress={isPaused ? handleResume : handlePause}
              style={[styles.iconBtn, { borderColor: accentColor + '55', backgroundColor: accentColor + '18' }]}
              activeOpacity={0.75}
              hitSlop={8}
            >
              <Ionicons
                name={isPaused ? 'play' : 'pause'}
                size={18}
                color={accentColor}
              />
            </TouchableOpacity>

            {/* Settings / Gear */}
            <TouchableOpacity
              onPress={openSettings}
              style={[styles.iconBtn, { borderColor: '#94A3B855', backgroundColor: '#94A3B818' }]}
              activeOpacity={0.75}
              hitSlop={8}
            >
              <Ionicons name="settings-outline" size={18} color="#94A3B8" />
            </TouchableOpacity>

            {/* Exit */}
            <TouchableOpacity
              onPress={handleExit}
              style={[styles.iconBtn, { borderColor: '#EF444455', backgroundColor: '#EF444418' }]}
              activeOpacity={0.75}
              hitSlop={8}
            >
              <Ionicons name="close" size={20} color="#EF4444" />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Game Content ─────────────────────────────────── */}
        <View style={styles.content}>
          {children}
        </View>

        {/* ── Pause Overlay ────────────────────────────────── */}
        {isPaused && (
          <Animated.View
            style={[
              styles.overlay,
              { opacity: overlayOpacity },
            ]}
            pointerEvents="box-none"
          >
            <Animated.View
              style={[
                styles.pauseCard,
                { borderColor: accentColor, shadowColor: accentColor },
                { transform: [{ scale: overlayScale }] },
              ]}
            >
              {/* Pause icon */}
              <View style={[styles.pauseIconCircle, { borderColor: accentColor + '66', backgroundColor: accentColor + '18' }]}>
                <Ionicons name="pause" size={36} color={accentColor} />
              </View>

              <Text style={styles.pauseTitle}>PAUSED</Text>
              <Text style={styles.pauseSub}>{title}</Text>

              <View style={styles.pauseBtns}>

                {/* Resume */}
                <TouchableOpacity
                  style={[styles.pauseBtn, { backgroundColor: accentColor, shadowColor: accentColor }]}
                  onPress={handleResume}
                  activeOpacity={0.85}
                >
                  <Ionicons name="play" size={18} color="#FFFFFF" />
                  <Text style={styles.pauseBtnText}>Resume</Text>
                </TouchableOpacity>

                {/* Restart */}
                <TouchableOpacity
                  style={[styles.pauseBtnOutline, { borderColor: '#F59E0B88' }]}
                  onPress={handleRestart}
                  activeOpacity={0.85}
                >
                  <Ionicons name="reload" size={16} color="#F59E0B" />
                  <Text style={[styles.pauseBtnOutlineText, { color: '#F59E0B' }]}>Restart</Text>
                </TouchableOpacity>

                {/* Exit */}
                <TouchableOpacity
                  style={[styles.pauseBtnOutline, { borderColor: '#EF444488' }]}
                  onPress={handleExit}
                  activeOpacity={0.85}
                >
                  <Ionicons name="exit-outline" size={16} color="#EF4444" />
                  <Text style={[styles.pauseBtnOutlineText, { color: '#EF4444' }]}>Exit Game</Text>
                </TouchableOpacity>

              </View>
            </Animated.View>
          </Animated.View>
        )}

        {/* ── Settings Overlay ─────────────────────────────── */}
        {showSettings && (
          <Animated.View
            style={[styles.overlay, { opacity: settingsAnim }]}
          >
            <Animated.View
              style={[
                styles.pauseCard,
                { borderColor: '#94A3B8', shadowColor: '#7C3AED' },
                { transform: [{ scale: settingsAnim.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }] },
              ]}
            >
              {/* Gear icon */}
              <View style={[styles.pauseIconCircle, { borderColor: '#94A3B855', backgroundColor: '#94A3B812' }]}>
                <Ionicons name="settings" size={34} color="#94A3B8" />
              </View>

              <Text style={styles.pauseTitle}>SETTINGS</Text>
              <Text style={styles.pauseSub}>{title}</Text>

              <View style={styles.pauseBtns}>

                {/* Resume / Close settings */}
                <TouchableOpacity
                  style={[styles.pauseBtn, { backgroundColor: accentColor, shadowColor: accentColor }]}
                  onPress={closeSettings}
                  activeOpacity={0.85}
                >
                  <Ionicons name="play" size={18} color="#FFFFFF" />
                  <Text style={styles.pauseBtnText}>Resume Game</Text>
                </TouchableOpacity>

                {/* Replay / Restart */}
                <TouchableOpacity
                  style={[styles.pauseBtnOutline, { borderColor: '#F59E0B88' }]}
                  onPress={handleSettingsRestart}
                  activeOpacity={0.85}
                >
                  <Ionicons name="reload" size={16} color="#F59E0B" />
                  <Text style={[styles.pauseBtnOutlineText, { color: '#F59E0B' }]}>Replay</Text>
                </TouchableOpacity>

                {/* Stop / Exit */}
                <TouchableOpacity
                  style={[styles.pauseBtnOutline, { borderColor: '#EF444488' }]}
                  onPress={handleSettingsExit}
                  activeOpacity={0.85}
                >
                  <Ionicons name="stop-circle-outline" size={16} color="#EF4444" />
                  <Text style={[styles.pauseBtnOutlineText, { color: '#EF4444' }]}>Stop & Exit</Text>
                </TouchableOpacity>

              </View>
            </Animated.View>
          </Animated.View>
        )}

      </View>
    </GameContext.Provider>
  );
}

// ─────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#050714',
  },

  // ── Top Bar ───────────────────────────────────────────────
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: 'rgba(5,7,20,0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
    zIndex: 20,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 12,
  },
  accentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 4,
  },
  titleText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
    flexShrink: 1,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Game Content ──────────────────────────────────────────
  content: {
    flex: 1,
  },

  // ── Pause Overlay ─────────────────────────────────────────
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    padding: 24,
  },
  pauseCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#090D24',
    borderRadius: 28,
    borderWidth: 2,
    paddingVertical: 32,
    paddingHorizontal: 28,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 28,
    elevation: 20,
  },
  pauseIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  pauseTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 3,
    marginBottom: 4,
  },
  pauseSub: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
    marginBottom: 28,
  },
  pauseBtns: {
    width: '100%',
    gap: 12,
  },
  pauseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    borderRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 8,
  },
  pauseBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  pauseBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  pauseBtnOutlineText: {
    fontSize: 15,
    fontWeight: '800',
  },
});
