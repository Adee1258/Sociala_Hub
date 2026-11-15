/**
 * TapSpeed.tsx — Premium Neon Tap Speed Frenzy
 *
 * 4 Game Modes:
 * - Classic   : 10s, tap as fast as possible
 * - Survival  : Timer drains, each tap adds time
 * - Precision : Hit the moving target button
 * - Challenge : Tap LEFT or RIGHT button alternately
 *
 * Features:
 * - Combo streak fire effect
 * - Color-shifting button (speed-based)
 * - Particle ripple on each tap
 * - Personal best tracker
 * - Rank system (Slow → Average → Fast → Lightning → GODSPEED)
 * - Neon dark UI with speed-o-meter ring
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Dimensions, Animated, ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGameShell } from './GameShell';
import {
  TapGameMode, TAP_MODE_META, getTapRank, GAME_REWARDS,
} from './constants';

const { width: SW, height: SH } = Dimensions.get('window');
const BTN_SIZE = 100;

interface TapSpeedProps {
  onReward: (gameName: string, coins: number, xp: number, score?: number) => void;
}

type Screen = 'mode_select' | 'countdown' | 'playing' | 'result';

// ─────────────────────────────────────────────────────────────
// Ripple particle
// ─────────────────────────────────────────────────────────────
interface Ripple { id: number; x: number; y: number; }

const RippleEffect = ({ ripples }: { ripples: Ripple[] }) => (
  <>
    {ripples.map(r => {
      const scale = useRef(new Animated.Value(0)).current;
      const opacity = useRef(new Animated.Value(0.7)).current;
      useEffect(() => {
        Animated.parallel([
          Animated.timing(scale, { toValue: 3, duration: 500, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0, duration: 500, useNativeDriver: true }),
        ]).start();
      }, []);
      return (
        <Animated.View
          key={r.id}
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: r.x - 30, top: r.y - 30,
            width: 60, height: 60, borderRadius: 30,
            backgroundColor: '#00E5FF',
            opacity, transform: [{ scale }],
          }}
        />
      );
    })}
  </>
);

// ─────────────────────────────────────────────────────────────
// Speed-o-meter ring
// ─────────────────────────────────────────────────────────────
const SpeedRing = ({ taps, maxTaps, color }: { taps: number; maxTaps: number; color: string }) => {
  const size = 160;
  const pct = Math.min(taps / maxTaps, 1);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, { toValue: pct, duration: 300, useNativeDriver: false }).start();
  }, [pct]);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2,
        borderWidth: 10, borderColor: 'rgba(255,255,255,0.07)',
      }} />
      <View style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2,
        borderWidth: 10, borderColor: color,
        borderTopColor: pct > 0.5 ? color : 'transparent',
        borderRightColor: pct > 0.25 ? color : 'transparent',
        borderBottomColor: pct > 0.75 ? color : 'transparent',
        borderLeftColor: pct > 0 ? color : 'transparent',
        transform: [{ rotate: '-90deg' }],
        shadowColor: color, shadowRadius: 14, shadowOpacity: 0.9,
      }} />
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: 36, fontWeight: '900', color: '#FFFFFF' }}>{taps}</Text>
        <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '700' }}>TAPS</Text>
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────
export default function TapSpeed({ onReward }: TapSpeedProps) {
  const { isPaused } = useGameShell();
  const [screen, setScreen] = useState<Screen>('mode_select');
  const [mode, setMode] = useState<TapGameMode>('classic');
  const [taps, setTaps] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [countdown, setCountdown] = useState(3);
  const [combo, setCombo] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [btnPos, setBtnPos] = useState({ x: SW / 2 - BTN_SIZE / 2, y: 160 });
  const [activeBtn, setActiveBtn] = useState<'left' | 'right'>('left');
  const [lastCorrect, setLastCorrect] = useState(true);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tapsRef = useRef(0);
  const comboRef = useRef(0);
  const rippleIdRef = useRef(0);

  // ── Mode color ─────────────────────────────────────────────
  const modeColor = TAP_MODE_META[mode].color;

  // ── Button color shifts with speed ─────────────────────────
  const getButtonColor = (t: number) => {
    if (t >= 70) return '#F59E0B';   // gold — GODSPEED
    if (t >= 50) return '#8B5CF6';   // purple — lightning
    if (t >= 30) return '#3B82F6';   // blue — fast
    if (t >= 15) return '#10B981';   // green — average
    return '#00E5FF';                 // cyan — start
  };

  const btnColor = getButtonColor(taps);

  // ── Countdown then start ───────────────────────────────────
  const startCountdown = useCallback(() => {
    setScreen('countdown');
    setCountdown(3);
    let c = 3;
    countdownRef.current = setInterval(() => {
      c--;
      setCountdown(c);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (c <= 0) {
        clearInterval(countdownRef.current!);
        beginGame();
      }
    }, 900);
  }, [mode]);

  // ── Begin game ─────────────────────────────────────────────
  const beginGame = useCallback(() => {
    tapsRef.current = 0;
    comboRef.current = 0;
    setTaps(0); setCombo(0); setRipples([]);
    const initTime = mode === 'survival' ? 5 : 10;
    setTimeLeft(initTime);
    setActiveBtn('left');
    setLastCorrect(true);
    if (mode === 'precision') movePrecisionTarget();
    setScreen('playing');

    timerRef.current = setInterval(() => {
      if (isPaused) return;   // freeze when paused
      setTimeLeft(prev => {
        const next = mode === 'survival'
          ? parseFloat((prev - 0.1).toFixed(1))
          : prev - 1;
        if (next <= 0) {
          clearInterval(timerRef.current!);
          finishGame();
          return 0;
        }
        return next;
      });
    }, mode === 'survival' ? 100 : 1000);
  }, [mode]);

  // ── Move precision target ──────────────────────────────────
  const movePrecisionTarget = () => {
    const margin = 40;
    const x = margin + Math.random() * (SW - BTN_SIZE - margin * 2);
    const y = 60 + Math.random() * 220;
    setBtnPos({ x, y });
  };

  // ── Tap handlers ───────────────────────────────────────────
  const handleTap = useCallback((x = SW / 2, y = SH / 2) => {
    if (screen !== 'playing' || isPaused) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    tapsRef.current++;
    setTaps(tapsRef.current);

    // Combo
    comboRef.current++;
    setCombo(comboRef.current);

    // Ripple
    const id = rippleIdRef.current++;
    setRipples(prev => [...prev.slice(-6), { id, x, y }]);

    // Survival: add time per tap
    if (mode === 'survival') {
      setTimeLeft(prev => Math.min(prev + 0.4, 10));
    }
    // Precision: move target after each tap
    if (mode === 'precision') {
      movePrecisionTarget();
    }
  }, [screen, mode]);

  const handleChallengeTap = (side: 'left' | 'right') => {
    if (screen !== 'playing') return;
    if (side === activeBtn) {
      handleTap();
      setActiveBtn(side === 'left' ? 'right' : 'left');
      setLastCorrect(true);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      comboRef.current = 0;
      setCombo(0);
      setLastCorrect(false);
    }
  };

  // ── Finish game ────────────────────────────────────────────
  const finishGame = useCallback(() => {
    clearInterval(timerRef.current!);
    const finalTaps = tapsRef.current;
    if (finalTaps > bestScore) setBestScore(finalTaps);

    const { rank } = getTapRank(finalTaps);
    const coins = Math.min(finalTaps * GAME_REWARDS.tapSpeed.coinsPerTap, GAME_REWARDS.tapSpeed.maxCoins);
    const xp = Math.min(finalTaps * GAME_REWARDS.tapSpeed.xpPerTap, GAME_REWARDS.tapSpeed.maxXp ?? 800);
    onReward('Tap Speed Frenzy', coins, xp, finalTaps);
    setScreen('result');
  }, [bestScore, onReward]);

  // Cleanup
  useEffect(() => () => {
    clearInterval(timerRef.current!);
    clearInterval(countdownRef.current!);
  }, []);

  // ─────────────────────────────────────────────────────────
  // Screen: Mode Select
  // ─────────────────────────────────────────────────────────
  if (screen === 'mode_select') {
    return (
      <LinearGradient colors={['#060A1E', '#0D1120', '#060A1E']} style={styles.root}>
        <ScrollView contentContainerStyle={styles.selectScroll} showsVerticalScrollIndicator={false}>
          <Text style={styles.pageTitle}>⚡ Tap Speed Frenzy</Text>
          <Text style={styles.pageSub}>Choose your mode and test your reflexes</Text>

          {(Object.keys(TAP_MODE_META) as TapGameMode[]).map(m => {
            const meta = TAP_MODE_META[m];
            const active = mode === m;
            return (
              <TouchableOpacity
                key={m}
                onPress={() => setMode(m)}
                activeOpacity={0.8}
                style={[styles.modeCard, active && { borderColor: meta.color, backgroundColor: meta.color + '18' }]}
              >
                <View style={[styles.modeIconWrap, { backgroundColor: meta.color + '22' }]}>
                  <Text style={styles.modeEmoji}>{meta.emoji}</Text>
                </View>
                <View style={styles.modeInfo}>
                  <Text style={[styles.modeLabel, active && { color: meta.color }]}>{meta.label}</Text>
                  <Text style={styles.modeDesc}>{meta.description}</Text>
                </View>
                {active && <Ionicons name="checkmark-circle" size={22} color={meta.color} />}
              </TouchableOpacity>
            );
          })}

          {bestScore > 0 && (
            <View style={styles.bestBadge}>
              <Text style={styles.bestText}>🏆 Personal Best: {bestScore} taps</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.startBtn, { backgroundColor: modeColor }]}
            onPress={startCountdown}
            activeOpacity={0.85}
          >
            <Text style={styles.startBtnText}>Start  →</Text>
          </TouchableOpacity>
        </ScrollView>
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────────────
  // Screen: Countdown
  // ─────────────────────────────────────────────────────────
  if (screen === 'countdown') {
    return (
      <LinearGradient colors={['#060A1E', '#0D1120', '#060A1E']} style={styles.root}>
        <View style={styles.countdownWrap}>
          <Text style={styles.countdownMode}>{TAP_MODE_META[mode].emoji} {TAP_MODE_META[mode].label}</Text>
          <Animated.Text style={[styles.countdownNum, { color: modeColor }]}>
            {countdown > 0 ? countdown : 'GO!'}
          </Animated.Text>
          <Text style={styles.countdownSub}>Get ready...</Text>
        </View>
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────────────
  // Screen: Result
  // ─────────────────────────────────────────────────────────
  if (screen === 'result') {
    const rank = getTapRank(taps);
    const coins = Math.min(taps * GAME_REWARDS.tapSpeed.coinsPerTap, GAME_REWARDS.tapSpeed.maxCoins);
    const xp = Math.min(taps * GAME_REWARDS.tapSpeed.xpPerTap, GAME_REWARDS.tapSpeed.maxXp ?? 800);
    const isNewBest = taps >= bestScore && taps > 0;

    return (
      <LinearGradient colors={['#060A1E', '#0D1120', '#060A1E']} style={styles.root}>
        <ScrollView contentContainerStyle={styles.resultScroll}>
          {isNewBest && (
            <View style={styles.newBestBanner}>
              <Text style={styles.newBestText}>🏆 NEW PERSONAL BEST!</Text>
            </View>
          )}

          <SpeedRing taps={taps} maxTaps={80} color={rank.color} />

          <View style={[styles.rankBadge, { borderColor: rank.color, shadowColor: rank.color }]}>
            <Text style={styles.rankEmoji}>{rank.emoji}</Text>
            <Text style={[styles.rankText, { color: rank.color }]}>{rank.rank}</Text>
          </View>

          <View style={styles.rewardRow}>
            <View style={[styles.rewardCard, { borderColor: '#F59E0B44' }]}>
              <Text style={styles.rewardEmoji}>🪙</Text>
              <Text style={styles.rewardVal}>+{coins}</Text>
              <Text style={styles.rewardSub}>Coins</Text>
            </View>
            <View style={[styles.rewardCard, { borderColor: '#8B5CF644' }]}>
              <Text style={styles.rewardEmoji}>⚡</Text>
              <Text style={styles.rewardVal}>+{xp}</Text>
              <Text style={styles.rewardSub}>XP</Text>
            </View>
          </View>

          <View style={styles.statRow}>
            <View style={styles.statItem}>
              <Text style={styles.statVal}>{taps}</Text>
              <Text style={styles.statLabel}>Total Taps</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statVal}>{(taps / 10).toFixed(1)}</Text>
              <Text style={styles.statLabel}>Taps/sec</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statVal}>{bestScore}</Text>
              <Text style={styles.statLabel}>Best</Text>
            </View>
          </View>

          <TouchableOpacity style={[styles.startBtn, { backgroundColor: modeColor }]} onPress={startCountdown}>
            <Text style={styles.startBtnText}>Play Again</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.outlineBtn} onPress={() => setScreen('mode_select')}>
            <Text style={styles.outlineBtnText}>Change Mode</Text>
          </TouchableOpacity>
        </ScrollView>
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────────────
  // Screen: Playing
  // ─────────────────────────────────────────────────────────
  const timeDisplay = mode === 'survival'
    ? parseFloat(timeLeft.toFixed(1))
    : Math.ceil(timeLeft);

  const timePct = mode === 'survival'
    ? timeLeft / 10
    : timeLeft / 10;

  return (
    <LinearGradient colors={['#060A1E', '#0D1120', '#060A1E']} style={styles.root}>
      {/* Ripples */}
      <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none">
        <RippleEffect ripples={ripples} />
      </View>

      {/* Timer bar */}
      <View style={styles.timerBarTrack}>
        <Animated.View style={[
          styles.timerBarFill,
          {
            width: `${timePct * 100}%`,
            backgroundColor: timeLeft <= 3 ? '#EF4444' : modeColor,
          },
        ]} />
      </View>

      <View style={styles.playHeader}>
        <View>
          <Text style={styles.modeTag}>{TAP_MODE_META[mode].emoji} {TAP_MODE_META[mode].label}</Text>
          {combo >= 3 && (
            <Text style={styles.comboTag}>🔥 {combo} COMBO!</Text>
          )}
        </View>
        <View style={[styles.timerCircle, { borderColor: timeLeft <= 3 ? '#EF4444' : modeColor }]}>
          <Text style={[styles.timerNum, { color: timeLeft <= 3 ? '#EF4444' : '#FFFFFF' }]}>
            {timeDisplay}s
          </Text>
        </View>
        <Text style={styles.tapCount}>{taps} taps</Text>
      </View>

      {/* ── Classic & Survival: single big button ── */}
      {(mode === 'classic' || mode === 'survival') && (
        <View style={styles.classicArea}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={e => handleTap(e.nativeEvent.pageX, e.nativeEvent.pageY)}
            style={[styles.bigTapBtn, {
              backgroundColor: btnColor + '22',
              borderColor: btnColor,
              shadowColor: btnColor,
            }]}
          >
            <Text style={[styles.bigTapEmoji, { color: btnColor }]}>⚡</Text>
            <Text style={[styles.bigTapLabel, { color: btnColor }]}>TAP!</Text>
          </TouchableOpacity>
          {mode === 'survival' && (
            <Text style={styles.survivalHint}>Each tap adds +0.4s — keep the timer alive!</Text>
          )}
        </View>
      )}

      {/* ── Precision: moving target ── */}
      {mode === 'precision' && (
        <View style={styles.precisionArea}>
          <Text style={styles.precisionHint}>Tap the moving target!</Text>
          <TouchableOpacity
            onPress={e => handleTap(e.nativeEvent.pageX, e.nativeEvent.pageY)}
            style={[styles.precisionBtn, {
              left: btnPos.x, top: btnPos.y,
              backgroundColor: btnColor + '22',
              borderColor: btnColor,
              shadowColor: btnColor,
            }]}
          >
            <Text style={[styles.precisionBtnText, { color: btnColor }]}>🎯</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Challenge: left / right ── */}
      {mode === 'challenge' && (
        <View style={styles.challengeArea}>
          <Text style={styles.challengeHint}>
            Tap: <Text style={{ color: activeBtn === 'left' ? '#00E5FF' : '#FF00E5', fontWeight: '900' }}>
              {activeBtn.toUpperCase()}
            </Text>
          </Text>
          <View style={styles.challengeRow}>
            {(['left', 'right'] as const).map(side => {
              const active = activeBtn === side;
              const col = side === 'left' ? '#00E5FF' : '#FF00E5';
              return (
                <TouchableOpacity
                  key={side}
                  onPress={() => handleChallengeTap(side)}
                  style={[styles.challengeBtn, {
                    backgroundColor: active ? col + '22' : 'rgba(255,255,255,0.03)',
                    borderColor: active ? col : 'rgba(255,255,255,0.1)',
                    shadowColor: col,
                    shadowOpacity: active ? 0.8 : 0,
                  }]}
                >
                  <Text style={[styles.challengeBtnText, { color: active ? col : '#475569' }]}>
                    {side === 'left' ? '◀' : '▶'}
                  </Text>
                  <Text style={[styles.challengeSideLabel, { color: active ? col : '#475569' }]}>
                    {side.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {!lastCorrect && (
            <Text style={styles.wrongSideText}>❌ Wrong side!</Text>
          )}
        </View>
      )}
    </LinearGradient>
  );
}

// ─────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1 },

  // ── Mode Select ──────────────────────────────────────────
  selectScroll: { padding: 20, paddingBottom: 40 },
  pageTitle: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', textAlign: 'center', marginBottom: 6 },
  pageSub: { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 24 },

  modeCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 18,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.08)',
    padding: 16, marginBottom: 12,
  },
  modeIconWrap: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  modeEmoji: { fontSize: 26 },
  modeInfo: { flex: 1 },
  modeLabel: { fontSize: 16, fontWeight: '800', color: '#FFFFFF', marginBottom: 3 },
  modeDesc: { fontSize: 12, color: '#64748B', fontWeight: '500' },

  bestBadge: {
    backgroundColor: 'rgba(245,158,11,0.12)', borderRadius: 14,
    borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)',
    paddingVertical: 10, alignItems: 'center', marginBottom: 20,
  },
  bestText: { color: '#F59E0B', fontSize: 14, fontWeight: '800' },

  startBtn: {
    borderRadius: 16, paddingVertical: 16,
    alignItems: 'center', marginBottom: 12,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 12, elevation: 8,
  },
  startBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  outlineBtn: { borderRadius: 16, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)' },
  outlineBtnText: { color: '#94A3B8', fontSize: 15, fontWeight: '700' },

  // ── Countdown ────────────────────────────────────────────
  countdownWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  countdownMode: { fontSize: 18, fontWeight: '700', color: '#94A3B8', marginBottom: 20 },
  countdownNum: {
    fontSize: 100, fontWeight: '900', textAlign: 'center',
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 30, elevation: 10
  },
  countdownSub: { fontSize: 15, color: '#475569', marginTop: 20, fontWeight: '600' },

  // ── Result ───────────────────────────────────────────────
  resultScroll: { padding: 24, alignItems: 'center', paddingBottom: 40 },
  newBestBanner: {
    backgroundColor: 'rgba(245,158,11,0.15)', borderRadius: 14,
    borderWidth: 1, borderColor: 'rgba(245,158,11,0.4)',
    paddingVertical: 10, paddingHorizontal: 20, marginBottom: 20,
  },
  newBestText: { color: '#F59E0B', fontSize: 14, fontWeight: '900', textAlign: 'center' },
  rankBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 24, paddingVertical: 12, borderRadius: 20,
    borderWidth: 2, marginVertical: 16,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.9, shadowRadius: 16, elevation: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  rankEmoji: { fontSize: 28 },
  rankText: { fontSize: 24, fontWeight: '900' },
  rewardRow: { flexDirection: 'row', gap: 16, marginBottom: 20, width: '100%' },
  rewardCard: {
    flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: 18,
    borderWidth: 1.5, backgroundColor: 'rgba(255,255,255,0.04)',
  },
  rewardEmoji: { fontSize: 24, marginBottom: 4 },
  rewardVal: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  rewardSub: { fontSize: 11, color: '#64748B', fontWeight: '600', marginTop: 2 },
  statRow: {
    flexDirection: 'row', width: '100%',
    backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 18,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 24, paddingVertical: 16,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  statLabel: { fontSize: 11, color: '#64748B', fontWeight: '600', marginTop: 4 },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.1)' },

  // ── Playing ──────────────────────────────────────────────
  timerBarTrack: { height: 4, backgroundColor: 'rgba(255,255,255,0.08)', marginBottom: 0 },
  timerBarFill: { height: '100%' },

  playHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', padding: 16, paddingTop: 12,
  },
  modeTag: { fontSize: 13, fontWeight: '700', color: '#94A3B8' },
  comboTag: { fontSize: 14, fontWeight: '900', color: '#F59E0B', marginTop: 2 },
  timerCircle: {
    width: 60, height: 60, borderRadius: 30,
    borderWidth: 3, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  timerNum: { fontSize: 16, fontWeight: '900' },
  tapCount: { fontSize: 15, fontWeight: '900', color: '#FFFFFF', minWidth: 60, textAlign: 'right' },

  // Classic/Survival
  classicArea: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  bigTapBtn: {
    width: 180, height: 180, borderRadius: 90,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 4,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.9, shadowRadius: 30, elevation: 14,
  },
  bigTapEmoji: { fontSize: 50 },
  bigTapLabel: { fontSize: 22, fontWeight: '900', marginTop: 6 },
  survivalHint: { fontSize: 12, color: '#475569', textAlign: 'center' },

  // Precision
  precisionArea: { flex: 1, position: 'relative' },
  precisionHint: { fontSize: 13, color: '#64748B', textAlign: 'center', paddingTop: 10, fontWeight: '600' },
  precisionBtn: {
    position: 'absolute', width: BTN_SIZE, height: BTN_SIZE, borderRadius: BTN_SIZE / 2,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.9, shadowRadius: 20, elevation: 10,
  },
  precisionBtnText: { fontSize: 36 },

  // Challenge
  challengeArea: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, paddingHorizontal: 20 },
  challengeHint: { fontSize: 18, fontWeight: '700', color: '#94A3B8' },
  challengeRow: { flexDirection: 'row', gap: 16, width: '100%' },
  challengeBtn: {
    flex: 1, height: 140, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2.5,
    shadowOffset: { width: 0, height: 0 }, shadowRadius: 20, elevation: 10,
  },
  challengeBtnText: { fontSize: 40, fontWeight: '900' },
  challengeSideLabel: { fontSize: 16, fontWeight: '900', marginTop: 8 },
  wrongSideText: { fontSize: 15, color: '#EF4444', fontWeight: '800' },
});
