/**
 * TriviaQuiz.tsx — Premium Neon Trivia Master
 *
 * Features:
 * - Level system (Rookie → Scholar → Expert → Grandmaster)
 * - 100+ questions across 8 categories
 * - 3 Lifelines: 50/50, Skip, Audience Poll
 * - Combo multiplier (3-in-a-row = 2x, 5-in-a-row = 3x)
 * - Animated circular countdown timer
 * - Per-category color-coded neon UI
 * - Rank reveal screen (D / C / B / A / S / SS)
 * - Category selector before game starts
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Dimensions, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGameShell } from './GameShell';
import {
  TriviaQuestion, TriviaCategory, LifelineType,
  CATEGORY_META, LIFELINE_META, GAME_REWARDS,
  getTriviaLevelConfig, getQuestionsForLevel, getRandomQuestions,
  getTriviaRank,
} from './constants';

const { width: SW } = Dimensions.get('window');

interface TriviaQuizProps {
  onReward: (gameName: string, coins: number, xp: number, score?: number) => void;
}

type Screen = 'category_select' | 'playing' | 'result';

// ─────────────────────────────────────────────────────────────
// Circular Timer
// ─────────────────────────────────────────────────────────────
const CircularTimer = ({
  timeLeft, totalTime, color,
}: { timeLeft: number; totalTime: number; color: string }) => {
  const size = 68;
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  const pct = timeLeft / totalTime;
  const danger = timeLeft <= 5;

  const anim = useRef(new Animated.Value(pct)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: timeLeft / totalTime,
      duration: 900,
      useNativeDriver: false,
    }).start();
  }, [timeLeft]);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Track ring */}
      <View style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2,
        borderWidth: 5, borderColor: 'rgba(255,255,255,0.08)',
      }} />
      {/* Progress ring — simulated with border hack */}
      <View style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2,
        borderWidth: 5,
        borderColor: danger ? '#EF4444' : color,
        borderTopColor: 'transparent',
        borderRightColor: pct < 0.75 ? 'transparent' : (danger ? '#EF4444' : color),
        transform: [{ rotate: '-90deg' }],
        shadowColor: danger ? '#EF4444' : color,
        shadowRadius: 8, shadowOpacity: 0.9,
      }} />
      <Text style={{
        fontSize: 20, fontWeight: '900',
        color: danger ? '#EF4444' : '#FFFFFF',
      }}>{timeLeft}</Text>
    </View>
  );
};

