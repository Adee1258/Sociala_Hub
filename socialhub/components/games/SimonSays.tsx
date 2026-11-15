/**
 * SimonSays.tsx — Premium Neon Simon Color Pattern
 *
 * Features:
 * - 6 neon color pads (not 4)
 * - Progressive speed: each round plays faster
 * - 3 Lives system
 * - Power Pad (gold): randomly appears → tap for 2x coins
 * - Ghost Mode after round 15 (pads briefly invisible)
 * - Mirror Mode after round 10 (sequence plays reversed)
 * - Chaos Mode after round 20 (random speed per flash)
 * - Dark neon UI with glow animations
 * - Score breakdown on result screen
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, ScrollView, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGameShell } from './GameShell';
import { SIMON_COLORS, SIMON_COLOR_NAMES, GAME_REWARDS } from './constants';

const { width: SW } = Dimensions.get('window');
const PAD_SIZE = (SW - 80) / 3;

interface SimonSaysProps {
  onReward: (gameName: string, coins: number, xp: number, score?: number) => void;
}

type Screen = 'intro' | 'playing' | 'result';
type Phase = 'showing' | 'input' | 'correct' | 'wrong' | 'power';

export default function SimonSays({ onReward }: SimonSaysProps) {
  const { isPaused } = useGameShell();
  const [screen, setScreen] = useState<Screen>('intro');
  const [sequence, setSequence] = useState<number[]>([]);
  const [userInput, setUserInput] = useState<number[]>([]);
  const [phase, setPhase] = useState<Phase>('showing');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [powerPadIdx, setPowerPadIdx] = useState<number | null>(null);
  const [powerActive, setPowerActive] = useState(false);
  const [coins, setCoins] = useState(0);
  const [xp, setXp] = useState(0);
  const [flashIdx, setFlashIdx] = useState<number | null>(null);

  // Pad glow animations
  const glowAnims = useRef(SIMON_COLORS.map(() => new Animated.Value(0))).current;

  const sequenceRef = useRef<number[]>([]);
  const inputRef = useRef<number[]>([]);
  const livesRef = useRef(3);
  const roundRef = useRef(0);
  const powerRef = useRef(false);

  // ── Flash speed per round ──────────────────────────────────
  const getFlashSpeed = (rnd: number) => {
    if (rnd > 20) return 150 + Math.random() * 200; // chaos
    if (rnd > 15) return 200;
    if (rnd > 10) return 300;
    if (rnd > 5) return 400;
    return 600;
  };

  // ── Glow a pad ─────────────────────────────────────────────
  const flashPad = useCallback((idx: number, duration: number) => {
    return new Promise<void>(resolve => {
      setFlashIdx(idx);
      setActiveIndex(idx);
      Animated.sequence([
        Animated.timing(glowAnims[idx], { toValue: 1, duration: duration * 0.4, useNativeDriver: false }),
        Animated.timing(glowAnims[idx], { toValue: 0, duration: duration * 0.4, useNativeDriver: false }),
      ]).start(() => {
        setActiveIndex(null);
        setTimeout(resolve, duration * 0.2);
      });
    });
  }, [glowAnims]);

  // ── Play sequence ──────────────────────────────────────────
  const playSequence = useCallback(async (seq: number[], rnd: number) => {
    if (isPaused) return;
    setPhase('showing');
    const speed = getFlashSpeed(rnd);
    // Mirror mode: round > 10 → play reversed
    const display = rnd > 10 ? [...seq].reverse() : seq;
    for (const idx of display) {
      await flashPad(idx, speed);
      await new Promise(r => setTimeout(r, speed * 0.15));
    }
    setFlashIdx(null);
    setPhase('input');
  }, [flashPad]);

  // ── Start game ─────────────────────────────────────────────
  const startGame = useCallback(() => {
    sequenceRef.current = [];
    inputRef.current = [];
    livesRef.current = 3;
    roundRef.current = 0;
    setSequence([]); setUserInput([]); setLives(3);
    setRound(0); setScore(0); setCoins(0); setXp(0);
    setPowerPadIdx(null); setPowerActive(false); powerRef.current = false;
    setScreen('playing');
    setTimeout(() => nextRound([]), 600);
  }, []);

  // ── Next round ─────────────────────────────────────────────
  const nextRound = useCallback((prevSeq: number[]) => {
    const newIdx = Math.floor(Math.random() * SIMON_COLORS.length);
    const newSeq = [...prevSeq, newIdx];
    sequenceRef.current = newSeq;
    inputRef.current = [];
    const rnd = newSeq.length;
    roundRef.current = rnd;
    setSequence(newSeq);
    setUserInput([]);
    setRound(rnd);
    setActiveIndex(null);

    // Power pad: random chance after round 3
    if (rnd > 3 && Math.random() < 0.25) {
      const pp = Math.floor(Math.random() * SIMON_COLORS.length);
      setPowerPadIdx(pp);
      powerRef.current = true;
      setPowerActive(true);
    } else {
      setPowerPadIdx(null);
      powerRef.current = false;
      setPowerActive(false);
    }

    setTimeout(() => playSequence(newSeq, rnd), 500);
  }, [playSequence]);

  // ── Handle pad tap ─────────────────────────────────────────
  const handlePadTap = useCallback((idx: number) => {
    if (phase !== 'input' || isPaused) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    flashPad(idx, 300);

    // Power pad bonus
    let multiplier = 1;
    if (powerRef.current && idx === powerPadIdx) {
      multiplier = 2;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPowerActive(false);
      powerRef.current = false;
    }

    const newInput = [...inputRef.current, idx];
    inputRef.current = newInput;
    setUserInput(newInput);

    const pos = newInput.length - 1;
    const expected = sequenceRef.current[pos];

    if (idx !== expected) {
      // Wrong tap
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setPhase('wrong');
      const newLives = livesRef.current - 1;
      livesRef.current = newLives;
      setLives(newLives);

      if (newLives <= 0) {
        // Game over
        setTimeout(() => {
          onReward('Simon Color Pattern', coins, xp, roundRef.current);
          setScreen('result');
        }, 1200);
      } else {
        // Retry same round
        setTimeout(() => {
          inputRef.current = [];
          setUserInput([]);
          playSequence(sequenceRef.current, roundRef.current);
        }, 1200);
      }
      return;
    }

    // Correct tap
    if (newInput.length === sequenceRef.current.length) {
      // Round complete
      setPhase('correct');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      const roundCoins = GAME_REWARDS.simonSays.coinsPerRound * multiplier;
      const roundXp = GAME_REWARDS.simonSays.xpPerRound * multiplier;
      setScore(s => s + 1);
      setCoins(c => Math.min(c + roundCoins, GAME_REWARDS.simonSays.maxCoins));
      setXp(x => x + roundXp);

      setTimeout(() => nextRound(sequenceRef.current), 1000);
    }
  }, [phase, powerPadIdx, flashPad, nextRound, coins, xp, onReward, playSequence]);

  // ── Mode modifiers ─────────────────────────────────────────
  const isGhostMode = round > 15;
  const isMirrorMode = round > 10;
  const isChaosMode = round > 20;

  // ─────────────────────────────────────────────────────────
  // Screen: Intro
  // ─────────────────────────────────────────────────────────
  if (screen === 'intro') {
    return (
      <LinearGradient colors={['#050F1A', '#060A1E', '#050F1A']} style={styles.root}>
        <ScrollView contentContainerStyle={styles.introScroll}>
          <Text style={styles.pageTitle}>🧩 Simon Color Pattern</Text>
          <Text style={styles.pageSub}>Watch the sequence, repeat it perfectly</Text>

          {/* Color preview */}
          <View style={styles.colorPreviewRow}>
            {SIMON_COLORS.map((col, i) => (
              <View key={i} style={[styles.colorDot, { backgroundColor: col, shadowColor: col }]}>
                <Text style={styles.colorDotLabel}>{SIMON_COLOR_NAMES[i][0]}</Text>
              </View>
            ))}
          </View>

          {/* Rules */}
          <View style={styles.rulesCard}>
            {[
              { icon: '👁', text: 'Watch the neon sequence flash' },
              { icon: '👆', text: 'Repeat it in the same order' },
              { icon: '❤️', text: '3 Lives — 1 lost per wrong tap' },
              { icon: '⚡', text: 'Round 10+: Mirror Mode (reversed)' },
              { icon: '👻', text: 'Round 15+: Ghost Mode (pads invisible)' },
              { icon: '🌀', text: 'Round 20+: Chaos Mode (random speed)' },
              { icon: '⭐', text: 'Gold pad: tap it for 2x coins!' },
            ].map((r, i) => (
              <View key={i} style={styles.ruleRow}>
                <Text style={styles.ruleIcon}>{r.icon}</Text>
                <Text style={styles.ruleText}>{r.text}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.startBtn} onPress={startGame} activeOpacity={0.85}>
            <Text style={styles.startBtnText}>Start Game  →</Text>
          </TouchableOpacity>
        </ScrollView>
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────────────
  // Screen: Result
  // ─────────────────────────────────────────────────────────
  if (screen === 'result') {
    const finalRank =
      round >= 20 ? { label: 'Master', emoji: '👑', color: '#F59E0B' } :
        round >= 15 ? { label: 'Expert', emoji: '🌟', color: '#8B5CF6' } :
          round >= 10 ? { label: 'Pro', emoji: '🎯', color: '#3B82F6' } :
            round >= 5 ? { label: 'Novice', emoji: '👍', color: '#10B981' } :
              { label: 'Beginner', emoji: '💪', color: '#64748B' };
    return (
      <LinearGradient colors={['#050F1A', '#060A1E', '#050F1A']} style={styles.root}>
        <ScrollView contentContainerStyle={styles.resultScroll}>
          <View style={[styles.rankCircle, { borderColor: finalRank.color, shadowColor: finalRank.color }]}>
            <Text style={styles.rankEmoji}>{finalRank.emoji}</Text>
            <Text style={[styles.rankLabel, { color: finalRank.color }]}>{finalRank.label}</Text>
          </View>
          <Text style={styles.resultRounds}>{round} Rounds Completed</Text>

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
            <View style={styles.statItem}><Text style={styles.statVal}>{round}</Text><Text style={styles.statSub}>Rounds</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}><Text style={styles.statVal}>{3 - lives}</Text><Text style={styles.statSub}>Lives Lost</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statVal}>{round > 20 ? '🌀' : round > 15 ? '👻' : round > 10 ? '🪞' : '—'}</Text>
              <Text style={styles.statSub}>Mode Reached</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.startBtn} onPress={startGame}><Text style={styles.startBtnText}>Play Again</Text></TouchableOpacity>
          <TouchableOpacity style={styles.outlineBtn} onPress={() => setScreen('intro')}><Text style={styles.outlineBtnText}>How to Play</Text></TouchableOpacity>
        </ScrollView>
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────────────
  // Screen: Playing
  // ─────────────────────────────────────────────────────────
  const phaseColor =
    phase === 'correct' ? '#10B981' :
      phase === 'wrong' ? '#EF4444' :
        phase === 'showing' ? '#F59E0B' : '#7C3AED';

  return (
    <LinearGradient colors={['#050F1A', '#060A1E', '#050F1A']} style={styles.root}>
      {/* ── Header ── */}
      <View style={styles.header}>
        {/* Lives */}
        <View style={styles.livesRow}>
          {[0, 1, 2].map(i => (
            <Ionicons
              key={i} name={i < lives ? 'heart' : 'heart-dislike'}
              size={22} color={i < lives ? '#EF4444' : '#1E293B'}
            />
          ))}
        </View>

        {/* Round */}
        <View style={[styles.roundPill, { borderColor: phaseColor + '66', backgroundColor: phaseColor + '15' }]}>
          <Text style={[styles.roundText, { color: phaseColor }]}>Round {round}</Text>
        </View>

        {/* Score */}
        <View style={styles.scorePill}>
          <Text style={styles.scoreText}>🏆 {score}</Text>
        </View>
      </View>

      {/* ── Mode badges ── */}
      <View style={styles.modeBadgeRow}>
        {isMirrorMode && <View style={styles.modeBadge}><Text style={styles.modeBadgeText}>🪞 Mirror</Text></View>}
        {isGhostMode && <View style={[styles.modeBadge, { borderColor: '#8B5CF666' }]}><Text style={[styles.modeBadgeText, { color: '#8B5CF6' }]}>👻 Ghost</Text></View>}
        {isChaosMode && <View style={[styles.modeBadge, { borderColor: '#EF444466' }]}><Text style={[styles.modeBadgeText, { color: '#EF4444' }]}>🌀 Chaos</Text></View>}
      </View>

      {/* ── Status label ── */}
      <Text style={[styles.statusText, { color: phaseColor }]}>
        {phase === 'showing' ? '👁 Watch the sequence...' :
          phase === 'input' ? '👆 Your turn! Repeat it.' :
            phase === 'correct' ? '✅ Correct! Next round...' :
              phase === 'wrong' ? `❌ Wrong! ${lives > 0 ? `${lives} lives left` : 'Game Over!'}` :
                '⭐ POWER PAD!'}
      </Text>

      {/* ── Progress dots ── */}
      <View style={styles.progressDots}>
        {sequence.map((_, i) => {
          const filled = i < userInput.length;
          const col = filled ? SIMON_COLORS[sequence[i]] : 'rgba(255,255,255,0.1)';
          return <View key={i} style={[styles.dot, { backgroundColor: col, shadowColor: col }]} />;
        })}
      </View>

      {/* ── Color Pads (3x2 grid) ── */}
      <View style={styles.padGrid}>
        {SIMON_COLORS.map((color, idx) => {
          const isActive = activeIndex === idx;
          const isPower = powerActive && powerPadIdx === idx;
          const isGhost = isGhostMode && phase === 'input' && !isPower;
          const padColor = isPower ? '#F59E0B' : color;
          const opacity = isGhost ? 0.08 : 1;

          return (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.7}
              onPress={() => handlePadTap(idx)}
              disabled={phase !== 'input'}
              style={[
                styles.pad,
                {
                  backgroundColor: isActive ? padColor : padColor + '22',
                  borderColor: isActive ? padColor : padColor + '55',
                  shadowColor: padColor,
                  shadowOpacity: isActive ? 1 : 0.4,
                  shadowRadius: isActive ? 20 : 8,
                  opacity,
                  transform: [{ scale: isActive ? 1.06 : 1 }],
                },
              ]}
            >
              {!isGhost && (
                <Text style={[styles.padLabel, { color: isActive ? '#FFFFFF' : padColor + 'CC' }]}>
                  {isPower ? '⭐' : SIMON_COLOR_NAMES[idx][0]}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── Power pad hint ── */}
      {powerActive && (
        <View style={styles.powerHint}>
          <Text style={styles.powerHintText}>⭐ Tap the GOLD pad for 2x coins!</Text>
        </View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  // Intro
  introScroll: { padding: 20, paddingBottom: 40 },
  pageTitle: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', textAlign: 'center', marginBottom: 6 },
  pageSub: { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 20 },
  colorPreviewRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 24 },
  colorDot: {
    width: 42, height: 42, borderRadius: 21,
    alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.9, shadowRadius: 10, elevation: 6,
  },
  colorDotLabel: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  rulesCard: {
    backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 18,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    padding: 16, marginBottom: 24, gap: 12,
  },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ruleIcon: { fontSize: 18, width: 28 },
  ruleText: { color: '#94A3B8', fontSize: 13, fontWeight: '600', flex: 1 },
  startBtn: {
    backgroundColor: '#7C3AED', borderRadius: 16,
    paddingVertical: 16, alignItems: 'center', marginBottom: 12,
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 12, elevation: 8,
  },
  startBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  outlineBtn: { borderRadius: 16, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)' },
  outlineBtnText: { color: '#94A3B8', fontSize: 15, fontWeight: '700' },

  // Result
  resultScroll: { padding: 24, alignItems: 'center', paddingBottom: 40 },
  rankCircle: {
    width: 110, height: 110, borderRadius: 55,
    borderWidth: 4, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)', marginBottom: 12,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 24, elevation: 10,
  },
  rankEmoji: { fontSize: 32 },
  rankLabel: { fontSize: 20, fontWeight: '900', marginTop: 2 },
  resultRounds: { fontSize: 15, color: '#94A3B8', marginBottom: 20 },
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
  statVal: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  statSub: { fontSize: 10, color: '#64748B', fontWeight: '600', marginTop: 4 },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.1)' },

  // Playing
  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', padding: 16, paddingTop: 10,
  },
  livesRow: { flexDirection: 'row', gap: 4 },
  roundPill: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    borderWidth: 1.5,
  },
  roundText: { fontSize: 14, fontWeight: '900' },
  scorePill: { backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  scoreText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },

  modeBadgeRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 4 },
  modeBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
    borderWidth: 1, borderColor: '#F59E0B66',
    backgroundColor: 'rgba(245,158,11,0.1)',
  },
  modeBadgeText: { fontSize: 11, fontWeight: '800', color: '#F59E0B' },

  statusText: {
    fontSize: 15, fontWeight: '800', textAlign: 'center',
    marginBottom: 10, paddingHorizontal: 16,
  },

  progressDots: {
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'center', gap: 6,
    paddingHorizontal: 24, marginBottom: 16, minHeight: 20,
  },
  dot: {
    width: 10, height: 10, borderRadius: 5,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.9, shadowRadius: 4, elevation: 4,
  },

  padGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 12, paddingHorizontal: 20,
    justifyContent: 'center',
  },
  pad: {
    width: PAD_SIZE, height: PAD_SIZE, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2.5,
    shadowOffset: { width: 0, height: 0 }, elevation: 8,
  },
  padLabel: { fontSize: 24, fontWeight: '900' },

  powerHint: {
    marginTop: 16, marginHorizontal: 20,
    backgroundColor: 'rgba(245,158,11,0.15)', borderRadius: 14,
    borderWidth: 1, borderColor: 'rgba(245,158,11,0.4)',
    paddingVertical: 10, alignItems: 'center',
  },
  powerHintText: { color: '#F59E0B', fontSize: 13, fontWeight: '800' },
});