// ─────────────────────────────────────────────────────────────
// Option Button
// ─────────────────────────────────────────────────────────────
const OptionBtn = ({
  label, index, state, disabled, onPress, pollPct,
}: {
  label: string; index: number;
  state: 'default' | 'correct' | 'wrong' | 'reveal';
  disabled: boolean; onPress: () => void;
  pollPct?: number;
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const LETTERS = ['A', 'B', 'C', 'D'];

  const borderColor =
    state === 'correct' ? '#10B981' :
      state === 'wrong' ? '#EF4444' :
        state === 'reveal' ? '#10B981' :
          'rgba(255,255,255,0.12)';

  const bg =
    state === 'correct' ? 'rgba(16,185,129,0.18)' :
      state === 'wrong' ? 'rgba(239,68,68,0.18)' :
        state === 'reveal' ? 'rgba(16,185,129,0.12)' :
          'rgba(255,255,255,0.05)';

  const icon =
    state === 'correct' ? '✓' :
      state === 'wrong' ? '✗' :
        state === 'reveal' ? '✓' : null;

  const handleIn = () => !disabled && Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, speed: 50 }).start();
  const handleOut = () => !disabled && Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30 }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        activeOpacity={0.85}
        disabled={disabled}
        onPress={onPress}
        onPressIn={handleIn}
        onPressOut={handleOut}
        style={[styles.optBtn, { borderColor, backgroundColor: bg }]}
      >
        {/* Letter badge */}
        <View style={[styles.optLetter, { borderColor, backgroundColor: state !== 'default' ? borderColor + '33' : 'transparent' }]}>
          <Text style={[styles.optLetterText, state !== 'default' && { color: borderColor }]}>
            {icon ?? LETTERS[index]}
          </Text>
        </View>
        <Text style={[styles.optText, state !== 'default' && { color: '#FFFFFF', fontWeight: '800' }]}>
          {label}
        </Text>
        {/* Audience poll bar */}
        {pollPct !== undefined && (
          <View style={styles.pollBarWrap}>
            <View style={[styles.pollBar, { width: `${pollPct}%`, backgroundColor: borderColor }]} />
            <Text style={[styles.pollPct, { color: borderColor }]}>{pollPct}%</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

// ─────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────
export default function TriviaQuiz({ onReward }: TriviaQuizProps) {
  const { isPaused } = useGameShell();
  const [screen, setScreen] = useState<Screen>('category_select');
  const [level, setLevel] = useState(1);
  const [questions, setQuestions] = useState<TriviaQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);

  // Lifelines
  const [lifelines, setLifelines] = useState<Record<LifelineType, boolean>>({
    fifty_fifty: true, skip: true, audience_poll: true,
  });
  const [hiddenOptions, setHiddenOptions] = useState<number[]>([]);
  const [pollPcts, setPollPcts] = useState<number[] | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<TriviaCategory | 'all'>('all');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const comboRef = useRef(0);

  const levelCfg = getTriviaLevelConfig(level);
  const currentQ = questions[qIndex];
  const catColor = currentQ ? CATEGORY_META[currentQ.category].color : '#7C3AED';

  // ── Init game ──────────────────────────────────────────────
  const startGame = useCallback((lvl: number, cat: TriviaCategory | 'all') => {
    const cfg = getTriviaLevelConfig(lvl);
    const qs = cat === 'all'
      ? getQuestionsForLevel(lvl)
      : getRandomQuestions(cfg.questionsCount, [cat as TriviaCategory], cfg.difficulty);
    setQuestions(qs);
    setQIndex(0); setScore(0); setCombo(0); comboRef.current = 0;
    setCoinsEarned(0); setXpEarned(0);
    setTimeLeft(cfg.timePerQuestion);
    setSelected(null); setAnswered(false);
    setHiddenOptions([]); setPollPcts(null);
    setLifelines({ fifty_fifty: true, skip: true, audience_poll: true });
    setScreen('playing');
  }, []);

  // ── Timer ──────────────────────────────────────────────────
  useEffect(() => {
    if (screen !== 'playing' || answered || questions.length === 0 || isPaused) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [screen, qIndex, answered, questions.length, isPaused]);

  const handleTimeout = useCallback(() => {
    setAnswered(true);
    comboRef.current = 0;
    setCombo(0);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    setTimeout(advanceQuestion, 1400);
  }, [qIndex, questions]);

  // ── Answer ─────────────────────────────────────────────────
  const handleAnswer = (idx: number) => {
    if (answered || !currentQ) return;
    clearInterval(timerRef.current!);
    setSelected(idx);
    setAnswered(true);

    const correct = idx === currentQ.answer;
    if (correct) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const newCombo = comboRef.current + 1;
      comboRef.current = newCombo;
      setCombo(newCombo);

      const multiplier = newCombo >= 5 ? 3 : newCombo >= 3 ? 2 : 1;
      const baseCoins = GAME_REWARDS.trivia.coinsPerCorrect * levelCfg.coinMultiplier;
      const baseXp = GAME_REWARDS.trivia.xpPerCorrect * levelCfg.xpMultiplier;
      setCoinsEarned(c => c + Math.round(baseCoins * multiplier));
      setXpEarned(x => x + Math.round(baseXp * multiplier));
      setScore(s => s + 1);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      comboRef.current = 0;
      setCombo(0);
    }
    setTimeout(advanceQuestion, 1400);
  };

  const advanceQuestion = () => {
    const cfg = getTriviaLevelConfig(level);
    if (qIndex < questions.length - 1) {
      setQIndex(q => q + 1);
      setSelected(null); setAnswered(false);
      setTimeLeft(cfg.timePerQuestion);
      setHiddenOptions([]); setPollPcts(null);
    } else {
      setScreen('result');
      onReward('Trivia Master', coinsEarned, xpEarned, score);
    }
  };

  // ── Lifelines ──────────────────────────────────────────────
  const useFiftyFifty = () => {
    if (!lifelines.fifty_fifty || !currentQ || answered) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const wrong = [0, 1, 2, 3].filter(i => i !== currentQ.answer);
    const hide = wrong.sort(() => Math.random() - 0.5).slice(0, 2);
    setHiddenOptions(hide);
    setLifelines(l => ({ ...l, fifty_fifty: false }));
  };

  const useSkip = () => {
    if (!lifelines.skip || answered) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    clearInterval(timerRef.current!);
    setLifelines(l => ({ ...l, skip: false }));
    setAnswered(true);
    setTimeout(advanceQuestion, 400);
  };

  const useAudiencePoll = () => {
    if (!lifelines.audience_poll || !currentQ || answered) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Weighted random poll — correct answer gets 45-65% of votes
    const correctPct = 45 + Math.floor(Math.random() * 20);
    const remaining = 100 - correctPct;
    const others = [0, 1, 2, 3].filter(i => i !== currentQ.answer);
    let leftover = remaining;
    const pcts = [0, 0, 0, 0];
    others.forEach((i, idx) => {
      if (idx === others.length - 1) { pcts[i] = leftover; }
      else {
        const v = Math.floor(Math.random() * (leftover - (others.length - idx - 1)));
        pcts[i] = v; leftover -= v;
      }
    });
    pcts[currentQ.answer] = correctPct;
    setPollPcts(pcts);
    setLifelines(l => ({ ...l, audience_poll: false }));
  };

  // ── Option state helper ────────────────────────────────────
  const getOptState = (idx: number): 'default' | 'correct' | 'wrong' | 'reveal' => {
    if (!answered) return 'default';
    if (idx === currentQ?.answer) return selected === idx ? 'correct' : 'reveal';
    if (idx === selected) return 'wrong';
    return 'default';
  };

  // ─────────────────────────────────────────────────────────
  // Screen: Category Select
  // ─────────────────────────────────────────────────────────
  if (screen === 'category_select') {
    const CATS: Array<TriviaCategory | 'all'> = ['all', 'tech', 'social', 'pakistan', 'science', 'sports', 'entertainment', 'math', 'socialhub'];
    return (
      <LinearGradient colors={['#060A1E', '#0A1428', '#060A1E']} style={styles.root}>
        <ScrollView contentContainerStyle={styles.selectScroll} showsVerticalScrollIndicator={false}>
          {/* Title */}
          <Text style={styles.selectTitle}>🧠 Trivia Master</Text>
          <Text style={styles.selectSub}>Choose a category & level to begin</Text>

          {/* Level picker */}
          <View style={styles.levelRow}>
            {[1, 5, 10, 16, 21].map(lvl => {
              const cfg = getTriviaLevelConfig(lvl);
              const active = level === lvl;
              return (
                <TouchableOpacity
                  key={lvl}
                  onPress={() => setLevel(lvl)}
                  style={[styles.levelBtn, active && { borderColor: cfg.color, backgroundColor: cfg.color + '22' }]}
                >
                  <Text style={styles.levelBtnEmoji}>{cfg.emoji}</Text>
                  <Text style={[styles.levelBtnLabel, active && { color: cfg.color }]}>{cfg.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Category grid */}
          <View style={styles.catGrid}>
            {CATS.map(cat => {
              const meta = cat === 'all'
                ? { label: 'All Categories', emoji: '🎲', color: '#7C3AED' }
                : CATEGORY_META[cat];
              const active = selectedCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  style={[styles.catCard, active && { borderColor: meta.color, backgroundColor: meta.color + '22' }]}
                >
                  <Text style={styles.catEmoji}>{meta.emoji}</Text>
                  <Text style={[styles.catLabel, active && { color: meta.color }]}>{meta.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Info row */}
          <View style={styles.infoRow}>
            <View style={styles.infoBadge}>
              <Ionicons name="help-circle" size={14} color="#94A3B8" />
              <Text style={styles.infoText}>{getTriviaLevelConfig(level).questionsCount} Questions</Text>
            </View>
            <View style={styles.infoBadge}>
              <Ionicons name="timer" size={14} color="#94A3B8" />
              <Text style={styles.infoText}>{getTriviaLevelConfig(level).timePerQuestion}s each</Text>
            </View>
            <View style={styles.infoBadge}>
              <Ionicons name="flash" size={14} color="#94A3B8" />
              <Text style={styles.infoText}>{getTriviaLevelConfig(level).coinMultiplier}x Coins</Text>
            </View>
          </View>

          {/* Start */}
          <TouchableOpacity
            style={[styles.startBtn, { backgroundColor: getTriviaLevelConfig(level).color }]}
            onPress={() => startGame(level, selectedCategory)}
            activeOpacity={0.85}
          >
            <Text style={styles.startBtnText}>Start Quiz  →</Text>
          </TouchableOpacity>
        </ScrollView>
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────────────
  // Screen: Result
  // ─────────────────────────────────────────────────────────
  if (screen === 'result') {
    const rank = getTriviaRank(score, questions.length);
    return (
      <LinearGradient colors={['#060A1E', '#0A1428', '#060A1E']} style={styles.root}>
        <ScrollView contentContainerStyle={styles.resultScroll}>
          {/* Rank badge */}
          <View style={[styles.rankCircle, { borderColor: rank.color, shadowColor: rank.color }]}>
            <Text style={styles.rankEmoji}>{rank.emoji}</Text>
            <Text style={[styles.rankLetter, { color: rank.color }]}>{rank.rank}</Text>
          </View>
          <Text style={styles.rankLabel}>{rank.label}</Text>
          <Text style={styles.resultScore}>{score} / {questions.length} Correct</Text>

          {/* Rewards */}
          <View style={styles.rewardRow}>
            <View style={[styles.rewardBadge, { borderColor: '#F59E0B44' }]}>
              <Text style={styles.rewardEmoji}>🪙</Text>
              <Text style={styles.rewardVal}>+{coinsEarned}</Text>
              <Text style={styles.rewardSub}>Coins</Text>
            </View>
            <View style={[styles.rewardBadge, { borderColor: '#8B5CF644' }]}>
              <Text style={styles.rewardEmoji}>⚡</Text>
              <Text style={styles.rewardVal}>+{xpEarned}</Text>
              <Text style={styles.rewardSub}>XP</Text>
            </View>
          </View>

          {/* Category breakdown */}
          <View style={styles.breakdownCard}>
            <Text style={styles.breakdownTitle}>Level: {getTriviaLevelConfig(level).emoji} {getTriviaLevelConfig(level).label}</Text>
            {combo > 0 && <Text style={styles.breakdownSub}>🔥 Best combo: {combo}x in a row</Text>}
          </View>

          {/* Buttons */}
          <TouchableOpacity style={styles.startBtn} onPress={() => startGame(level, selectedCategory)} activeOpacity={0.85}>
            <Text style={styles.startBtnText}>Play Again</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.outlineBtn} onPress={() => setScreen('category_select')} activeOpacity={0.85}>
            <Text style={styles.outlineBtnText}>Change Level</Text>
          </TouchableOpacity>
        </ScrollView>
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────────────
  // Screen: Playing
  // ─────────────────────────────────────────────────────────
  if (!currentQ) return null;
  const cfg = getTriviaLevelConfig(level);
  const catMeta = CATEGORY_META[currentQ.category];

  return (
    <LinearGradient colors={['#060A1E', '#0A1428', '#060A1E']} style={styles.root}>
      <ScrollView contentContainerStyle={styles.playScroll} showsVerticalScrollIndicator={false}>

        {/* ── Top bar ── */}
        <View style={styles.topBar}>
          {/* Category badge */}
          <View style={[styles.catBadge, { backgroundColor: catColor + '22', borderColor: catColor + '55' }]}>
            <Text style={styles.catBadgeEmoji}>{catMeta.emoji}</Text>
            <Text style={[styles.catBadgeText, { color: catColor }]}>{catMeta.label}</Text>
          </View>

          {/* Score + combo */}
          <View style={styles.scorePill}>
            <Text style={styles.scoreText}>✓ {score}</Text>
            {combo >= 2 && (
              <View style={styles.comboBadge}>
                <Text style={styles.comboText}>🔥 {combo}x</Text>
              </View>
            )}
          </View>

          {/* Circular timer */}
          <CircularTimer timeLeft={timeLeft} totalTime={cfg.timePerQuestion} color={catColor} />
        </View>

        {/* ── Progress bar ── */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, {
            width: `${((qIndex) / questions.length) * 100}%`,
            backgroundColor: catColor,
          }]} />
        </View>
        <Text style={styles.qCounter}>Question {qIndex + 1} of {questions.length}</Text>

        {/* ── Question ── */}
        <View style={[styles.questionCard, { borderColor: catColor + '44' }]}>
          <Text style={styles.questionText}>{currentQ.question}</Text>
        </View>

        {/* ── Options ── */}
        <View style={styles.optionsWrap}>
          {currentQ.options.map((opt, i) => {
            if (hiddenOptions.includes(i)) return <View key={i} style={styles.hiddenOpt} />;
            return (
              <OptionBtn
                key={i}
                label={opt}
                index={i}
                state={getOptState(i)}
                disabled={answered}
                onPress={() => handleAnswer(i)}
                pollPct={pollPcts ? pollPcts[i] : undefined}
              />
            );
          })}
        </View>

        {/* ── Lifelines ── */}
        <View style={styles.lifelineRow}>
          {(['fifty_fifty', 'skip', 'audience_poll'] as LifelineType[]).map(ll => {
            const meta = LIFELINE_META[ll];
            const used = !lifelines[ll];
            return (
              <TouchableOpacity
                key={ll}
                onPress={ll === 'fifty_fifty' ? useFiftyFifty : ll === 'skip' ? useSkip : useAudiencePoll}
                disabled={used || answered}
                style={[styles.lifelineBtn, {
                  borderColor: used ? 'rgba(255,255,255,0.08)' : meta.color + '88',
                  backgroundColor: used ? 'rgba(255,255,255,0.03)' : meta.color + '15',
                  opacity: used ? 0.4 : 1,
                }]}
              >
                <Text style={styles.lifelineEmoji}>{meta.emoji}</Text>
                <Text style={[styles.lifelineLabel, { color: used ? '#475569' : meta.color }]}>{meta.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>
    </LinearGradient>
  );
}

// ─────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1 },

  // ── Category Select ──────────────────────────────────────
  selectScroll: { padding: 20, paddingBottom: 40 },
  selectTitle: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', textAlign: 'center', marginBottom: 6 },
  selectSub: { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 24 },

  levelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 20 },
  levelBtn: {
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', minWidth: 72,
  },
  levelBtnEmoji: { fontSize: 18, marginBottom: 2 },
  levelBtnLabel: { fontSize: 11, fontWeight: '700', color: '#64748B' },

  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  catCard: {
    width: (SW - 60) / 3, paddingVertical: 14, borderRadius: 16,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center',
  },
  catEmoji: { fontSize: 22, marginBottom: 4 },
  catLabel: { fontSize: 10, fontWeight: '700', color: '#64748B', textAlign: 'center' },

  infoRow: { flexDirection: 'row', gap: 10, justifyContent: 'center', marginBottom: 24 },
  infoBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 7,
  },
  infoText: { fontSize: 12, color: '#94A3B8', fontWeight: '600' },

  startBtn: {
    backgroundColor: '#7C3AED', borderRadius: 16,
    paddingVertical: 16, alignItems: 'center', marginBottom: 12,
  },
  startBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900', letterSpacing: 0.4 },
  outlineBtn: {
    borderRadius: 16, paddingVertical: 14, alignItems: 'center',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)',
  },
  outlineBtnText: { color: '#94A3B8', fontSize: 15, fontWeight: '700' },

  // ── Result ───────────────────────────────────────────────
  resultScroll: { padding: 24, alignItems: 'center', paddingBottom: 40 },
  rankCircle: {
    width: 120, height: 120, borderRadius: 60,
    borderWidth: 4, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)', marginBottom: 12,
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 24, elevation: 10,
  },
  rankEmoji: { fontSize: 30 },
  rankLetter: { fontSize: 32, fontWeight: '900', marginTop: -4 },
  rankLabel: { fontSize: 20, fontWeight: '900', color: '#FFFFFF', marginBottom: 4 },
  resultScore: { fontSize: 15, color: '#94A3B8', marginBottom: 24 },

  rewardRow: { flexDirection: 'row', gap: 16, marginBottom: 20, width: '100%' },
  rewardBadge: {
    flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: 18,
    borderWidth: 1.5, backgroundColor: 'rgba(255,255,255,0.04)',
  },
  rewardEmoji: { fontSize: 24, marginBottom: 4 },
  rewardVal: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  rewardSub: { fontSize: 11, color: '#64748B', fontWeight: '600', marginTop: 2 },

  breakdownCard: {
    width: '100%', backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16, padding: 16, alignItems: 'center', marginBottom: 24,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  breakdownTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  breakdownSub: { color: '#F59E0B', fontSize: 12, fontWeight: '600', marginTop: 6 },

  // ── Playing ──────────────────────────────────────────────
  playScroll: { padding: 16, paddingBottom: 32 },

  topBar: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 12,
  },
  catBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: 20, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6,
  },
  catBadgeEmoji: { fontSize: 14 },
  catBadgeText: { fontSize: 11, fontWeight: '800' },

  scorePill: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  scoreText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  comboBadge: {
    backgroundColor: '#F59E0B22', borderRadius: 12,
    paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: '#F59E0B55',
  },
  comboText: { color: '#F59E0B', fontSize: 12, fontWeight: '900' },

  progressTrack: {
    height: 4, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 2, marginBottom: 6, overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 2 },
  qCounter: { color: '#475569', fontSize: 11, fontWeight: '600', marginBottom: 16 },

  questionCard: {
    backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 20,
    padding: 20, borderWidth: 1.5, marginBottom: 20,
  },
  questionText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800', lineHeight: 26 },

  optionsWrap: { gap: 10, marginBottom: 20 },
  optBtn: {
    flexDirection: 'row', alignItems: 'center', padding: 14,
    borderRadius: 16, borderWidth: 1.5, gap: 12,
  },
  optLetter: {
    width: 32, height: 32, borderRadius: 10, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  optLetterText: { color: '#64748B', fontSize: 13, fontWeight: '900' },
  optText: { flex: 1, color: '#CBD5E1', fontSize: 14, fontWeight: '600', lineHeight: 20 },

  hiddenOpt: { height: 56 },

  pollBarWrap: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 3 },
  pollBar: { height: '100%', borderRadius: 2 },
  pollPct: { fontSize: 10, fontWeight: '800', position: 'absolute', right: 8, bottom: 4 },

  lifelineRow: { flexDirection: 'row', gap: 10 },
  lifelineBtn: {
    flex: 1, alignItems: 'center', paddingVertical: 10,
    borderRadius: 14, borderWidth: 1.5,
  },
  lifelineEmoji: { fontSize: 18, marginBottom: 2 },
  lifelineLabel: { fontSize: 10, fontWeight: '800' },
});
